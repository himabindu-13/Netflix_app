const BASE_URL = "https://api.themoviedb.org/3";
const IMAGE_BASE_URL = "https://image.tmdb.org/t/p/w500";
const FALLBACK_POSTER =
  "https://via.placeholder.com/500x750/1a1a1a/aaaaaa?text=No+Image";

const ENDPOINTS = {
  trending: `${BASE_URL}/trending/all/week?api_key=${API_KEY}`,
  topRated: `${BASE_URL}/movie/top_rated?api_key=${API_KEY}`,
  action: `${BASE_URL}/discover/movie?api_key=${API_KEY}&with_genres=28`,
  comedy: `${BASE_URL}/discover/movie?api_key=${API_KEY}&with_genres=35`,
  search: (query) =>
    `${BASE_URL}/search/multi?api_key=${API_KEY}&query=${encodeURIComponent(query)}`,
  details: (type, id) => `${BASE_URL}/${type}/${id}?api_key=${API_KEY}`,
  videos: (type, id) => `${BASE_URL}/${type}/${id}/videos?api_key=${API_KEY}`,
};

const state = {
  featured: null,
  selected: null,
  myList: JSON.parse(localStorage.getItem("myList") || "[]"),
};

const rows = {
  trending: document.getElementById("trendingRow"),
  topRated: document.getElementById("topRatedRow"),
  action: document.getElementById("actionRow"),
  comedy: document.getElementById("comedyRow"),
  search: document.getElementById("searchRow"),
  myList: document.getElementById("myListRow"),
};

const ui = {
  navbar: document.getElementById("navbar"),
  hero: document.getElementById("hero"),
  heroTitle: document.getElementById("heroTitle"),
  heroOverview: document.getElementById("heroOverview"),
  heroInfoBtn: document.getElementById("heroInfoBtn"),
  heroTrailerBtn: document.getElementById("heroTrailerBtn"),
  searchInput: document.getElementById("searchInput"),
  searchBtn: document.getElementById("searchBtn"),
  searchSection: document.getElementById("search-section"),
  movieModal: document.getElementById("movieModal"),
  closeModalBtn: document.getElementById("closeModalBtn"),
  modalTitle: document.getElementById("modalTitle"),
  modalOverview: document.getElementById("modalOverview"),
  modalRating: document.getElementById("modalRating"),
  modalDate: document.getElementById("modalDate"),
  modalType: document.getElementById("modalType"),
  toggleMyListBtn: document.getElementById("toggleMyListBtn"),
  modalTrailerBtn: document.getElementById("modalTrailerBtn"),
  trailerModal: document.getElementById("trailerModal"),
  closeTrailerBtn: document.getElementById("closeTrailerBtn"),
  trailerFrame: document.getElementById("trailerFrame"),
};

function showSkeletons(rowEl, count = 8) {
  rowEl.innerHTML = "";
  for (let i = 0; i < count; i += 1) {
    const box = document.createElement("div");
    box.className = "skeleton";
    rowEl.appendChild(box);
  }
}

async function fetchData(url) {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`API request failed: ${response.status}`);
  }
  return response.json();
}

function getMediaType(item) {
  if (item.media_type) return item.media_type;
  return item.first_air_date ? "tv" : "movie";
}

function getDisplayTitle(item) {
  return item.title || item.name || "Untitled";
}

function getReleaseDate(item) {
  return item.release_date || item.first_air_date || "Unknown";
}

function normalizeItem(item) {
  return {
    id: item.id,
    media_type: getMediaType(item),
    title: getDisplayTitle(item),
    overview: item.overview || "No description available.",
    vote_average: item.vote_average || 0,
    release_date: getReleaseDate(item),
    poster_path: item.poster_path || "",
    backdrop_path: item.backdrop_path || "",
  };
}

function isInMyList(id, mediaType) {
  return state.myList.some((entry) => entry.id === id && entry.media_type === mediaType);
}

function persistMyList() {
  localStorage.setItem("myList", JSON.stringify(state.myList));
}

function renderRow(rowEl, items) {
  rowEl.innerHTML = "";

  if (!items || items.length === 0) {
    const empty = document.createElement("p");
    empty.textContent = "No titles found.";
    empty.className = "movie-sub";
    rowEl.appendChild(empty);
    return;
  }

  items.forEach((rawItem) => {
    const item = normalizeItem(rawItem);

    const card = document.createElement("article");
    card.className = "movie-card";
    card.dataset.id = String(item.id);
    card.dataset.mediaType = item.media_type;

    const poster = document.createElement("img");
    poster.loading = "lazy";
    poster.alt = item.title;
    poster.src = item.poster_path ? `${IMAGE_BASE_URL}${item.poster_path}` : FALLBACK_POSTER;

    const info = document.createElement("div");
    info.className = "movie-info";

    const title = document.createElement("h3");
    title.className = "movie-title";
    title.textContent = item.title;

    const meta = document.createElement("p");
    meta.className = "movie-sub";
    meta.textContent = `${item.media_type.toUpperCase()} | ${item.release_date}`;

    const plusButton = document.createElement("button");
    plusButton.className = "plus-btn";
    plusButton.type = "button";
    plusButton.textContent = isInMyList(item.id, item.media_type) ? "✓" : "+";
    plusButton.classList.toggle("in-list", isInMyList(item.id, item.media_type));
    plusButton.title = isInMyList(item.id, item.media_type)
      ? "Remove from My List"
      : "Add to My List";
    plusButton.addEventListener("click", (event) => {
      event.stopPropagation();
      toggleMyList(item);
      plusButton.textContent = isInMyList(item.id, item.media_type) ? "✓" : "+";
      plusButton.classList.toggle("in-list", isInMyList(item.id, item.media_type));
      plusButton.title = isInMyList(item.id, item.media_type)
        ? "Remove from My List"
        : "Add to My List";
    });

    card.addEventListener("click", () => openMovieModal(item));

    info.append(title, meta);
    card.append(poster, plusButton, info);
    rowEl.appendChild(card);
  });
}

function setHeroMovie(item) {
  if (!item) return;
  const movie = normalizeItem(item);
  state.featured = movie;

  const imagePath = movie.backdrop_path || movie.poster_path;
  if (imagePath) {
    ui.hero.style.backgroundImage = `url(${IMAGE_BASE_URL}${imagePath})`;
  } else {
    ui.hero.style.background = "#111";
  }

  ui.heroTitle.textContent = movie.title;
  ui.heroOverview.textContent = movie.overview;
}

function openMovieModal(item) {
  const movie = normalizeItem(item);
  state.selected = movie;

  ui.modalTitle.textContent = movie.title;
  ui.modalOverview.textContent = movie.overview;
  ui.modalRating.textContent = movie.vote_average
    ? movie.vote_average.toFixed(1)
    : "N/A";
  ui.modalDate.textContent = movie.release_date;
  ui.modalType.textContent = movie.media_type.toUpperCase();
  ui.toggleMyListBtn.textContent = isInMyList(movie.id, movie.media_type)
    ? "Remove from My List"
    : "Add to My List";

  ui.movieModal.classList.remove("hidden");
  ui.movieModal.setAttribute("aria-hidden", "false");
}

function closeMovieModal() {
  ui.movieModal.classList.add("hidden");
  ui.movieModal.setAttribute("aria-hidden", "true");
}

function openTrailerModal(youtubeKey) {
  ui.trailerFrame.src = `https://www.youtube.com/embed/${youtubeKey}?autoplay=1`;
  ui.trailerModal.classList.remove("hidden");
  ui.trailerModal.setAttribute("aria-hidden", "false");
}

function closeTrailerModal() {
  ui.trailerModal.classList.add("hidden");
  ui.trailerModal.setAttribute("aria-hidden", "true");
  ui.trailerFrame.src = "";
}

async function playTrailer(item) {
  const movie = normalizeItem(item);
  try {
    const data = await fetchData(ENDPOINTS.videos(movie.media_type, movie.id));
    const trailer = data.results?.find(
      (video) => video.site === "YouTube" && video.type === "Trailer"
    );

    if (!trailer) {
      alert("Trailer not found for this title.");
      return;
    }

    openTrailerModal(trailer.key);
  } catch (error) {
    console.error("Failed to load trailer:", error);
    alert("Unable to load trailer right now.");
  }
}

function toggleMyList(item) {
  const movie = normalizeItem(item);
  const exists = isInMyList(movie.id, movie.media_type);

  if (exists) {
    state.myList = state.myList.filter(
      (entry) => !(entry.id === movie.id && entry.media_type === movie.media_type)
    );
  } else {
    state.myList.push(movie);
  }

  persistMyList();
  renderRow(rows.myList, state.myList);

  if (state.selected && state.selected.id === movie.id) {
    ui.toggleMyListBtn.textContent = isInMyList(movie.id, movie.media_type)
      ? "Remove from My List"
      : "Add to My List";
  }
}

async function performSearch() {
  const query = ui.searchInput.value.trim();
  if (!query) {
    ui.searchSection.classList.add("hidden");
    rows.search.innerHTML = "";
    return;
  }

  showSkeletons(rows.search, 8);
  ui.searchSection.classList.remove("hidden");

  try {
    const data = await fetchData(ENDPOINTS.search(query));
    // Keep only movie/tv results for cleaner UI.
    const filtered = (data.results || []).filter(
      (item) => getMediaType(item) === "movie" || getMediaType(item) === "tv"
    );
    renderRow(rows.search, filtered);
  } catch (error) {
    console.error("Search failed:", error);
    rows.search.innerHTML = '<p class="movie-sub">Search failed. Try again.</p>';
  }
}

function bindEvents() {
  window.addEventListener("scroll", () => {
    ui.navbar.classList.toggle("scrolled", window.scrollY > 24);
  });

  ui.heroInfoBtn.addEventListener("click", () => {
    if (state.featured) openMovieModal(state.featured);
  });

  ui.heroTrailerBtn.addEventListener("click", () => {
    if (state.featured) playTrailer(state.featured);
  });

  ui.closeModalBtn.addEventListener("click", closeMovieModal);
  ui.closeTrailerBtn.addEventListener("click", closeTrailerModal);

  document.addEventListener("click", (event) => {
    if (event.target.dataset.closeModal) closeMovieModal();
    if (event.target.dataset.closeTrailer) closeTrailerModal();
  });

  ui.toggleMyListBtn.addEventListener("click", () => {
    if (state.selected) toggleMyList(state.selected);
  });

  ui.modalTrailerBtn.addEventListener("click", () => {
    if (state.selected) playTrailer(state.selected);
  });

  ui.searchBtn.addEventListener("click", performSearch);
  ui.searchInput.addEventListener("keydown", (event) => {
    if (event.key === "Enter") performSearch();
  });
}

async function initializeRows() {
  showSkeletons(rows.trending);
  showSkeletons(rows.topRated);
  showSkeletons(rows.action);
  showSkeletons(rows.comedy);

  renderRow(rows.myList, state.myList);

  try {
    const [trendingData, topRatedData, actionData, comedyData] = await Promise.all([
      fetchData(ENDPOINTS.trending),
      fetchData(ENDPOINTS.topRated),
      fetchData(ENDPOINTS.action),
      fetchData(ENDPOINTS.comedy),
    ]);

    const trendingResults = trendingData.results || [];
    renderRow(rows.trending, trendingResults);
    renderRow(rows.topRated, topRatedData.results || []);
    renderRow(rows.action, actionData.results || []);
    renderRow(rows.comedy, comedyData.results || []);

    if (trendingResults.length > 0) {
      setHeroMovie(trendingResults[0]);
    } else {
      ui.heroTitle.textContent = "No trending title available";
      ui.heroOverview.textContent = "Try again in a moment.";
    }
  } catch (error) {
    console.error("Failed to initialize data:", error);
    [rows.trending, rows.topRated, rows.action, rows.comedy].forEach((row) => {
      row.innerHTML = '<p class="movie-sub">Failed to load this section.</p>';
    });
    ui.heroTitle.textContent = "Unable to load featured title";
    ui.heroOverview.textContent = "Please verify your API key and internet connection.";
  }
}

function startApp() {
  bindEvents();
  initializeRows();
}

startApp();
