const API_BASE = '';
const movieId = Number(window.location.pathname.split('/').pop());
const bodyDataset = document.body.dataset;

const state = {
    currentUser: bodyDataset.authenticated === 'true'
        ? {
            fullName: bodyDataset.userName || 'Tài khoản',
            roles: bodyDataset.isAdmin === 'true' ? ['ADMIN'] : ['USER']
        }
        : null,
    movie: null,
    cinemas: [],
    selectedCinemaId: null,
    showtimes: [],
    selectedShowtime: null,
    seats: [],
    selectedSeatIds: [],
    pendingHoldSeatIds: [],
    pendingPaymentSeatLabels: [],
    reviews: []
};

const el = {
    movieHero: document.getElementById('movieHero'),
    movieHeroPoster: document.getElementById('movieHeroPoster'),
    movieHeroTitle: document.getElementById('movieHeroTitle'),
    movieHeroDescription: document.getElementById('movieHeroDescription'),
    movieHeroTags: document.getElementById('movieHeroTags'),
    heroBookingBtn: document.getElementById('heroBookingBtn'),
    movieDirector: document.getElementById('movieDirector'),
    movieReleaseDate: document.getElementById('movieReleaseDate'),
    movieDuration: document.getElementById('movieDuration'),
    watchTrailerBtn: document.getElementById('watchTrailerBtn'),
    logoutBtn: document.getElementById('logoutBtn'),
    movieDetail: document.getElementById('movieDetail'),
    selectedMovieHint: document.getElementById('selectedMovieHint'),
    cinemaList: document.getElementById('cinemaList'),
    selectedCinemaHint: document.getElementById('selectedCinemaHint'),
    showtimeList: document.getElementById('showtimeList'),
    selectedShowtimeHint: document.getElementById('selectedShowtimeHint'),
    selectedShowtimeLabel: document.getElementById('selectedShowtimeLabel'),
    selectedSeatsLabel: document.getElementById('selectedSeatsLabel'),
    seatToolbar: document.getElementById('seatToolbar'),
    seatMap: document.getElementById('seatMap'),
    bookingMessage: document.getElementById('bookingMessage'),
    bookingResult: document.getElementById('bookingResult'),
    releaseHoldBtn: document.getElementById('releaseHoldBtn'),
    reviewMessage: document.getElementById('reviewMessage'),
    reviewEligibilityHint: document.getElementById('reviewEligibilityHint'),
    reviewAverage: document.getElementById('reviewAverage'),
    reviewCount: document.getElementById('reviewCount'),
    reviewForm: document.getElementById('reviewForm'),
    reviewList: document.getElementById('reviewList'),
    reviewModal: document.getElementById('reviewModal'),
    reviewModalForm: document.getElementById('reviewModalForm'),
    closeReviewModalBtn: document.getElementById('closeReviewModalBtn'),
    cancelReviewModalBtn: document.getElementById('cancelReviewModalBtn'),
    trailerModal: document.getElementById('trailerModal'),
    trailerModalTitle: document.getElementById('trailerModalTitle'),
    trailerFrame: document.getElementById('trailerFrame'),
    openTrailerInNewTab: document.getElementById('openTrailerInNewTab'),
    closeTrailerModalBtn: document.getElementById('closeTrailerModalBtn'),
    movieTabs: Array.from(document.querySelectorAll('.movie-tab'))
};

bindEvents();
bootstrap();

function bindIfPresent(node, eventName, handler) {
    if (node) {
        node.addEventListener(eventName, handler);
    }
}

function bindEvents() {
    bindIfPresent(el.logoutBtn, 'click', logout);
    bindIfPresent(document.getElementById('holdSeatsBtn'), 'click', holdSeats);
    bindIfPresent(document.getElementById('checkoutBtn'), 'click', startPaymentFlow);
    bindIfPresent(el.releaseHoldBtn, 'click', releaseHeldSeats);
    bindIfPresent(el.reviewForm, 'submit', submitReview);
    bindIfPresent(el.reviewModalForm, 'submit', submitReviewEdit);
    bindIfPresent(el.closeReviewModalBtn, 'click', closeReviewModal);
    bindIfPresent(el.cancelReviewModalBtn, 'click', closeReviewModal);
    bindIfPresent(el.reviewModal, 'click', event => {
        if (event.target === el.reviewModal) closeReviewModal();
    });
    bindIfPresent(el.watchTrailerBtn, 'click', openTrailerModal);
    bindIfPresent(el.closeTrailerModalBtn, 'click', closeTrailerModal);
    bindIfPresent(el.trailerModal, 'click', event => {
        if (event.target === el.trailerModal) closeTrailerModal();
    });
    document.addEventListener('keydown', event => {
        if (event.key === 'Escape') {
            if (el.reviewModal && !el.reviewModal.classList.contains('hidden')) closeReviewModal();
            if (el.trailerModal && !el.trailerModal.classList.contains('hidden')) closeTrailerModal();
        }
    });
    document.addEventListener('scroll', updateActiveTab, { passive: true });
    el.movieTabs.forEach(tab => tab.addEventListener('click', () => window.setTimeout(updateActiveTab, 80)));
}

async function bootstrap() {
    if (el.releaseHoldBtn) {
        el.releaseHoldBtn.disabled = true;
    }
    await hydrateCurrentUser();
    await loadMovie();
    await loadCinemasForMovie();
    await loadReviews();
    updateActiveTab();
}

async function hydrateCurrentUser() {
    if (!state.currentUser) {
        return;
    }
    try {
        const response = await apiFetch('/api/auth/me');
        state.currentUser = response.data;
    } catch {
        state.currentUser = null;
    }
}

async function logout() {
    try {
        await apiFetch('/api/auth/logout', { method: 'POST' });
    } catch {
    }
    window.location.href = '/';
}

async function loadMovie() {
    try {
        const response = await apiFetch(`/api/movies/${movieId}`);
        state.movie = response.data;
        renderMovie();
    } catch (error) {
        document.title = 'Không tìm thấy phim - CinemaHub';
        el.movieHeroTitle.textContent = 'Không tìm thấy phim';
        el.movieHeroDescription.textContent = error.message;
        el.movieDetail.className = 'feature-card empty-state';
        el.movieDetail.textContent = error.message;
    }
}

function renderMovie() {
    if (!state.movie) return;
    document.title = `${state.movie.title} - CinemaHub`;
    el.movieHeroTitle.textContent = state.movie.title;
    el.movieHeroDescription.textContent = state.movie.description || 'Chưa có mô tả.';
    el.selectedMovieHint.textContent = `Phim #${state.movie.id}`;
    el.movieDirector.textContent = state.movie.director || 'Đang cập nhật';
    el.movieReleaseDate.textContent = state.movie.releaseDate || 'Đang cập nhật';
    el.movieDuration.textContent = `${Number(state.movie.durationMinutes || 0)} phút`;
    el.movieHeroTags.innerHTML = `
        <span class="hero-badge">${escapeHtml(formatBusinessStatus(state.movie.status || 'UNKNOWN'))}</span>
        <span class="hero-badge">${escapeHtml(state.movie.language || 'N/A')}</span>
        <span class="hero-badge">${escapeHtml(state.movie.ageRating || 'N/A')}</span>
        ${(state.movie.genreNames || []).map(genre => `<span class="hero-badge">${escapeHtml(genre)}</span>`).join('')}
    `;
    if (state.movie.posterUrl) {
        el.movieHero.style.setProperty('--movie-poster-url', `url("${state.movie.posterUrl}")`);
        el.movieHeroPoster.src = state.movie.posterUrl;
        el.movieHeroPoster.alt = state.movie.title;
        el.movieHeroPoster.classList.remove('hidden');
    } else {
        el.movieHeroPoster.removeAttribute('src');
        el.movieHeroPoster.classList.add('hidden');
    }
    const trailerUrl = normalizeTrailerUrl(state.movie.trailerUrl);
    el.watchTrailerBtn.classList.toggle('hidden', !trailerUrl);
    el.openTrailerInNewTab.classList.toggle('hidden', !trailerUrl);
    if (trailerUrl) el.openTrailerInNewTab.href = state.movie.trailerUrl;
    el.movieDetail.className = 'feature-card movie-detail-card';
    el.movieDetail.innerHTML = `
        <p class="section-kicker">Chi tiết phim</p>
        <h3>${escapeHtml(state.movie.title)}</h3>
        <p>${escapeHtml(state.movie.description || 'Chưa có mô tả.')}</p>
        <div class="tag-row">
            <span class="tag">${escapeHtml(state.movie.language || 'Đang cập nhật')}</span>
            <span class="tag">${escapeHtml(state.movie.ageRating || 'N/A')}</span>
            <span class="tag">${escapeHtml(state.movie.director || 'Chưa cập nhật')}</span>
            <span class="tag">${state.movie.releaseDate ? escapeHtml(state.movie.releaseDate) : 'Chưa có ngày'}</span>
        </div>
        <div class="tag-row">${(state.movie.genreNames || []).map(genre => `<span class="tag">${escapeHtml(genre)}</span>`).join('')}</div>
    `;
}

async function loadCinemasForMovie() {
    if (!state.movie) return;
    try {
        const response = await apiFetch(`/api/showtimes/movie/${movieId}/cinemas`);
        state.cinemas = response.data || [];
        const firstCinema = state.cinemas[0];
        state.selectedCinemaId = firstCinema ? Number(firstCinema.id) : null;
        renderCinemaInfo();
        if (state.selectedCinemaId) await loadShowtimes();
    } catch (error) {
        el.cinemaList.innerHTML = `<div class="feature-card empty-state">${escapeHtml(error.message)}</div>`;
    }
}

function renderCinemaInfo() {
    if (!state.cinemas.length) {
        el.cinemaList.innerHTML = '<div class="feature-card empty-state">Phim này hiện chưa có rạp nào đang mở suất chiếu.</div>';
        el.selectedCinemaHint.textContent = 'Chưa có rạp';
        return;
    }

    const selectedCinema = state.cinemas.find(cinema => Number(cinema.id) === Number(state.selectedCinemaId)) || state.cinemas[0];
    el.selectedCinemaHint.textContent = selectedCinema ? `${selectedCinema.name} - ${selectedCinema.city}` : 'Chưa chọn rạp';
    el.cinemaList.innerHTML = state.cinemas.map(cinema => `
        <button type="button" class="cinema-card ${Number(cinema.id) === Number(state.selectedCinemaId) ? 'active' : ''}" data-cinema-id="${cinema.id}">
            <span class="cinema-card-city">${escapeHtml(cinema.city || '')}</span>
            <strong>${escapeHtml(cinema.name || 'CinemaHub Central')}</strong>
            <p>${escapeHtml(cinema.address || '')}</p>
        </button>
    `).join('');
    document.querySelectorAll('[data-cinema-id]').forEach(button => {
        button.addEventListener('click', async () => {
            const cinemaId = Number(button.dataset.cinemaId || 0);
            if (!cinemaId || cinemaId === Number(state.selectedCinemaId)) {
                return;
            }
            state.selectedCinemaId = cinemaId;
            state.showtimes = [];
            renderCinemaInfo();
            await loadShowtimes();
        });
    });
}

async function loadShowtimes() {
    if (!state.selectedCinemaId) {
        renderShowtimes();
        return;
    }
    try {
        const response = await apiFetch(`/api/showtimes/movie/${movieId}?cinemaId=${state.selectedCinemaId}`);
        state.showtimes = response.data || [];
        renderShowtimes();
    } catch (error) {
        el.showtimeList.innerHTML = `<div class="feature-card empty-state">${escapeHtml(error.message)}</div>`;
    }
}

function renderShowtimes() {
    if (!state.selectedCinemaId) {
        el.showtimeList.innerHTML = '<div class="feature-card empty-state">Chưa có rạp hoạt động.</div>';
        return;
    }
    if (!state.showtimes.length) {
        if (el.heroBookingBtn) {
            el.heroBookingBtn.href = '#infoSection';
            el.heroBookingBtn.textContent = 'Chưa có suất chiếu';
        }
        el.showtimeList.innerHTML = '<div class="feature-card empty-state">Phim này hiện chưa có suất chiếu nào.</div>';
        return;
    }

    if (el.heroBookingBtn) {
        el.heroBookingBtn.href = `/booking?showtimeId=${state.showtimes[0].id}`;
        el.heroBookingBtn.textContent = 'Đặt vé';
    }

    el.showtimeList.innerHTML = state.showtimes.map(showtime => `
        <div class="showtime-item showtime-rich-item showtime-ticket-card">
            <div>
                <strong>${formatDateTime(showtime.startTime)}</strong>
                <p class="muted">${escapeHtml(showtime.roomName)} | ${escapeHtml(showtime.screenType)} | ${escapeHtml(showtime.cinemaAddress)}</p>
                <div class="tag-row">
                    <span class="tag">Còn ${Number(showtime.availableSeatCount || 0)}/${Number(showtime.totalSeatCount || 0)} ghế</span>
                    <span class="tag">${formatPrice(showtime.basePrice)}</span>
                    <span class="tag">${escapeHtml(formatBusinessStatus(showtime.status || ''))}</span>
                </div>
            </div>
            <a class="secondary-btn link-btn" href="/booking?showtimeId=${showtime.id}">Đặt vé</a>
        </div>
    `).join('');
}

async function selectShowtime(showtimeId, options = {}) {
    state.selectedShowtime = state.showtimes.find(showtime => Number(showtime.id) === Number(showtimeId)) || null;
    state.selectedSeatIds = [];
    state.pendingHoldSeatIds = [];
    state.pendingPaymentSeatLabels = [];
    renderSelectedSeats();
    hideResult();
    if (!state.selectedShowtime) return;

    renderShowtimes();
    el.selectedShowtimeHint.textContent = `Đang hiển thị ghế của suất #${showtimeId}`;
    el.selectedShowtimeLabel.textContent = `${state.selectedShowtime.roomName} | ${formatDateTime(state.selectedShowtime.startTime)}`;
    el.seatToolbar.classList.remove('hidden');
    if (el.releaseHoldBtn) {
        el.releaseHoldBtn.disabled = false;
    }
    try {
        const response = await apiFetch(`/api/showtimes/${showtimeId}/seats`);
        state.seats = response.data || [];
        renderSeatMap();
        setFeedback(el.bookingMessage, 'info', state.currentUser ? 'Chọn ghế rồi bấm Giữ chỗ hoặc Thanh toán.' : 'Bạn cần đăng nhập trước khi đặt vé.');
        if (options.scrollIntoView) {
            document.getElementById('bookingSection').scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
        updateActiveTab();
    } catch (error) {
        el.seatMap.innerHTML = `<div class="feature-card empty-state">${escapeHtml(error.message)}</div>`;
    }
}

function renderSeatMap() {
    if (!state.selectedShowtime || !state.seats.length) {
        el.seatMap.className = 'seat-map empty-state';
        el.seatMap.textContent = 'Sơ đồ ghế sẽ hiện ở đây.';
        return;
    }
    el.seatMap.className = 'seat-map';
    const grouped = groupBy(state.seats, seat => seat.seatRow);
    el.seatMap.innerHTML = `
        <div class="seat-map-screen">MÀN HÌNH</div>
        <div class="seat-map-legend">
            <span class="seat-legend-item"><i class="seat-legend-swatch seat-legend-standard"></i> Ghế thường</span>
            <span class="seat-legend-item"><i class="seat-legend-swatch seat-legend-vip"></i> Ghế VIP</span>
            <span class="seat-legend-item"><i class="seat-legend-swatch seat-legend-holding"></i> Đang giữ</span>
            <span class="seat-legend-item"><i class="seat-legend-swatch seat-legend-booked"></i> Đã đặt</span>
            <span class="seat-legend-item"><i class="seat-legend-swatch seat-legend-selected"></i> Đang chọn</span>
        </div>
        <div class="seat-map-layout">
            ${Object.entries(grouped).map(([row, seats]) => `
                <div class="seat-row">
                    <div class="row-label">${escapeHtml(row)}</div>
                    <div class="seat-row-grid">
                        ${seats.map((seat, index) => {
                            const statusClass = seat.status === 'BOOKED' ? 'seat-booked' : seat.status === 'HOLDING' ? 'seat-holding' : 'seat-available';
                            const selectedClass = state.selectedSeatIds.includes(seat.seatId) ? 'seat-selected' : '';
                            const vipClass = String(seat.seatType || '').toUpperCase() === 'VIP' ? 'seat-vip' : 'seat-standard';
                            const aisleClass = index === Math.floor(seats.length / 2) ? 'seat-after-aisle' : '';
                            const disabled = seat.status !== 'AVAILABLE' ? 'disabled' : '';
                            return `<button class="seat-btn ${statusClass} ${selectedClass} ${vipClass} ${aisleClass}" data-seat-id="${seat.seatId}" title="${escapeHtml(`${seat.seatRow}${seat.seatNumber} - ${seat.seatType || 'STANDARD'}`)}" ${disabled}><span>${seat.seatNumber}</span></button>`;
                        }).join('')}
                    </div>
                </div>
            `).join('')}
        </div>
    `;
    document.querySelectorAll('[data-seat-id]').forEach(button => {
        button.addEventListener('click', () => toggleSeat(Number(button.dataset.seatId)));
    });
}

function toggleSeat(seatId) {
    if (state.selectedSeatIds.includes(seatId)) {
        state.selectedSeatIds = state.selectedSeatIds.filter(id => id !== seatId);
    } else {
        state.selectedSeatIds.push(seatId);
    }
    state.pendingPaymentSeatLabels = [];
    renderSelectedSeats();
    renderSeatMap();
}

function renderSelectedSeats() {
    if (!state.selectedSeatIds.length) {
        if (state.pendingPaymentSeatLabels.length) {
            el.selectedSeatsLabel.textContent = `Đang giữ: ${state.pendingPaymentSeatLabels.join(', ')}`;
            return;
        }
        el.selectedSeatsLabel.textContent = 'Chưa chọn ghế';
        return;
    }
    el.selectedSeatsLabel.textContent = `Đang chọn: ${getSelectedSeatLabels().join(', ')}`;
}

function getSelectedSeatLabels() {
    return state.seats.filter(seat => state.selectedSeatIds.includes(seat.seatId)).map(seat => `${seat.seatRow}${seat.seatNumber}`);
}

async function holdSeats() {
    if (!ensureUser()) return null;
    if (!state.selectedShowtime) {
        setFeedback(el.bookingMessage, 'error', 'Cần chọn suất chiếu trước khi giữ ghế.');
        return null;
    }
    if (!state.selectedSeatIds.length) {
        setFeedback(el.bookingMessage, 'error', 'Hãy chọn ít nhất một ghế để giữ chỗ.');
        return null;
    }
    setFeedback(el.bookingMessage, 'info', 'Đang gửi yêu cầu giữ chỗ...');
    try {
        const response = await apiFetch('/api/bookings/hold-seats', {
            method: 'POST',
            body: JSON.stringify({
                userId: state.currentUser.id,
                showtimeId: state.selectedShowtime.id,
                seatIds: state.selectedSeatIds
            })
        });
        state.pendingHoldSeatIds = [...state.selectedSeatIds];
        state.pendingPaymentSeatLabels = getSelectedSeatLabels();
        state.selectedSeatIds = [];
        renderSelectedSeats();
        await refreshSeatMap();
        setFeedback(el.bookingMessage, 'success', response.message || 'Giữ chỗ thành công.');
        return response;
    } catch (error) {
        setFeedback(el.bookingMessage, 'error', error.message);
        return null;
    }
}

async function releaseHeldSeats() {
    if (!ensureUser()) return;
    if (!state.selectedShowtime) {
        setFeedback(el.bookingMessage, 'error', 'Cần chọn suất chiếu trước khi hủy giữ chỗ.');
        return;
    }
    setFeedback(el.bookingMessage, 'info', 'Đang hủy ghế đang giữ...');
    try {
        const response = await apiFetch(`/api/bookings/hold-seats?showtimeId=${state.selectedShowtime.id}`, {
            method: 'DELETE'
        });
        state.pendingHoldSeatIds = [];
        state.pendingPaymentSeatLabels = [];
        state.selectedSeatIds = [];
        renderSelectedSeats();
        await refreshSeatMap();
        setFeedback(el.bookingMessage, 'success', response.message || 'Đã hủy giữ chỗ.');
    } catch (error) {
        setFeedback(el.bookingMessage, 'error', error.message);
    }
}

async function startPaymentFlow() {
    if (!ensureUser()) return;
    if (!state.selectedShowtime) {
        setFeedback(el.bookingMessage, 'error', 'Cần chọn suất chiếu trước khi thanh toán.');
        return;
    }
    if (!state.selectedSeatIds.length && !state.pendingPaymentSeatLabels.length) {
        setFeedback(el.bookingMessage, 'error', 'Hãy chọn ghế trước khi sang trang thanh toán.');
        return;
    }

    if (state.selectedSeatIds.length) {
        const held = await holdSeats();
        if (!held) {
            return;
        }
    }

    const params = new URLSearchParams();
    params.set('showtimeId', String(state.selectedShowtime.id));
    const seatIdsForPayment = state.pendingHoldSeatIds.length ? state.pendingHoldSeatIds : state.selectedSeatIds;
    if (seatIdsForPayment.length) {
        params.set('seatIds', seatIdsForPayment.join(','));
    }
    window.location.href = `/payment?${params.toString()}`;
}

async function refreshSeatMap() {
    if (!state.selectedShowtime) return;
    const response = await apiFetch(`/api/showtimes/${state.selectedShowtime.id}/seats`);
    state.seats = response.data || [];
    renderSeatMap();
}

async function loadReviews() {
    if (!state.movie) return;
    try {
        const response = await apiFetch(`/api/movies/${movieId}/reviews`);
        state.reviews = response.data || [];
        renderReviews();
    } catch (error) {
        state.reviews = [];
        setFeedback(el.reviewMessage, 'error', error.message);
        renderReviews();
    }
}

function renderReviews() {
    if (!state.movie) {
        el.reviewAverage.textContent = '0.0';
        el.reviewCount.textContent = '';
        el.reviewList.innerHTML = '<div class="feature-card empty-state">Đang tải phim.</div>';
        return;
    }
    const average = state.reviews.length ? (state.reviews.reduce((sum, review) => sum + Number(review.rating || 0), 0) / state.reviews.length) : 0;
    el.reviewAverage.textContent = average.toFixed(1);
    el.reviewCount.textContent = `${state.reviews.length} đánh giá`;
    if (!state.reviews.length) {
        setFeedback(el.reviewMessage, 'info', state.currentUser ? 'Chưa có đánh giá nào. Hãy trở thành người đầu tiên bình luận.' : 'Chưa có đánh giá nào cho phim này.');
        el.reviewList.innerHTML = '<div class="feature-card empty-state">Chưa có đánh giá nào.</div>';
        return;
    }
    setFeedback(el.reviewMessage, 'success', 'Đánh giá và bình luận đã được cập nhật.');
    el.reviewList.innerHTML = state.reviews.map(review => renderReviewCard(review)).join('');
    document.querySelectorAll('.review-edit-btn').forEach(button => button.addEventListener('click', () => openReviewModal(Number(button.dataset.reviewId))));
    document.querySelectorAll('.review-delete-btn').forEach(button => button.addEventListener('click', () => deleteReview(Number(button.dataset.reviewId))));
    document.querySelectorAll('.review-like-btn').forEach(button => button.addEventListener('click', () => toggleReviewLike(Number(button.dataset.reviewId))));
}

function renderReviewCard(review) {
    const isOwner = state.currentUser && Number(review.userId) === Number(state.currentUser.id);
    const likeButtonClass = review.likedByCurrentUser ? 'review-like-btn active' : 'review-like-btn';
    return `
        <article class="review-card">
            <div class="review-head review-head-stacked">
                <div>
                    <div class="review-badge-row">${review.verifiedPurchase ? '<span class="tag verified-tag">Đã xem phim</span>' : ''}</div>
                    <div class="review-user-block">
                        <div class="review-avatar">${escapeHtml(String(review.userName || 'U').trim().charAt(0).toUpperCase())}</div>
                        <div>
                            <p class="review-user-name">${escapeHtml(review.userName)}</p>
                            <div class="review-stars">${renderStars(review.rating)}</div>
                        </div>
                    </div>
                </div>
                <span class="tag review-date">${formatDateTime(review.createdAt)}</span>
            </div>
            <p class="review-content">${escapeHtml(review.content)}</p>
            <div class="review-footer">
                <button class="${likeButtonClass}" data-review-id="${review.id}" ${state.currentUser ? '' : 'disabled'}>
                    <span class="review-like-icon">&#9829;</span>
                    <span>Thích</span>
                    <strong>${Number(review.likeCount || 0)}</strong>
                </button>
                <div class="ticket-actions">
                    ${isOwner ? `<button class="ghost-btn review-edit-btn" data-review-id="${review.id}">Sửa</button><button class="ghost-btn review-delete-btn" data-review-id="${review.id}">Xóa</button>` : ''}
                </div>
            </div>
        </article>
    `;
}

async function submitReview(event) {
    event.preventDefault();
    if (!ensureUser()) {
        setFeedback(el.reviewMessage, 'error', 'Bạn cần đăng nhập trước khi viết bình luận.');
        return;
    }
    const form = new FormData(event.target);
    setFeedback(el.reviewMessage, 'info', 'Đang gửi đánh giá...');
    try {
        await apiFetch(`/api/movies/${movieId}/reviews`, {
            method: 'POST',
            body: JSON.stringify({ rating: Number(form.get('rating')), content: form.get('content') })
        });
        event.target.reset();
        event.target.elements.rating.value = '5';
        await loadReviews();
        setFeedback(el.reviewMessage, 'success', 'Gửi đánh giá thành công.');
    } catch (error) {
        setFeedback(el.reviewMessage, 'error', error.message);
    }
}

function openReviewModal(reviewId) {
    const review = state.reviews.find(item => Number(item.id) === Number(reviewId));
    if (!review) return;
    el.reviewModalForm.elements.reviewId.value = String(review.id);
    el.reviewModalForm.elements.rating.value = String(review.rating);
    el.reviewModalForm.elements.content.value = review.content || '';
    el.reviewModal.classList.remove('hidden');
    el.reviewModal.setAttribute('aria-hidden', 'false');
    el.reviewModalForm.elements.content.focus();
}

function closeReviewModal() {
    el.reviewModal.classList.add('hidden');
    el.reviewModal.setAttribute('aria-hidden', 'true');
    el.reviewModalForm.reset();
    el.reviewModalForm.elements.rating.value = '5';
}

async function submitReviewEdit(event) {
    event.preventDefault();
    const form = new FormData(event.target);
    const reviewId = Number(form.get('reviewId'));
    try {
        await apiFetch(`/api/movies/reviews/${reviewId}`, {
            method: 'PUT',
            body: JSON.stringify({ rating: Number(form.get('rating')), content: form.get('content') })
        });
        closeReviewModal();
        await loadReviews();
        setFeedback(el.reviewMessage, 'success', 'Cập nhật đánh giá thành công.');
    } catch (error) {
        setFeedback(el.reviewMessage, 'error', error.message);
    }
}

async function deleteReview(reviewId) {
    if (!window.confirm('Bạn có chắc muốn xóa đánh giá này không?')) return;
    try {
        await apiFetch(`/api/movies/reviews/${reviewId}`, { method: 'DELETE' });
        await loadReviews();
        setFeedback(el.reviewMessage, 'success', 'Đã xóa đánh giá của bạn.');
    } catch (error) {
        setFeedback(el.reviewMessage, 'error', error.message);
    }
}

async function toggleReviewLike(reviewId) {
    if (!ensureUser()) {
        setFeedback(el.reviewMessage, 'error', 'Bạn cần đăng nhập trước khi thích đánh giá.');
        return;
    }
    try {
        const response = await apiFetch(`/api/movies/reviews/${reviewId}/like`, { method: 'POST' });
        const target = state.reviews.find(review => Number(review.id) === reviewId);
        if (target) {
            target.likeCount = Number(response.data.likeCount || 0);
            target.likedByCurrentUser = Boolean(response.data.liked);
        }
        renderReviews();
    } catch (error) {
        setFeedback(el.reviewMessage, 'error', error.message);
    }
}

function openTrailerModal() {
    const embedUrl = normalizeTrailerUrl(state.movie?.trailerUrl);
    if (!embedUrl) return;
    el.trailerModalTitle.textContent = state.movie?.title ? `Trailer - ${state.movie.title}` : 'Trailer phim';
    el.trailerFrame.src = embedUrl;
    el.trailerModal.classList.remove('hidden');
    el.trailerModal.setAttribute('aria-hidden', 'false');
}

function closeTrailerModal() {
    el.trailerModal.classList.add('hidden');
    el.trailerModal.setAttribute('aria-hidden', 'true');
    el.trailerFrame.src = '';
}

function normalizeTrailerUrl(url) {
    if (!url) return '';
    try {
        const parsed = new URL(url, window.location.origin);
        if (parsed.hostname.includes('youtube.com')) {
            const videoId = parsed.searchParams.get('v');
            return videoId ? `https://www.youtube.com/embed/${videoId}` : parsed.toString();
        }
        if (parsed.hostname.includes('youtu.be')) {
            const videoId = parsed.pathname.replace('/', '');
            return videoId ? `https://www.youtube.com/embed/${videoId}` : parsed.toString();
        }
        return parsed.toString();
    } catch {
        return '';
    }
}

function updateActiveTab() {
    const sections = ['infoSection', 'bookingSection', 'reviewSection'].map(id => document.getElementById(id)).filter(Boolean);
    const current = sections.reduce((best, section) => {
        const rect = section.getBoundingClientRect();
        const distance = Math.abs(rect.top - 120);
        return distance < best.distance ? { id: section.id, distance } : best;
    }, { id: 'infoSection', distance: Number.POSITIVE_INFINITY });
    el.movieTabs.forEach(tab => {
        const isActive = tab.getAttribute('href') === `#${current.id}`;
        tab.classList.toggle('active', isActive);
    });
}

function ensureUser() {
    if (!state.currentUser) {
        window.location.href = '/login';
        return false;
    }
    return true;
}

function setFeedback(node, type, message) {
    node.className = `feedback-box ${type}`;
    node.textContent = message || '';
}

function hideResult() {
    el.bookingResult.classList.add('hidden');
    el.bookingResult.innerHTML = '';
}

function renderStars(rating) {
    const safeRating = Math.max(0, Math.min(5, Number(rating || 0)));
    return Array.from({ length: 5 }, (_, index) => `<span class="${index < safeRating ? 'star-on' : 'star-off'}">&#9733;</span>`).join('');
}

async function apiFetch(path, options = {}) {
    const response = await fetch(`${API_BASE}${path}`, {
        credentials: 'same-origin',
        headers: {
            'Content-Type': 'application/json',
            ...(options.headers || {})
        },
        ...options
    });
    let payload;
    try {
        payload = await response.json();
    } catch {
        throw new Error('API trả về dữ liệu không hợp lệ.');
    }
    if (!response.ok || payload.success === false) {
        throw new Error(payload.message || 'Yêu cầu thất bại.');
    }
    return payload;
}

function formatBusinessStatus(value) {
    const map = {
        NOW_SHOWING: 'Đang chiếu',
        COMING_SOON: 'Sắp chiếu',
        ENDED: 'Ngừng chiếu',
        OPEN: 'Đang mở bán',
        CLOSED: 'Đã đóng',
        CANCELLED: 'Đã hủy',
        ACTIVE: 'Hoạt động',
        INACTIVE: 'Ngừng hoạt động',
        BOOKED: 'Đã đặt',
        HOLDING: 'Đang giữ chỗ',
        AVAILABLE: 'Còn trống',
        SUCCESS: 'Thành công',
        PAID: 'Đã thanh toán',
        PENDING: 'Đang chờ',
        FAILED: 'Thất bại'
    };
    return map[value] || value || 'Chưa rõ';
}

function formatDateTime(value) {
    return value ? new Date(value).toLocaleString('vi-VN') : 'N/A';
}

function formatPrice(value) {
    return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(Number(value || 0));
}

function groupBy(items, keyFn) {
    return items.reduce((acc, item) => {
        const key = keyFn(item);
        if (!acc[key]) acc[key] = [];
        acc[key].push(item);
        return acc;
    }, {});
}

function escapeHtml(value) {
    return String(value ?? '')
        .replaceAll('&', '&amp;')
        .replaceAll('<', '&lt;')
        .replaceAll('>', '&gt;')
        .replaceAll('"', '&quot;')
        .replaceAll("'", '&#39;');
}
