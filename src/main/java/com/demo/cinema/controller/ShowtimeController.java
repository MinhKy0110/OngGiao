package com.demo.cinema.controller;

import com.demo.cinema.config.SessionUtil;
import com.demo.cinema.dto.ApiResponse;
import com.demo.cinema.service.ShowtimeService;
import jakarta.servlet.http.HttpSession;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/showtimes")
public class ShowtimeController {

    private final ShowtimeService showtimeService;

    public ShowtimeController(ShowtimeService showtimeService) {
        this.showtimeService = showtimeService;
    }

    @GetMapping("/movie/{movieId}")
    public ApiResponse<List<Map<String, Object>>> getShowtimesByMovie(@PathVariable Long movieId,
                                                                      @RequestParam(required = false) Long cinemaId) {
        return ApiResponse.success("Showtimes fetched successfully", showtimeService.findByMovie(movieId, cinemaId));
    }

    @GetMapping("/movie/{movieId}/cinemas")
    public ApiResponse<List<Map<String, Object>>> getCinemasByMovie(@PathVariable Long movieId) {
        return ApiResponse.success("Cinemas fetched successfully", showtimeService.getCinemasByMovie(movieId));
    }

    @GetMapping("/cinema/{cinemaId}")
    public ApiResponse<List<Map<String, Object>>> getShowtimesByCinema(@PathVariable Long cinemaId) {
        return ApiResponse.success("Showtimes fetched successfully", showtimeService.findByCinema(cinemaId));
    }

    @GetMapping("/{showtimeId}")
    public ApiResponse<Map<String, Object>> getShowtimeDetail(@PathVariable Long showtimeId) {
        return ApiResponse.success("Showtime fetched successfully", showtimeService.getById(showtimeId));
    }

    @GetMapping("/{showtimeId}/seats")
    public ApiResponse<List<Map<String, Object>>> getSeatMap(@PathVariable Long showtimeId, HttpSession session) {
        return ApiResponse.success("Seat map fetched successfully", showtimeService.getSeatMap(showtimeId, currentUserId(session)));
    }

    private Long currentUserId(HttpSession session) {
        Map<String, Object> currentUser = SessionUtil.getCurrentUser(session);
        if (currentUser == null) {
            return null;
        }
        Object id = currentUser.get("id");
        return id instanceof Number number ? number.longValue() : null;
    }
}
