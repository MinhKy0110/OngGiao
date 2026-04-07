const bookingSearch = new URLSearchParams(window.location.search);
const bookingShowtimeId = Number(bookingSearch.get("showtimeId"));
const bookingBodyDataset = document.body.dataset;

const bookingState = {
    currentUser: bookingBodyDataset.authenticated === "true"
        ? { fullName: bookingBodyDataset.userName || "Tai khoan" }
        : null,
    showtime: null,
    seats: [],
    selectedSeatIds: [],
    seatPollId: null
};

const bookingEl = {
    logoutBtn: document.getElementById("logoutBtn"),
    movieTitle: document.getElementById("bookingMovieTitle"),
    heroMeta: document.getElementById("bookingHeroMeta"),
    backToMovieBtn: document.getElementById("bookingBackToMovieBtn"),
    continueBtn: document.getElementById("bookingContinueBtn"),
    continueBtnSecondary: document.getElementById("bookingContinueBtnSecondary"),
    showtimeBadge: document.getElementById("bookingShowtimeBadge"),
    message: document.getElementById("bookingMessage"),
    seatMap: document.getElementById("bookingSeatMap"),
    summaryMovie: document.getElementById("bookingSummaryMovie"),
    summaryShowtime: document.getElementById("bookingSummaryShowtime"),
    summarySeats: document.getElementById("bookingSummarySeats"),
    summaryCount: document.getElementById("bookingSummaryCount"),
    summaryUnitPrice: document.getElementById("bookingSummaryUnitPrice"),
    summaryTotal: document.getElementById("bookingSummaryTotal")
};

bindBookingEvents();
bootstrapBookingPage();

function bindBookingEvents() {
    if (bookingEl.logoutBtn) {
        bookingEl.logoutBtn.addEventListener("click", logoutBookingPage);
    }
    bookingEl.continueBtn.addEventListener("click", continueToPayment);
    bookingEl.continueBtnSecondary.addEventListener("click", continueToPayment);
    window.addEventListener("beforeunload", stopSeatPolling);
    document.addEventListener("visibilitychange", () => {
        if (document.hidden) {
            stopSeatPolling();
        } else {
            startSeatPolling();
        }
    });
}

async function bootstrapBookingPage() {
    if (!bookingShowtimeId) {
        setBookingFeedback("error", "Khong tim thay suat chieu de chon ghe.");
        disableBookingActions(true);
        return;
    }

    try {
        await loadShowtimeDetail();
        await loadSeatMap();
        startSeatPolling();
        renderBookingSummary();
        setBookingFeedback("info", bookingState.currentUser
            ? "Chon ghe roi bam Tiep tuc de sang buoc thanh toan."
            : "Ban can dang nhap truoc khi tiep tuc thanh toan.");
    } catch (error) {
        setBookingFeedback("error", error.message);
        disableBookingActions(true);
    }
}

async function loadShowtimeDetail() {
    const response = await apiFetch(`/api/showtimes/${bookingShowtimeId}`);
    bookingState.showtime = response.data;
    renderShowtimeDetail();
}

async function loadSeatMap() {
    const response = await apiFetch(`/api/showtimes/${bookingShowtimeId}/seats`);
    bookingState.seats = response.data || [];
    renderBookingSeatMap();
}

function renderShowtimeDetail() {
    const showtime = bookingState.showtime;
    if (!showtime) {
        return;
    }

    document.title = `${showtime.movieTitle} - Chon ghe - CinemaHub`;
    bookingEl.movieTitle.textContent = showtime.movieTitle || "Chon ghe";
    bookingEl.heroMeta.textContent = `${showtime.cinemaName} | ${showtime.roomName} | ${formatDateTime(showtime.startTime)}`;
    bookingEl.showtimeBadge.textContent = `${showtime.roomName} | ${formatDateTime(showtime.startTime)}`;
    bookingEl.backToMovieBtn.href = `/movies/${showtime.movieId}`;
}

function renderBookingSeatMap() {
    if (!bookingState.seats.length) {
        bookingEl.seatMap.className = "seat-map empty-state";
        bookingEl.seatMap.textContent = "Suat chieu nay chua co so do ghe.";
        return;
    }

    const grouped = groupBy(bookingState.seats, (seat) => seat.seatRow);
    bookingEl.seatMap.className = "seat-map";
    bookingEl.seatMap.innerHTML = `
        <div class="seat-map-screen">MAN HINH</div>
        <div class="seat-map-legend">
            <span class="seat-legend-item"><i class="seat-legend-swatch seat-legend-standard"></i> Ghe thuong</span>
            <span class="seat-legend-item"><i class="seat-legend-swatch seat-legend-vip"></i> Ghe VIP</span>
            <span class="seat-legend-item"><i class="seat-legend-swatch seat-legend-held-by-you"></i> Ban dang giu</span>
            <span class="seat-legend-item"><i class="seat-legend-swatch seat-legend-holding"></i> Dang giu</span>
            <span class="seat-legend-item"><i class="seat-legend-swatch seat-legend-booked"></i> Da dat</span>
            <span class="seat-legend-item"><i class="seat-legend-swatch seat-legend-selected"></i> Ghe ban chon</span>
        </div>
        <div class="seat-map-layout">
            ${Object.entries(grouped).map(([row, seats]) => `
                <div class="seat-row">
                    <div class="row-label">${escapeHtml(row)}</div>
                    <div class="seat-row-grid">
                        ${seats.map((seat, index) => {
                            const statusClass = seat.status === "BOOKED"
                                ? "seat-booked"
                                : seat.heldByCurrentUser
                                    ? "seat-held-by-you"
                                    : seat.status === "HOLDING"
                                        ? "seat-holding"
                                        : "seat-available";
                            const selectedClass = bookingState.selectedSeatIds.includes(seat.seatId) ? "seat-selected" : "";
                            const vipClass = String(seat.seatType || "").toUpperCase() === "VIP" ? "seat-vip" : "seat-standard";
                            const aisleClass = index === Math.floor(seats.length / 2) ? "seat-after-aisle" : "";
                            const disabled = seat.status !== "AVAILABLE" ? "disabled" : "";
                            return `<button class="seat-btn ${statusClass} ${selectedClass} ${vipClass} ${aisleClass}" data-seat-id="${seat.seatId}" ${disabled}><span>${seat.seatNumber}</span></button>`;
                        }).join("")}
                    </div>
                </div>
            `).join("")}
        </div>
    `;

    document.querySelectorAll("[data-seat-id]").forEach((button) => {
        button.addEventListener("click", () => toggleBookingSeat(Number(button.dataset.seatId)));
    });
}

function toggleBookingSeat(seatId) {
    if (bookingState.selectedSeatIds.includes(seatId)) {
        bookingState.selectedSeatIds = bookingState.selectedSeatIds.filter((id) => id !== seatId);
    } else {
        bookingState.selectedSeatIds = [...bookingState.selectedSeatIds, seatId];
    }
    renderBookingSeatMap();
    renderBookingSummary();
}

function startSeatPolling() {
    if (!bookingShowtimeId || bookingState.seatPollId || document.hidden) {
        return;
    }
    bookingState.seatPollId = window.setInterval(() => refreshSeatMap(true), 3000);
}

function stopSeatPolling() {
    if (!bookingState.seatPollId) {
        return;
    }
    window.clearInterval(bookingState.seatPollId);
    bookingState.seatPollId = null;
}

async function refreshSeatMap(silent) {
    if (!bookingShowtimeId) {
        return;
    }
    try {
        const response = await apiFetch(`/api/showtimes/${bookingShowtimeId}/seats`);
        const nextSeats = response.data || [];
        const invalidSelections = bookingState.selectedSeatIds
            .map((seatId) => nextSeats.find((seat) => seat.seatId === seatId))
            .filter((seat) => seat && seat.status !== "AVAILABLE")
            .map((seat) => `${seat.seatRow}${seat.seatNumber}`);

        bookingState.seats = nextSeats;
        bookingState.selectedSeatIds = bookingState.selectedSeatIds.filter((seatId) => {
            const seat = nextSeats.find((item) => item.seatId === seatId);
            return seat && seat.status === "AVAILABLE";
        });
        renderBookingSeatMap();
        renderBookingSummary();

        if (invalidSelections.length) {
            setBookingFeedback("error", `Ghe ${invalidSelections.join(", ")} vua duoc nguoi khac giu hoac dat.`);
        } else if (!silent) {
            setBookingFeedback("info", "So do ghe da duoc cap nhat.");
        }
    } catch (error) {
        if (!silent) {
            setBookingFeedback("error", error.message);
        }
    }
}

function renderBookingSummary() {
    const showtime = bookingState.showtime;
    const selectedSeats = bookingState.seats.filter((seat) => bookingState.selectedSeatIds.includes(seat.seatId));
    const seatLabels = selectedSeats.map((seat) => `${seat.seatRow}${seat.seatNumber}`);
    const unitPrice = Number(showtime?.basePrice || 0);
    const total = unitPrice * selectedSeats.length;

    bookingEl.summaryMovie.textContent = showtime?.movieTitle || "-";
    bookingEl.summaryShowtime.textContent = showtime ? `${showtime.roomName} | ${formatDateTime(showtime.startTime)}` : "-";
    bookingEl.summarySeats.textContent = seatLabels.length ? seatLabels.join(", ") : "Chua chon ghe";
    bookingEl.summaryCount.textContent = `${selectedSeats.length} ve`;
    bookingEl.summaryUnitPrice.textContent = formatPrice(unitPrice);
    bookingEl.summaryTotal.textContent = formatPrice(total);
    disableBookingActions(!bookingState.selectedSeatIds.length);
}

function continueToPayment() {
    if (!bookingState.currentUser) {
        window.location.href = "/login";
        return;
    }
    if (!bookingState.selectedSeatIds.length) {
        setBookingFeedback("error", "Hay chon it nhat mot ghe truoc khi tiep tuc.");
        return;
    }

    const params = new URLSearchParams();
    params.set("showtimeId", String(bookingShowtimeId));
    params.set("seatIds", bookingState.selectedSeatIds.join(","));
    window.location.href = `/payment?${params.toString()}`;
}

async function logoutBookingPage() {
    try {
        await apiFetch("/api/auth/logout", { method: "POST" });
    } catch {
    }
    window.location.href = "/";
}

function disableBookingActions(disabled) {
    bookingEl.continueBtn.disabled = disabled;
    bookingEl.continueBtnSecondary.disabled = disabled;
}

function setBookingFeedback(type, message) {
    bookingEl.message.className = `feedback-box ${type}`;
    bookingEl.message.textContent = message || "";
}

async function apiFetch(path, options = {}) {
    const response = await fetch(path, {
        credentials: "same-origin",
        headers: {
            "Content-Type": "application/json",
            ...(options.headers || {})
        },
        ...options
    });

    let payload;
    try {
        payload = await response.json();
    } catch {
        throw new Error("API tra ve du lieu khong hop le.");
    }

    if (!response.ok || payload.success === false) {
        throw new Error(payload.message || "Yeu cau that bai.");
    }
    return payload;
}

function formatDateTime(value) {
    return value ? new Date(value).toLocaleString("vi-VN") : "N/A";
}

function formatPrice(value) {
    return new Intl.NumberFormat("vi-VN", { style: "currency", currency: "VND" }).format(Number(value || 0));
}

function groupBy(items, keyFn) {
    return items.reduce((acc, item) => {
        const key = keyFn(item);
        if (!acc[key]) {
            acc[key] = [];
        }
        acc[key].push(item);
        return acc;
    }, {});
}

function escapeHtml(value) {
    return String(value ?? "")
        .replaceAll("&", "&amp;")
        .replaceAll("<", "&lt;")
        .replaceAll(">", "&gt;")
        .replaceAll("\"", "&quot;")
        .replaceAll("'", "&#39;");
}
