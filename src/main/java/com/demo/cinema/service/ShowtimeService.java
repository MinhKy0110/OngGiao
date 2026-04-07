package com.demo.cinema.service;

import com.demo.cinema.dto.ShowtimeRequest;
import com.demo.cinema.entity.Room;
import com.demo.cinema.entity.Seat;
import com.demo.cinema.entity.SeatHold;
import com.demo.cinema.entity.Showtime;
import com.demo.cinema.exception.BusinessException;
import com.demo.cinema.exception.ResourceNotFoundException;
import com.demo.cinema.repository.BookingRepository;
import com.demo.cinema.repository.BookingSeatRepository;
import com.demo.cinema.repository.MovieRepository;
import com.demo.cinema.repository.RoomRepository;
import com.demo.cinema.repository.SeatHoldRepository;
import com.demo.cinema.repository.SeatRepository;
import com.demo.cinema.repository.ShowtimeRepository;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;

@Service
public class ShowtimeService {

    private final ShowtimeRepository showtimeRepository;
    private final MovieRepository movieRepository;
    private final RoomRepository roomRepository;
    private final SeatRepository seatRepository;
    private final SeatHoldRepository seatHoldRepository;
    private final BookingSeatRepository bookingSeatRepository;
    private final BookingRepository bookingRepository;

    public ShowtimeService(ShowtimeRepository showtimeRepository,
                           MovieRepository movieRepository,
                           RoomRepository roomRepository,
                           SeatRepository seatRepository,
                           SeatHoldRepository seatHoldRepository,
                           BookingSeatRepository bookingSeatRepository,
                           BookingRepository bookingRepository) {
        this.showtimeRepository = showtimeRepository;
        this.movieRepository = movieRepository;
        this.roomRepository = roomRepository;
        this.seatRepository = seatRepository;
        this.seatHoldRepository = seatHoldRepository;
        this.bookingSeatRepository = bookingSeatRepository;
        this.bookingRepository = bookingRepository;
    }

    public Showtime createShowtime(ShowtimeRequest request) {
        validateTimeRange(request);
        Room room = roomRepository.findById(request.getRoomId())
                .orElseThrow(() -> new ResourceNotFoundException("Room not found"));
        validateRoomSeatLayout(room.getId());
        validateOverlap(room.getId(), request.getStartTime(), request.getEndTime(), null);

        Showtime showtime = new Showtime();
        apply(showtime, request, room);
        return showtimeRepository.save(showtime);
    }

    public Showtime updateShowtime(Long id, ShowtimeRequest request) {
        validateTimeRange(request);
        Showtime showtime = showtimeRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Showtime not found"));
        Room room = roomRepository.findById(request.getRoomId())
                .orElseThrow(() -> new ResourceNotFoundException("Room not found"));
        validateRoomSeatLayout(room.getId());
        validateOverlap(room.getId(), request.getStartTime(), request.getEndTime(), id);
        apply(showtime, request, room);
        return showtimeRepository.save(showtime);
    }

    public void deleteShowtime(Long id) {
        Showtime showtime = showtimeRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Showtime not found"));
        if (bookingRepository.existsByShowtimeId(id) || !bookingSeatRepository.findByShowtimeIdOrderBySeatSeatRowAscSeatSeatNumberAsc(id).isEmpty()) {
            throw new BusinessException("Cannot delete showtime because it already has bookings");
        }
        seatHoldRepository.deleteByShowtimeId(id);
        showtimeRepository.delete(showtime);
    }

    public List<Map<String, Object>> findByMovie(Long movieId, Long cinemaId) {
        List<Showtime> showtimes = cinemaId == null
                ? showtimeRepository.findByMovieIdOrderByStartTimeAsc(movieId)
                : showtimeRepository.findByMovieIdAndRoomCinemaIdOrderByStartTimeAsc(movieId, cinemaId);
        return showtimes.stream()
                .map(this::toShowtimePayload)
                .toList();
    }

    public List<Map<String, Object>> getCinemasByMovie(Long movieId) {
        return showtimeRepository.findByMovieIdOrderByStartTimeAsc(movieId).stream()
                .map(showtime -> showtime.getRoom().getCinema())
                .collect(Collectors.toMap(
                        cinema -> cinema.getId(),
                        cinema -> {
                            Map<String, Object> payload = new LinkedHashMap<>();
                            payload.put("id", cinema.getId());
                            payload.put("name", cinema.getName());
                            payload.put("address", cinema.getAddress());
                            payload.put("city", cinema.getCity());
                            payload.put("status", cinema.getStatus());
                            return payload;
                        },
                        (left, right) -> left,
                        LinkedHashMap::new
                ))
                .values()
                .stream()
                .toList();
    }

    public List<Map<String, Object>> findByCinema(Long cinemaId) {
        return showtimeRepository.findByRoomCinemaIdOrderByStartTimeAsc(cinemaId).stream()
                .map(this::toShowtimePayload)
                .toList();
    }

    public Map<String, Object> getById(Long showtimeId) {
        Showtime showtime = showtimeRepository.findById(showtimeId)
                .orElseThrow(() -> new ResourceNotFoundException("Showtime not found"));
        return toShowtimePayload(showtime);
    }

    public List<Map<String, Object>> getSeatMap(Long showtimeId, Long currentUserId) {
        Showtime showtime = showtimeRepository.findById(showtimeId)
                .orElseThrow(() -> new ResourceNotFoundException("Showtime not found"));

        LocalDateTime now = LocalDateTime.now();
        List<Seat> seats = seatRepository.findByRoomIdOrderBySeatRowAscSeatNumberAsc(showtime.getRoom().getId());
        List<SeatHold> activeHolds = seatHoldRepository.findByShowtimeIdAndStatusAndHoldUntilAfter(showtimeId, "HOLDING", now);
        Set<Long> heldSeatIds = activeHolds.stream()
                .map(hold -> hold.getSeat().getId())
                .collect(Collectors.toSet());
        Set<Long> heldByCurrentUserSeatIds = currentUserId == null
                ? Set.of()
                : activeHolds.stream()
                .filter(hold -> hold.getUser() != null && currentUserId.equals(hold.getUser().getId()))
                .map(hold -> hold.getSeat().getId())
                .collect(Collectors.toSet());
        Set<Long> soldSeatIds = bookingSeatRepository.findByShowtimeIdOrderBySeatSeatRowAscSeatSeatNumberAsc(showtimeId)
                .stream()
                .map(sold -> sold.getSeat().getId())
                .collect(Collectors.toSet());

        List<Map<String, Object>> result = new ArrayList<>();
        for (Seat seat : seats) {
            Map<String, Object> item = new LinkedHashMap<>();
            item.put("seatId", seat.getId());
            item.put("seatRow", seat.getSeatRow());
            item.put("seatNumber", seat.getSeatNumber());
            item.put("seatType", seat.getSeatType());
            item.put("status", soldSeatIds.contains(seat.getId()) ? "BOOKED" : heldSeatIds.contains(seat.getId()) ? "HOLDING" : "AVAILABLE");
            item.put("heldByCurrentUser", heldByCurrentUserSeatIds.contains(seat.getId()));
            result.add(item);
        }
        return result;
    }

    private void apply(Showtime showtime, ShowtimeRequest request, Room room) {
        showtime.setMovie(movieRepository.findById(request.getMovieId())
                .orElseThrow(() -> new ResourceNotFoundException("Movie not found")));
        showtime.setRoom(room);
        showtime.setStartTime(request.getStartTime());
        showtime.setEndTime(request.getEndTime());
        showtime.setBasePrice(request.getBasePrice());
        showtime.setStatus(normalizeStatus(request.getStatus()));
    }

    private void validateTimeRange(ShowtimeRequest request) {
        if (!request.getEndTime().isAfter(request.getStartTime())) {
            throw new BusinessException("End time must be after start time");
        }
    }

    private void validateOverlap(Long roomId, LocalDateTime startTime, LocalDateTime endTime, Long currentId) {
        boolean overlapping = currentId == null
                ? !showtimeRepository.findByRoomIdAndStartTimeLessThanAndEndTimeGreaterThan(roomId, endTime, startTime).isEmpty()
                : !showtimeRepository.findByRoomIdAndStartTimeLessThanAndEndTimeGreaterThanAndIdNot(roomId, endTime, startTime, currentId).isEmpty();
        if (overlapping) {
            throw new BusinessException("Showtime overlaps with another showtime in the same room");
        }
    }

    private void validateRoomSeatLayout(Long roomId) {
        if (seatRepository.countByRoomId(roomId) <= 0) {
            throw new BusinessException("Room must have a seat layout before creating showtimes");
        }
    }

    private String normalizeStatus(String status) {
        return status == null || status.isBlank() ? "OPEN" : status.trim().toUpperCase(Locale.ROOT);
    }

    private Map<String, Object> toShowtimePayload(Showtime showtime) {
        Set<Long> soldSeatIds = bookingSeatRepository.findByShowtimeIdOrderBySeatSeatRowAscSeatSeatNumberAsc(showtime.getId())
                .stream()
                .map(item -> item.getSeat().getId())
                .collect(Collectors.toSet());
        long roomSeatCount = seatRepository.findByRoomIdOrderBySeatRowAscSeatNumberAsc(showtime.getRoom().getId()).size();

        Map<String, Object> payload = new LinkedHashMap<>();
        payload.put("id", showtime.getId());
        payload.put("movieId", showtime.getMovie().getId());
        payload.put("movieTitle", showtime.getMovie().getTitle());
        payload.put("moviePosterUrl", showtime.getMovie().getPosterUrl());
        payload.put("movieAgeRating", showtime.getMovie().getAgeRating());
        payload.put("movieDurationMinutes", showtime.getMovie().getDurationMinutes());
        payload.put("cinemaId", showtime.getRoom().getCinema().getId());
        payload.put("cinemaName", showtime.getRoom().getCinema().getName());
        payload.put("cinemaCity", showtime.getRoom().getCinema().getCity());
        payload.put("cinemaAddress", showtime.getRoom().getCinema().getAddress());
        payload.put("roomId", showtime.getRoom().getId());
        payload.put("roomName", showtime.getRoom().getName());
        payload.put("screenType", showtime.getRoom().getScreenType());
        payload.put("startTime", showtime.getStartTime());
        payload.put("endTime", showtime.getEndTime());
        payload.put("basePrice", showtime.getBasePrice());
        payload.put("status", showtime.getStatus());
        payload.put("availableSeatCount", Math.max(roomSeatCount - soldSeatIds.size(), 0));
        payload.put("totalSeatCount", roomSeatCount);
        return payload;
    }
}
