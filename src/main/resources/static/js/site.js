const API_BASE = '';

const bodyDataset = document.body.dataset;
const currentPublicPage = bodyDataset.publicPage || '';
const state = {
    currentUser: bodyDataset.authenticated === 'true'
        ? {
            fullName: bodyDataset.userName || 'Tài khoản',
            isAdmin: bodyDataset.isAdmin === 'true'
        }
        : null,
    movies: [],
    recommendations: [],
    cinemas: [],
    showtimes: [],
    cinemaShowtimes: [],
    movieFilters: {
        query: '',
        status: 'ALL'
    },
    quickSelection: {
        movieId: null,
        cinemaId: null,
        date: '',
        showtimeId: null
    },
    showtimeBrowser: {
        cinemaId: null
    }
};

const el = {
    movieList: document.getElementById('movieList'),
    movieCount: document.getElementById('movieCount'),
    comingSoonList: document.getElementById('comingSoonList'),
    comingSoonCount: document.getElementById('comingSoonCount'),
    recommendationMessage: document.getElementById('recommendationMessage'),
    recommendedMovieList: document.getElementById('recommendedMovieList'),
    recommendationCount: document.getElementById('recommendationCount'),
    logoutBtn: document.getElementById('logoutBtn'),
    ticketMessage: document.getElementById('ticketMessage'),
    myTickets: document.getElementById('myTickets'),
    ticketCount: document.getElementById('ticketCount'),
    featuredMoviePoster: document.getElementById('featuredMoviePoster'),
    featuredMovieTitle: document.getElementById('featuredMovieTitle'),
    featuredMovieDescription: document.getElementById('featuredMovieDescription'),
    featuredMovieMeta: document.getElementById('featuredMovieMeta'),
    featuredMovieDetailBtn: document.getElementById('featuredMovieDetailBtn'),
    quickMovieSelect: document.getElementById('quickMovieSelect'),
    quickDateSelect: document.getElementById('quickDateSelect'),
    quickShowtimeSelect: document.getElementById('quickShowtimeSelect'),
    quickBookingBtn: document.getElementById('quickBookingBtn'),
    showtimeScheduleMessage: document.getElementById('showtimeScheduleMessage'),
    showtimeCinemaList: document.getElementById('showtimeCinemaList'),
    showtimeScheduleDays: document.getElementById('showtimeScheduleDays'),
    movieSearchInput: document.getElementById('movieSearchInput'),
    movieFilterButtons: Array.from(document.querySelectorAll('[data-movie-filter]')),
    cinemaHomeList: document.getElementById('cinemaHomeList'),
    cinemaCount: document.getElementById('cinemaCount')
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
    bindIfPresent(el.quickMovieSelect, 'change', onQuickMovieChange);
    bindIfPresent(el.quickDateSelect, 'change', onQuickDateChange);
    bindIfPresent(el.quickShowtimeSelect, 'change', onQuickShowtimeChange);
    bindIfPresent(el.quickBookingBtn, 'click', goToQuickBooking);
    bindIfPresent(el.movieSearchInput, 'input', onMovieSearchInput);
    el.movieFilterButtons.forEach(button => button.addEventListener('click', () => onMovieFilterClick(button)));
}

async function bootstrap() {
    await Promise.all([loadMovies(), loadRecommendations(), loadMyTickets(), loadCinemas()]);
    renderFeaturedMovie();
    initializeQuickBooking();
    initializeShowtimeBrowser();
}

async function logout() {
    try {
        await apiFetch('/api/auth/logout', { method: 'POST' });
    } catch {
    }
    window.location.href = '/';
}

async function loadMovies() {
    try {
        const response = await apiFetch('/api/movies');
        state.movies = response.data || [];
        renderMovies();
    } catch (error) {
        if (el.movieList) el.movieList.innerHTML = `<div class="feature-card empty-state">${escapeHtml(error.message)}</div>`;
        if (el.comingSoonList) el.comingSoonList.innerHTML = `<div class="feature-card empty-state">${escapeHtml(error.message)}</div>`;
    }
}

async function loadCinemas() {
    try {
        const response = await apiFetch('/api/cinemas');
        const cinemas = response.data || [];
        state.cinemas = await Promise.all(cinemas.map(enrichCinema));
        renderCinemas();
    } catch (error) {
        if (el.cinemaHomeList) el.cinemaHomeList.innerHTML = `<div class="feature-card empty-state">${escapeHtml(error.message)}</div>`;
    }
}

async function enrichCinema(cinema) {
    try {
        const roomResponse = await apiFetch(`/api/cinemas/${cinema.id}/rooms`);
        return {
            ...cinema,
            rooms: roomResponse.data || []
        };
    } catch {
        return {
            ...cinema,
            rooms: []
        };
    }
}

async function loadRecommendations() {
    if (!el.recommendedMovieList || !el.recommendationMessage) {
        return;
    }
    try {
        const response = await apiFetch('/api/movies/recommended');
        state.recommendations = response.data || [];
        renderRecommendations();
    } catch (error) {
        if (el.recommendationCount) el.recommendationCount.textContent = '';
        el.recommendationMessage.className = 'feedback-box error';
        el.recommendationMessage.textContent = error.message;
        el.recommendedMovieList.innerHTML = '';
    }
}

async function loadMyTickets() {
    if (!el.myTickets || !el.ticketMessage || !state.currentUser) {
        if (el.ticketMessage && el.myTickets) {
            el.ticketMessage.className = 'feedback-box info';
            el.ticketMessage.textContent = 'Đăng nhập để xem lịch sử đặt vé của bạn.';
            el.myTickets.innerHTML = '<div class="feature-card empty-state">Đăng nhập để quản lý vé đã đặt.</div>';
        }
        return;
    }
    try {
        const response = await apiFetch('/api/bookings/my');
        renderMyTickets(response.data || []);
    } catch (error) {
        el.ticketMessage.className = 'feedback-box error';
        el.ticketMessage.textContent = error.message;
        el.myTickets.innerHTML = '';
    }
}

function renderMovies() {
    const filteredMovies = getFilteredMovies();
    const nowShowing = filteredMovies.filter(movie => movie.status === 'NOW_SHOWING' || !movie.status);
    const comingSoon = filteredMovies.filter(movie => movie.status === 'COMING_SOON');

    if (el.movieCount) el.movieCount.textContent = `${nowShowing.length} phim đang chiếu`;
    if (el.comingSoonCount) el.comingSoonCount.textContent = `${comingSoon.length} phim sắp chiếu`;

    if (el.movieList) {
        el.movieList.innerHTML = nowShowing.length
            ? nowShowing.map(movie => renderPublicMovieCard(movie, true)).join('')
            : '<div class="feature-card empty-state">Không tìm thấy phim đang chiếu phù hợp.</div>';
    }

    if (el.comingSoonList) {
        el.comingSoonList.innerHTML = comingSoon.length
            ? comingSoon.map(movie => renderPublicMovieCard(movie, false)).join('')
            : '<div class="feature-card empty-state">Không tìm thấy phim sắp chiếu phù hợp.</div>';
    }
}

function renderPublicMovieCard(movie, allowBooking) {
    const genres = Array.isArray(movie.genreNames) ? movie.genreNames.slice(0, 2) : [];
    const secondaryAction = allowBooking
        ? `<a class="primary-btn link-btn" href="/movies/${movie.id}">Đặt vé</a>`
        : `<a class="ghost-btn link-btn" href="${escapeHtml(movie.trailerUrl || `/movies/${movie.id}`)}">${movie.trailerUrl ? 'Xem trailer' : 'Xem chi tiết'}</a>`;

    return `
        <article class="public-movie-card">
            <a class="movie-link-anchor" href="/movies/${movie.id}">
                <div class="movie-poster ${movie.posterUrl ? '' : 'poster-fallback'}">
                    ${renderPoster(movie)}
                    <div class="movie-poster-title">${escapeHtml(movie.title)}</div>
                </div>
            </a>
            <div class="movie-card-body public-movie-card-body">
                <div class="public-movie-card-head">
                    <h3>${escapeHtml(movie.title)}</h3>
                    <span class="tag status-${normalizeText(movie.status || 'unknown')}">${escapeHtml(formatBusinessStatus(movie.status || 'UNKNOWN'))}</span>
                </div>
                <p>${genres.join(' • ') || 'Đang cập nhật thể loại'}</p>
                <div class="tag-row">
                    <span class="tag">${Number(movie.durationMinutes || 0)} phút</span>
                    <span class="tag">${escapeHtml(movie.ageRating || 'P')}</span>
                    ${genres.map(genre => `<span class="tag">${escapeHtml(genre)}</span>`).join('')}
                </div>
                <div class="movie-card-actions public-card-actions">
                    <a class="ghost-btn link-btn" href="/movies/${movie.id}">Xem chi tiết</a>
                    ${secondaryAction}
                </div>
            </div>
        </article>
    `;
}

function renderFeaturedMovie() {
    const featuredMovie = state.movies.find(movie => movie.status === 'NOW_SHOWING') || state.movies[0];
    if (!featuredMovie) {
        return;
    }

    if (el.featuredMoviePoster) {
        el.featuredMoviePoster.className = `public-featured-poster ${featuredMovie.posterUrl ? '' : 'poster-fallback'}`;
        el.featuredMoviePoster.innerHTML = `${renderPoster(featuredMovie)}<div class="movie-poster-title">${escapeHtml(featuredMovie.title)}</div>`;
    }
    if (el.featuredMovieTitle) el.featuredMovieTitle.textContent = featuredMovie.title;
    if (el.featuredMovieDescription) el.featuredMovieDescription.textContent = featuredMovie.description || 'Phim nổi bật được đề cử ở khu vực hero để người dùng mở nhanh chi tiết và đặt vé.';
    if (el.featuredMovieMeta) {
        const genres = Array.isArray(featuredMovie.genreNames) ? featuredMovie.genreNames : [];
        el.featuredMovieMeta.innerHTML = `
            <span class="tag">${genres.join(' • ') || 'Đang cập nhật thể loại'}</span>
            <span class="tag">${Number(featuredMovie.durationMinutes || 0)} phút</span>
            <span class="tag">${escapeHtml(featuredMovie.ageRating || 'P')}</span>
            <span class="tag">${escapeHtml(formatBusinessStatus(featuredMovie.status || 'UNKNOWN'))}</span>
        `;
    }
    if (el.featuredMovieDetailBtn) {
        el.featuredMovieDetailBtn.href = `/movies/${featuredMovie.id}`;
    }
}

function renderRecommendations() {
    if (!el.recommendedMovieList || !el.recommendationMessage) {
        return;
    }
    el.recommendationCount.textContent = state.recommendations.length ? `${state.recommendations.length} đề xuất` : '';
    if (!state.recommendations.length) {
        el.recommendationMessage.className = 'feedback-box info';
        el.recommendationMessage.textContent = state.currentUser
            ? 'Chưa có dữ liệu cá nhân hóa. Hãy đặt vé hoặc đánh giá thêm phim.'
            : 'Đăng nhập để nhận gợi ý dựa trên lịch sử vé và đánh giá của bạn.';
        el.recommendedMovieList.innerHTML = '<div class="feature-card empty-state">Chưa có gợi ý nổi bật.</div>';
        return;
    }

    el.recommendationMessage.className = 'feedback-box success';
    el.recommendationMessage.textContent = state.currentUser
        ? 'Danh sách này được ưu tiên theo vé đã mua và phim bạn đánh giá cao.'
        : 'Hiển thị các phim đang được ưu tiên trên hệ thống.';
    el.recommendedMovieList.innerHTML = state.recommendations.map(movie => `
        <article class="recommendation-card">
            <a class="movie-link-anchor" href="/movies/${movie.id}">
                <div class="recommendation-card-head">
                    <strong>${escapeHtml(movie.title)}</strong>
                    <span class="tag">${escapeHtml(formatBusinessStatus(movie.status || 'UNKNOWN'))}</span>
                </div>
                <p>${escapeHtml(movie.recommendationReason || 'Được chọn cho bạn.')}</p>
                <div class="tag-row">
                    <span class="tag">${Number(movie.durationMinutes || 0)} phút</span>
                    ${(movie.genreNames || []).slice(0, 2).map(genre => `<span class="tag">${escapeHtml(genre)}</span>`).join('')}
                </div>
            </a>
        </article>
    `).join('');
}

function getFilteredMovies() {
    const query = normalizeText(state.movieFilters.query);
    const highlightIds = new Set(state.movies.slice(0, 4).map(movie => Number(movie.id)));

    return state.movies.filter(movie => {
        const matchesStatus = state.movieFilters.status === 'ALL'
            || (state.movieFilters.status === 'NOW_SHOWING' && (movie.status === 'NOW_SHOWING' || !movie.status))
            || (state.movieFilters.status === 'COMING_SOON' && movie.status === 'COMING_SOON')
            || (state.movieFilters.status === 'HIGHLIGHT' && highlightIds.has(Number(movie.id)));

        if (!matchesStatus) {
            return false;
        }

        if (!query) {
            return true;
        }

        const searchableText = normalizeText([
            movie.title,
            movie.ageRating,
            movie.status,
            ...(Array.isArray(movie.genreNames) ? movie.genreNames : [])
        ].filter(Boolean).join(' '));

        return searchableText.includes(query);
    });
}

function onMovieSearchInput(event) {
    state.movieFilters.query = event.target.value || '';
    renderMovies();
}

function onMovieFilterClick(button) {
    state.movieFilters.status = button.dataset.movieFilter || 'ALL';
    el.movieFilterButtons.forEach(item => item.classList.toggle('active', item === button));
    renderMovies();
}

function renderCinemas() {
    if (!el.cinemaHomeList) {
        return;
    }
    if (el.cinemaCount) el.cinemaCount.textContent = `${state.cinemas.length} rạp duy nhất`;
    if (!state.cinemas.length) {
        el.cinemaHomeList.innerHTML = '<div class="feature-card empty-state">Chưa có rạp nào đang hoạt động.</div>';
        return;
    }

    el.cinemaHomeList.innerHTML = state.cinemas.map(cinema => `
        <article class="public-cinema-card">
            <p class="section-kicker">${escapeHtml(cinema.city || 'Khu vực')}</p>
            <h3>${escapeHtml(cinema.name)}</h3>
            <p>${escapeHtml(cinema.address || 'Đang cập nhật địa chỉ')}</p>
            <div class="tag-row">
                <span class="tag">${cinema.rooms.length} phòng</span>
                <span class="tag">1 địa điểm vận hành</span>
            </div>
            <a class="ghost-btn link-btn" href="/showtimes">Xem lịch chiếu</a>
        </article>
    `).join('');
}

function renderMyTickets(bookings) {
    if (!el.myTickets || !el.ticketMessage) {
        return;
    }
    if (!state.currentUser) {
        if (el.ticketCount) el.ticketCount.textContent = '';
        el.ticketMessage.className = 'feedback-box info';
        el.ticketMessage.textContent = 'Đăng nhập để xem lịch sử đặt vé của bạn.';
        el.myTickets.innerHTML = '<div class="feature-card empty-state">Đăng nhập để quản lý vé đã đặt.</div>';
        return;
    }

    if (el.ticketCount) el.ticketCount.textContent = `${bookings.length} vé`;
    if (!bookings.length) {
        el.ticketMessage.className = 'feedback-box info';
        el.ticketMessage.textContent = 'Bạn chưa có đơn đặt vé nào.';
        el.myTickets.innerHTML = '<div class="feature-card empty-state">Chưa có vé nào được đặt.</div>';
        return;
    }

    el.ticketMessage.className = 'feedback-box success';
    el.ticketMessage.textContent = 'Lịch sử đặt vé đã được cập nhật.';
    el.myTickets.innerHTML = bookings.map(booking => `
        <article class="ticket-card">
            <div class="ticket-head">
                <div>
                    <p class="section-kicker">${escapeHtml(booking.bookingCode)}</p>
                    <h4>${escapeHtml(booking.movieTitle)}</h4>
                </div>
                <div class="ticket-actions">
                    <span class="tag">${escapeHtml(formatBusinessStatus(booking.status))}</span>
                    <a class="secondary-btn link-btn" href="/tickets/${encodeURIComponent(booking.bookingCode)}">Xem chi tiết vé</a>
                </div>
            </div>
            <div class="ticket-meta">
                <span>Suất: ${formatDateTime(booking.showtimeStart)}</span>
                <span>Phòng: ${escapeHtml(booking.roomName)}</span>
                <span>Ghế: ${escapeHtml((booking.seatLabels || []).join(', '))}</span>
                <span>Giá: ${formatPrice(booking.finalAmount)}</span>
            </div>
        </article>
    `).join('');
}

function initializeQuickBooking() {
    if (!el.quickMovieSelect) {
        return;
    }
    const nowShowing = state.movies.filter(movie => movie.status === 'NOW_SHOWING' || !movie.status);
    if (!nowShowing.length) {
        el.quickMovieSelect.innerHTML = '<option value="">Chưa có phim</option>';
        return;
    }

    el.quickMovieSelect.innerHTML = nowShowing.map(movie => `<option value="${movie.id}">${escapeHtml(movie.title)}</option>`).join('');
    state.quickSelection.movieId = Number(el.quickMovieSelect.value);
    loadQuickBookingShowtimes();
}

function initializeShowtimeBrowser() {
    if (currentPublicPage !== 'showtimes') {
        return;
    }

    if (!state.cinemas.length) {
        if (el.showtimeScheduleMessage) {
            el.showtimeScheduleMessage.className = 'feedback-box error';
            el.showtimeScheduleMessage.textContent = 'Chưa có rạp nào để hiển thị lịch chiếu.';
        }
        return;
    }

    state.showtimeBrowser.cinemaId = Number(state.cinemas[0].id);
    renderShowtimeCinemaPicker();
    loadCinemaShowtimes();
}

async function onQuickMovieChange() {
    state.quickSelection.movieId = Number(el.quickMovieSelect.value || 0);
    state.quickSelection.date = '';
    state.quickSelection.showtimeId = null;
    await loadQuickBookingShowtimes();
}

function onQuickDateChange() {
    state.quickSelection.date = el.quickDateSelect.value || '';
    renderQuickShowtimes();
}

function onQuickShowtimeChange() {
    state.quickSelection.showtimeId = Number(el.quickShowtimeSelect.value || 0);
}

async function loadQuickBookingShowtimes() {
    if (!state.quickSelection.movieId) {
        return;
    }
    try {
        const cinemaId = state.cinemas.length ? Number(state.cinemas[0].id) : null;
        state.quickSelection.cinemaId = cinemaId;
        const response = await apiFetch(`/api/showtimes/movie/${state.quickSelection.movieId}${cinemaId ? `?cinemaId=${cinemaId}` : ''}`);
        state.showtimes = response.data || [];
        renderQuickDates();
        renderQuickShowtimes();
    } catch (error) {
        state.showtimes = [];
        if (el.quickDateSelect) el.quickDateSelect.innerHTML = `<option value="">${escapeHtml(error.message)}</option>`;
        if (el.quickShowtimeSelect) el.quickShowtimeSelect.innerHTML = '<option value="">Không có suất</option>';
    }
}

function renderQuickDates() {
    if (!el.quickDateSelect) {
        return;
    }
    const dates = [...new Set(state.showtimes.map(showtime => toDateKey(showtime.startTime)).filter(Boolean))];
    el.quickDateSelect.innerHTML = dates.length
        ? dates.map(date => `<option value="${date}">${formatDateLabel(date)}</option>`).join('')
        : '<option value="">Chưa có ngày chiếu</option>';
    state.quickSelection.date = dates[0] || '';
}

async function loadCinemaShowtimes() {
    if (!state.showtimeBrowser.cinemaId) {
        return;
    }

    if (el.showtimeScheduleMessage) {
        el.showtimeScheduleMessage.className = 'feedback-box info';
        el.showtimeScheduleMessage.textContent = 'Đang cập nhật lịch chiếu theo rạp đã chọn.';
    }

    try {
        const response = await apiFetch(`/api/showtimes/cinema/${state.showtimeBrowser.cinemaId}`);
        state.cinemaShowtimes = response.data || [];
        renderCinemaShowtimes();
    } catch (error) {
        state.cinemaShowtimes = [];
        if (el.showtimeScheduleMessage) {
            el.showtimeScheduleMessage.className = 'feedback-box error';
            el.showtimeScheduleMessage.textContent = error.message;
        }
        if (el.showtimeScheduleDays) {
            el.showtimeScheduleDays.innerHTML = '';
        }
    }
}

function renderShowtimeCinemaPicker() {
    if (!el.showtimeCinemaList) {
        return;
    }

    el.showtimeCinemaList.innerHTML = state.cinemas.map(cinema => `
        <button type="button" class="cinema-card ${Number(cinema.id) === Number(state.showtimeBrowser.cinemaId) ? 'active' : ''}" data-showtime-cinema-id="${cinema.id}">
            <span class="cinema-card-city">${escapeHtml(cinema.city || 'Khu vuc')}</span>
            <strong>${escapeHtml(cinema.name)}</strong>
            <p>${escapeHtml(cinema.address || 'Dang cap nhat dia chi')}</p>
        </button>
    `).join('');

    document.querySelectorAll('[data-showtime-cinema-id]').forEach(button => {
        button.addEventListener('click', async () => {
            const cinemaId = Number(button.dataset.showtimeCinemaId || 0);
            if (!cinemaId || cinemaId === Number(state.showtimeBrowser.cinemaId)) {
                return;
            }
            state.showtimeBrowser.cinemaId = cinemaId;
            renderShowtimeCinemaPicker();
            await loadCinemaShowtimes();
        });
    });
}

function renderQuickShowtimes() {
    if (!el.quickShowtimeSelect) {
        return;
    }
    const filtered = state.showtimes.filter(showtime => toDateKey(showtime.startTime) === state.quickSelection.date);
    el.quickShowtimeSelect.innerHTML = filtered.length
        ? filtered.map(showtime => `<option value="${showtime.id}">${formatTimeLabel(showtime.startTime)} - ${formatPrice(showtime.basePrice || showtime.price)}</option>`).join('')
        : '<option value="">Chưa có suất chiếu</option>';
    state.quickSelection.showtimeId = filtered.length ? Number(filtered[0].id) : null;
}

function renderCinemaShowtimes() {
    if (!el.showtimeScheduleDays || !el.showtimeScheduleMessage) {
        return;
    }

    if (!state.cinemaShowtimes.length) {
        el.showtimeScheduleMessage.className = 'feedback-box info';
        el.showtimeScheduleMessage.textContent = 'Rạp này hiện chưa có suất chiếu nào để đặt vé.';
        el.showtimeScheduleDays.innerHTML = '';
        return;
    }

    const groupedByDay = state.cinemaShowtimes.reduce((accumulator, showtime) => {
        const dateKey = toDateKey(showtime.startTime);
        if (!dateKey) {
            return accumulator;
        }
        if (!accumulator[dateKey]) {
            accumulator[dateKey] = [];
        }
        accumulator[dateKey].push(showtime);
        return accumulator;
    }, {});

    el.showtimeScheduleMessage.className = 'feedback-box success';
    el.showtimeScheduleMessage.textContent = `Đang hiển thị ${state.cinemaShowtimes.length} suất chiếu tại rạp đã chọn.`;
    el.showtimeScheduleDays.innerHTML = Object.entries(groupedByDay)
        .map(([dateKey, showtimes]) => renderShowtimeDayGroup(dateKey, showtimes))
        .join('');
}

function renderShowtimeDayGroup(dateKey, showtimes) {
    const groupedByMovie = showtimes.reduce((accumulator, showtime) => {
        const movieId = Number(showtime.movieId);
        if (!accumulator[movieId]) {
            accumulator[movieId] = [];
        }
        accumulator[movieId].push(showtime);
        return accumulator;
    }, {});

    const movieCards = Object.entries(groupedByMovie)
        .map(([movieId, movieShowtimes]) => renderShowtimeMovieCard(Number(movieId), movieShowtimes))
        .join('');

    return `
        <section class="public-showtime-day-group">
            <div class="public-section-head compact-head public-showtime-day-head">
                <div>
                    <p class="section-kicker">Ngày chiếu</p>
                    <h3>${escapeHtml(formatFullDateLabel(dateKey))}</h3>
                </div>
                <span class="muted">${showtimes.length} suất</span>
            </div>
            <div class="public-showtime-movie-grid">
                ${movieCards}
            </div>
        </section>
    `;
}

function renderShowtimeMovieCard(movieId, showtimes) {
    const movie = state.movies.find(item => Number(item.id) === movieId) || {};
    const genres = Array.isArray(movie.genreNames) ? movie.genreNames.slice(0, 2) : [];
    const firstShowtime = showtimes[0] || {};

    return `
        <article class="public-showtime-movie-card">
            <a class="movie-link-anchor" href="/movies/${movieId}">
                <div class="public-showtime-movie-poster ${movie.posterUrl ? '' : 'poster-fallback'}">
                    ${renderPoster({ ...movie, title: movie.title || firstShowtime.movieTitle || 'Phim đang cập nhật' })}
                    <div class="movie-poster-title">${escapeHtml(movie.title || firstShowtime.movieTitle || 'Phim đang cập nhật')}</div>
                </div>
            </a>
            <div class="public-showtime-movie-body">
                <div class="public-showtime-movie-head">
                    <div>
                        <h4>${escapeHtml(movie.title || firstShowtime.movieTitle || 'Phim đang cập nhật')}</h4>
                        <p>${escapeHtml(genres.join(' • ') || movie.language || firstShowtime.screenType || 'Đang cập nhật thông tin')}</p>
                    </div>
                    <span class="tag">${escapeHtml(formatBusinessStatus(movie.status || firstShowtime.status || 'OPEN'))}</span>
                </div>
                <div class="tag-row">
                    ${movie.durationMinutes ? `<span class="tag">${Number(movie.durationMinutes)} phút</span>` : ''}
                    ${movie.ageRating ? `<span class="tag">${escapeHtml(movie.ageRating)}</span>` : ''}
                    ${genres.map(genre => `<span class="tag">${escapeHtml(genre)}</span>`).join('')}
                </div>
                <div class="public-showtime-chip-row">
                    ${showtimes.map(showtime => renderShowtimeChip(showtime)).join('')}
                </div>
            </div>
        </article>
    `;
}

function renderShowtimeChip(showtime) {
    const seatCount = Number(showtime.availableSeatCount || 0);
    return `
        <a class="public-showtime-chip" href="/booking?showtimeId=${showtime.id}">
            <strong>${escapeHtml(formatTimeLabel(showtime.startTime))}</strong>
            <span>${escapeHtml(showtime.roomName || 'Phòng chiếu')}</span>
            <span>${escapeHtml(formatPrice(showtime.basePrice || 0))}</span>
            <small>${seatCount} ghế trống</small>
        </a>
    `;
}

function goToQuickBooking() {
    if (!state.quickSelection.movieId) {
        return;
    }
    if (state.quickSelection.showtimeId) {
        window.location.href = `/booking?showtimeId=${state.quickSelection.showtimeId}`;
        return;
    }
    window.location.href = `/movies/${state.quickSelection.movieId}`;
}

function renderPoster(movie) {
    if (!movie.posterUrl) {
        return '';
    }
    return `<img class="movie-poster-image" src="${escapeHtml(movie.posterUrl)}" alt="${escapeHtml(movie.title)}" onerror="this.style.display='none'; this.parentElement.classList.add('poster-fallback')">`;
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
        BLOCKED: 'Đã khóa',
        BOOKED: 'Đã đặt',
        HOLDING: 'Đang giữ chỗ',
        AVAILABLE: 'Còn trống',
        SUCCESS: 'Thành công',
        PAID: 'Đã thanh toán',
        PENDING: 'Đang chờ',
        FAILED: 'Thất bại',
        REFUNDED: 'Đã hoàn tiền'
    };
    return map[value] || value || 'Chưa rõ';
}

function formatDateTime(value) {
    return value ? new Date(value).toLocaleString('vi-VN') : 'N/A';
}

function formatPrice(value) {
    return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(Number(value || 0));
}

function formatDateLabel(value) {
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? value : new Intl.DateTimeFormat('vi-VN', { weekday: 'short', day: '2-digit', month: '2-digit' }).format(date);
}

function formatFullDateLabel(value) {
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? value : new Intl.DateTimeFormat('vi-VN', {
        weekday: 'long',
        day: '2-digit',
        month: '2-digit',
        year: 'numeric'
    }).format(date);
}

function formatTimeLabel(value) {
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? value : new Intl.DateTimeFormat('vi-VN', { hour: '2-digit', minute: '2-digit' }).format(date);
}

function toDateKey(value) {
    if (!value) {
        return '';
    }
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) {
        return '';
    }
    return date.toISOString().slice(0, 10);
}

function normalizeText(value) {
    return String(value || '')
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase()
        .trim();
}

function escapeHtml(value) {
    return String(value ?? '')
        .replaceAll('&', '&amp;')
        .replaceAll('<', '&lt;')
        .replaceAll('>', '&gt;')
        .replaceAll('"', '&quot;')
        .replaceAll("'", '&#39;');
}
