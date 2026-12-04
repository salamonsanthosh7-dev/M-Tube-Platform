
import { useState, useEffect } from "react";
import api from "./services/api";

function App() {
  const [isLogin, setIsLogin] = useState(true);
  const [username, setUsername] = useState(
    localStorage.getItem("username") || ""
  );

  const [movies, setMovies] = useState([]);
  const [showTheatres, setShowTheatres] = useState(false);
  const [theatres, setTheatres] = useState([]);
  const [theatreCity, setTheatreCity] = useState("");
  const [theatreLoading, setTheatreLoading] = useState(false);
  const [selectedTheatre, setSelectedTheatre] = useState(null);

  // Indian theatrical releases flow
  const [showIndianMovies, setShowIndianMovies] = useState(false);
  const [indianMovies, setIndianMovies] = useState([]);
  const [indianMovieSearch, setIndianMovieSearch] = useState("");
  const [indianMoviesLoading, setIndianMoviesLoading] = useState(false);
  const [selectedIndianMovie, setSelectedIndianMovie] = useState(null);
  const [indianTheatres, setIndianTheatres] = useState([]);
  const [indianTheatreCity, setIndianTheatreCity] = useState("Chennai");
  const [indianLocation, setIndianLocation] = useState(null);
  const [indianTheatresLoading, setIndianTheatresLoading] = useState(false);
  const [selectedIndianTheatre, setSelectedIndianTheatre] = useState(null);
  const [indianShowtimes, setIndianShowtimes] = useState([]);
  const [indianShowtimesLoading, setIndianShowtimesLoading] = useState(false);
  const [indianScheduleMessage, setIndianScheduleMessage] = useState("");
  const [favorites, setFavorites] = useState([]);
  const [watchlist, setWatchlist] = useState([]);

  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState("");
  const [movieReviews, setMovieReviews] = useState([]);

  const [editingReview, setEditingReview] = useState(false);
  const [editReviewRating, setEditReviewRating] = useState(5);
  const [editReviewComment, setEditReviewComment] = useState("");

  const [showFavorites, setShowFavorites] = useState(false);
  const [showWatchlist, setShowWatchlist] = useState(false);

  const [selectedMovie, setSelectedMovie] = useState(null);
  const [search, setSearch] = useState("");
  const [message, setMessage] = useState("");
  const [loadingFavorites, setLoadingFavorites] = useState(false);

  const [form, setForm] = useState({
    username: "",
    email: "",
    passwordHash: "",
  });

  // JWT authorization headers
  const getAuthConfig = () => ({
    headers: {
      Authorization: `Bearer ${localStorage.getItem("token")}`,
    },
  });

  // Get the user's location and find nearby theatres.
  const fetchNearbyTheatres = async () => {
    if (!navigator.geolocation) {
      setMessage("Location is not supported by this browser. Enter a city instead.");
      return;
    }

    setTheatreLoading(true);
    setMessage("");

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        try {
          const { latitude, longitude } = position.coords;
          const response = await api.get("/theatres/nearby", {
            params: { lat: latitude, lng: longitude, radius: 10000 },
          });

          const foundTheatres = response.data?.places || [];
          setTheatres(foundTheatres);
          setSelectedTheatre(null);
          setMessage(
            foundTheatres.length
              ? ""
              : "No cinemas found nearby. Try searching by city."
          );
        } catch (error) {
          console.error("Theatre loading error:", error);
          setMessage(
            error.response?.data?.message ||
              "Could not load cinemas. Check that the backend and Google Places API are running."
          );
        } finally {
          setTheatreLoading(false);
        }
      },
      (error) => {
        console.error("Browser location error:", error);
        const reason =
          error.code === 1
            ? "Location permission was denied. Allow location for localhost in your browser settings, or enter a city."
            : error.code === 2
              ? "Your device could not determine your location. Turn on device location services or enter a city."
              : error.code === 3
                ? "Location request timed out. Try again or enter a city."
                : "Could not get your location. Enter a city instead.";
        setMessage(reason);
        setTheatreLoading(false);
      },
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 60000 }
    );
  };

  // Search theatres by city in India
  const searchTheatresByCity = async (e) => {
    e.preventDefault();

    if (!theatreCity.trim()) {
      setMessage("Enter an Indian city name");
      return;
    }

    try {
      setTheatreLoading(true);
      const response = await api.get("/theatres/search", {
        params: { city: theatreCity.trim() },
      });
      setTheatres(response.data.places || []);
      setSelectedTheatre(null);
      setMessage("");
    } catch (error) {
      console.error("Theatre city search error:", error);
      setMessage(
        error.response?.data?.message || "Unable to search theatres in that city"
      );
      setTheatres([]);
    } finally {
      setTheatreLoading(false);
    }
  };

  // Load movies currently showing theatrically in India.
  // Backend endpoint required: GET /movies/now-playing?region=IN
  const fetchIndianNowPlaying = async () => {
    try {
      setIndianMoviesLoading(true);
      setIndianScheduleMessage("");
      const response = await api.get("/movies/now-playing", {
        params: { region: "IN", language: "en-IN" },
      });
      const data = response.data;
      setIndianMovies(data.results || data.movies || data || []);
    } catch (error) {
      console.error("Indian now-playing error:", error);
      setIndianMovies([]);
      setIndianScheduleMessage(
        "Indian now-playing service is not connected yet. The backend needs the TMDB India now-playing endpoint."
      );
    } finally {
      setIndianMoviesLoading(false);
    }
  };

  // Ask for location only after the user selects a movie.
  const handleIndianMovieSelect = (movie) => {
    setSelectedIndianMovie(movie);
    setSelectedIndianTheatre(null);
    setIndianShowtimes([]);
    setIndianScheduleMessage("");

    if (!navigator.geolocation) {
      setIndianScheduleMessage("Location is unavailable. Enter your city below instead.");
      return;
    }

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const location = {
          lat: position.coords.latitude,
          lng: position.coords.longitude,
        };
        setIndianLocation(location);
        await fetchIndianTheatresByLocation(location);
      },
      (error) => {
        console.error("Indian theatre location error:", error);
        const reason =
          error.code === 1
            ? "Location permission was denied. Allow location for localhost in your browser settings, or search by city."
            : error.code === 2
              ? "Your device could not determine your location. Turn on device location services or search by city."
              : error.code === 3
                ? "Location request timed out. Try again or search by city."
                : "Could not get your location. Search by city instead.";
        setIndianScheduleMessage(reason);
      },
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 60000 }
    );
  };

  const fetchIndianTheatresByLocation = async (location) => {
    try {
      setIndianTheatresLoading(true);
      const response = await api.get("/theatres/nearby", {
        params: { lat: location.lat, lng: location.lng, radius: 15000 },
      });
      setIndianTheatres(response.data.places || []);
      if (!(response.data.places || []).length) {
        setIndianScheduleMessage("No nearby cinemas found. Try entering your city.");
      }
    } catch (error) {
      console.error("Indian movie nearby theatres error:", error);
      setIndianScheduleMessage("Unable to find nearby cinemas. Try entering your city.");
    } finally {
      setIndianTheatresLoading(false);
    }
  };

  const searchIndianTheatresByCity = async (e) => {
    e.preventDefault();
    if (!indianTheatreCity.trim()) return;
    try {
      setIndianTheatresLoading(true);
      setIndianLocation(null);
      const response = await api.get("/theatres/search", {
        params: { city: indianTheatreCity.trim() },
      });
      setIndianTheatres(response.data.places || []);
      setIndianScheduleMessage("");
    } catch (error) {
      console.error("Indian movie city search error:", error);
      setIndianTheatres([]);
      setIndianScheduleMessage("Unable to find cinemas in that city.");
    } finally {
      setIndianTheatresLoading(false);
    }
  };

  // Requires a configured ticketing-data provider on the Java backend.
  const fetchIndianTheatreShowtimes = async (theatre) => {
    setSelectedIndianTheatre(theatre);
    setIndianShowtimes([]);
    try {
      setIndianShowtimesLoading(true);
      setIndianScheduleMessage("");
      const response = await api.get("/ticketing/showtimes", {
        params: {
          movieId: selectedIndianMovie?.id,
          theatreId: theatre.id,
          theatreName: theatre.displayName?.text || "",
          city: indianTheatreCity.trim(),
          date: new Date().toISOString().slice(0, 10),
        },
      });
      setIndianShowtimes(response.data.showtimes || response.data.movies || []);
      if (!(response.data.showtimes || response.data.movies || []).length) {
        setIndianScheduleMessage("No showtimes were returned for this cinema and movie.");
      }
    } catch (error) {
      console.error("Theatre showtimes error:", error);
      setIndianScheduleMessage(
        "Live showtimes and ticket availability need an authorized ticketing-provider connection. No schedule has been invented."
      );
    } finally {
      setIndianShowtimesLoading(false);
    }
  };

  // Load popular movies
  const fetchMovies = async () => {
    try {
      const response = await api.get("/movies/popular");
      setMovies(response.data.results || []);
      setSelectedMovie(null);
    } catch (error) {
      console.error("Movie loading error:", error);
      setMessage("Unable to load movies");
    }
  };

  // Load favorites
  const fetchFavorites = async () => {
    const userId = localStorage.getItem("userId");

    if (!userId) {
      setFavorites([]);
      return;
    }

    try {
      setLoadingFavorites(true);
      const response = await api.get(`/favorites/${userId}`);

      const favoriteMovies = await Promise.all(
        response.data.map(async (favorite) => {
          const movieResponse = await api.get(
            `/movies/${favorite.movieId}`
          );

          return {
            ...movieResponse.data,
            favoriteId: favorite.id,
          };
        })
      );

      setFavorites(favoriteMovies);
    } catch (error) {
      console.error("Favorites loading error:", error);
      setMessage("Unable to load favorites");
    } finally {
      setLoadingFavorites(false);
    }
  };

  // Load watchlist
  const fetchWatchlist = async () => {
    const userId = localStorage.getItem("userId");

    if (!userId) {
      setWatchlist([]);
      return;
    }

    try {
      const response = await api.get(`/watchlist/${userId}`);

      const watchlistMovies = await Promise.all(
        response.data.map(async (item) => {
          const movieResponse = await api.get(
            `/movies/${item.movieId}`
          );

          return {
            ...movieResponse.data,
            watchlistId: item.id,
          };
        })
      );

      setWatchlist(watchlistMovies);
    } catch (error) {
      console.error("Watchlist loading error:", error);
      setMessage("Unable to load watchlist");
    }
  };

  // Load movie reviews
  const fetchMovieReviews = async (movieId) => {
    try {
      const response = await api.get(`/reviews/movie/${movieId}`);
      setMovieReviews(response.data);
    } catch (error) {
      console.error("Reviews loading error:", error);
      setMovieReviews([]);
    }
  };

  // Initial loading
  useEffect(() => {
    fetchMovies();

    if (localStorage.getItem("userId")) {
      fetchFavorites();
      fetchWatchlist();
    }
  }, []);

  // Search movies
  const handleSearch = async (e) => {
    e.preventDefault();

    if (!search.trim()) return;

    try {
      const response = await api.get("/movies/search", {
        params: { query: search },
      });

      setMovies(response.data.results || []);
      setSelectedMovie(null);
      setMessage("");
    } catch (error) {
      console.error("Search error:", error);
      setMessage("Movie search failed");
    }
  };

  // Load movie details and reviews
  const fetchMovieDetails = async (movieId) => {
    try {
      const response = await api.get(`/movies/${movieId}`);

      setSelectedMovie(response.data);
      setReviewRating(5);
      setReviewComment("");
      setEditingReview(false);

      await fetchMovieReviews(movieId);
    } catch (error) {
      console.error("Movie details error:", error);
      setMessage("Unable to load movie details");
    }
  };

  // Add favorite
  const addFavorite = async (movieId) => {
    const userId = localStorage.getItem("userId");
    if (!userId) return;

    try {
      await api.post(`/favorites/${userId}/${movieId}`);
      await fetchFavorites();
      setMessage("Added to favorites!");
    } catch (error) {
      console.error("Add favorite error:", error);
      setMessage("Unable to add favorite");
    }
  };

  // Remove favorite
  const removeFavorite = async (movieId) => {
    const userId = localStorage.getItem("userId");
    if (!userId) return;

    try {
      await api.delete(`/favorites/${userId}/${movieId}`);
      await fetchFavorites();
      setMessage("Removed from favorites!");
    } catch (error) {
      console.error("Remove favorite error:", error);
      setMessage("Unable to remove favorite");
    }
  };

  // Add to watchlist
  const addToWatchlist = async (movieId) => {
    const userId = localStorage.getItem("userId");
    if (!userId) return;

    try {
      await api.post(`/watchlist/${userId}/${movieId}`);
      await fetchWatchlist();
      setMessage("Added to watchlist!");
    } catch (error) {
      console.error("Add watchlist error:", error);
      setMessage("Unable to add to watchlist");
    }
  };

  // Remove from watchlist
  const removeFromWatchlist = async (movieId) => {
    const userId = localStorage.getItem("userId");
    if (!userId) return;

    try {
      await api.delete(`/watchlist/${userId}/${movieId}`);
      await fetchWatchlist();
      setMessage("Removed from watchlist!");
    } catch (error) {
      console.error("Remove watchlist error:", error);
      setMessage("Unable to remove from watchlist");
    }
  };

  // Submit new review
  const submitReview = async () => {
    const userId = localStorage.getItem("userId");

    if (!userId || !selectedMovie) return;

    if (!reviewComment.trim()) {
      setMessage("Please write a review first");
      return;
    }

    try {
      await api.post(
        `/reviews/${userId}/${selectedMovie.id}`,
        {
          rating: Number(reviewRating),
          comment: reviewComment,
        },
        getAuthConfig()
      );

      setReviewComment("");
      setReviewRating(5);

      await fetchMovieReviews(selectedMovie.id);
      setMessage("Review submitted successfully!");
    } catch (error) {
      console.error("Review submission error:", error);
      setMessage(
        error.response?.data?.message ||
        error.response?.data ||
        "Unable to submit review"
      );
    }
  };

  // Start editing review
  const startEditReview = (review) => {
    setEditingReview(true);
    setEditReviewRating(review.rating);
    setEditReviewComment(review.comment || "");
  };

  // Update review
  const updateReview = async () => {
    const userId = localStorage.getItem("userId");

    if (!userId || !selectedMovie) return;

    if (!editReviewComment.trim()) {
      setMessage("Please write your review");
      return;
    }

    try {
      await api.put(
        `/reviews/${userId}/${selectedMovie.id}`,
        {
          rating: Number(editReviewRating),
          comment: editReviewComment,
        },
        getAuthConfig()
      );

      setEditingReview(false);
      setEditReviewComment("");
      setEditReviewRating(5);

      await fetchMovieReviews(selectedMovie.id);
      setMessage("Review updated successfully!");
    } catch (error) {
      console.error("Update review error:", error);
      setMessage(
        error.response?.data?.message ||
        error.response?.data ||
        "Unable to update review"
      );
    }
  };

  // Delete review
  const deleteReview = async () => {
    const userId = localStorage.getItem("userId");

    if (!userId || !selectedMovie) return;

    const confirmed = window.confirm(
      "Are you sure you want to delete your review?"
    );

    if (!confirmed) return;

    try {
      await api.delete(
        `/reviews/${userId}/${selectedMovie.id}`,
        getAuthConfig()
      );

      setEditingReview(false);
      await fetchMovieReviews(selectedMovie.id);
      setMessage("Review deleted successfully!");
    } catch (error) {
      console.error("Delete review error:", error);
      setMessage("Unable to delete review");
    }
  };

  // Handle form inputs
  const handleChange = (e) => {
    setForm({
      ...form,
      [e.target.name]: e.target.value,
    });
  };

  // Register and login
  const handleSubmit = async (e) => {
    e.preventDefault();

    try {
      const endpoint = isLogin ? "/auth/login" : "/auth/register";
      const response = await api.post(endpoint, form);

      if (isLogin) {
        localStorage.setItem("userId", response.data.userId);
        localStorage.setItem("username", response.data.username);
        localStorage.setItem("token", response.data.token);

        setUsername(response.data.username);
        setMessage("Login successful!");

        await fetchMovies();
        await fetchFavorites();
        await fetchWatchlist();
      } else {
        setMessage("Registration successful! Please login.");
        setIsLogin(true);
      }

      setForm({
        username: "",
        email: "",
        passwordHash: "",
      });
    } catch (error) {
      setMessage(
        error.response?.data?.message || "Something went wrong"
      );
    }
  };

  // Logout
  const handleLogout = () => {
    localStorage.removeItem("userId");
    localStorage.removeItem("username");
    localStorage.removeItem("token");

    setUsername("");
    setFavorites([]);
    setWatchlist([]);
    setMovieReviews([]);
    setSelectedMovie(null);
    setEditingReview(false);
    setShowFavorites(false);
    setShowWatchlist(false);
    setShowTheatres(false);
    setSelectedTheatre(null);
    setShowIndianMovies(false);
    setSelectedIndianMovie(null);
    setSelectedIndianTheatre(null);
    setIsLogin(true);
    setMessage("Logged out successfully!");
  };

  // Check whether review belongs to logged-in user
  const currentUserId = Number(localStorage.getItem("userId"));

  return (
    <div style={{ padding: "20px" }}>
      <h1>M-Tube</h1> <br/>
      <p>Discover. Decide. Watch.</p>

      {/* Authentication */}
      {username ? (
        <div>
          <h2>Hi, {username}!</h2>
          <button type="button" onClick={handleLogout}>
            Logout
          </button>
        </div>
      ) : (
        <div>
          <h2>{isLogin ? "Login" : "Create Account"}</h2>

          <form onSubmit={handleSubmit}>
            {!isLogin && (
              <input
                name="username"
                placeholder="Username"
                value={form.username}
                onChange={handleChange}
                required
              />
            )}

            <input
              name="email"
              type="email"
              placeholder="Email"
              value={form.email}
              onChange={handleChange}
              required
            />

            <input
              name="passwordHash"
              type="password"
              placeholder="Password"
              value={form.passwordHash}
              onChange={handleChange}
              required
            />

            <button type="submit">
              {isLogin ? "Login" : "Register"}
            </button>
          </form>

          <button
            type="button"
            onClick={() => {
              setIsLogin(!isLogin);
              setMessage("");
            }}
          >
            {isLogin
              ? "Create an account"
              : "Already have an account? Login"}
          </button>
        </div>
      )}

      <p>{message}</p>
      <hr />

      {username && (
        <>
          {/* Navigation */}
          <div className="mtube-navigation">
            <style>{`
              .mtube-navigation {
                display: grid;
                grid-template-columns: repeat(auto-fit, minmax(190px, 1fr));
                gap: 12px;
                width: 100%;
                max-width: 1200px;
                margin: 18px auto 24px;
                padding: 14px;
                box-sizing: border-box;
                background: #171717;
                border: 1px solid #333;
                border-radius: 14px;
              }
              .mtube-navigation button {
                min-width: 0;
                width: 100%;
                min-height: 48px;
                padding: 12px 14px;
                border: 1px solid #454545;
                border-radius: 10px;
                background: #292929;
                color: #fff;
                font-size: 14px;
                font-weight: 600;
                line-height: 1.35;
                cursor: pointer;
                white-space: normal;
                overflow-wrap: anywhere;
                transition: background .18s ease, border-color .18s ease,
                            transform .18s ease;
              }
              .mtube-navigation button:hover {
                background: #3a3a3a;
                border-color: #888;
                transform: translateY(-1px);
              }
              .mtube-navigation button:focus-visible {
                outline: 2px solid #8ab4ff;
                outline-offset: 2px;
              }
              @media (max-width: 600px) {
                .mtube-navigation {
                  grid-template-columns: repeat(2, minmax(0, 1fr));
                  gap: 8px;
                  padding: 10px;
                }
                .mtube-navigation button {
                  min-height: 54px;
                  padding: 10px 8px;
                  font-size: 12px;
                }
              }
              @media (max-width: 360px) {
                .mtube-navigation {
                  grid-template-columns: 1fr;
                }
              }
            `}</style>
            <button
              type="button"
              onClick={() => {
                setShowFavorites(false);
                setShowWatchlist(false);
                setShowTheatres(false);
                setShowIndianMovies(false);
                setSelectedMovie(null);
              }}
            >
              🎬 Discover Movies
            </button>
            <button type="button" onClick={() => {
              setShowTheatres(true);
              setShowFavorites(false);
              setShowWatchlist(false);
              setShowIndianMovies(false);
              setSelectedMovie(null);
              fetchNearbyTheatres();
            }}>
              📍 Nearby Theatres
            </button>

            <button
              type="button"
              onClick={() => {
                setShowIndianMovies(true);
                setShowFavorites(false);
                setShowWatchlist(false);
                setShowTheatres(false);
                setSelectedMovie(null);
                setSelectedTheatre(null);
                setSelectedIndianMovie(null);
                setSelectedIndianTheatre(null);
                fetchIndianNowPlaying();
              }}
            >
              Movies in Theatres
            </button>

            <button
              type="button"
              onClick={() => {
                setShowFavorites(true);
                setShowWatchlist(false);
                setShowTheatres(false);
                setShowIndianMovies(false);
                setSelectedMovie(null);
                fetchFavorites();
              }}
            >
               My Favorites
            </button>

            <button
              type="button"
              onClick={() => {
                setShowWatchlist(true);
                setShowFavorites(false);
                setShowTheatres(false);
                setShowIndianMovies(false);
                setSelectedMovie(null);
                fetchWatchlist();
              }}
            >
               My Watchlist
            </button>
          </div>

          {/* Favorites */}
          {showFavorites ? (
            <section style={pageStyle}>
              <h2>❤️ My Favorites</h2>
              <p>Total favorites: {favorites.length}</p>

              {loadingFavorites ? (
                <p>Loading favorites...</p>
              ) : favorites.length === 0 ? (
                <p>You haven't added any favorites yet.</p>
              ) : (
                <div style={gridStyle}>
                  {favorites.map((favorite) => (
                    <div key={favorite.favoriteId} style={cardStyle}>
                      {favorite.poster_path && (
                        <img
                          src={`https://image.tmdb.org/t/p/w300${favorite.poster_path}`}
                          alt={favorite.title}
                          style={posterStyle}
                        />
                      )}

                      
        <h3>{favorite.title}</h3>
        <p>Rating: {favorite.vote_average}</p>

        <button
            type="button" onClick={() => fetchMovieDetails(favorite.id)}>View Details</button>

        <button
        type="button"
        onClick={() => addToWatchlist(favorite.id)}
        >
        Add to Watchlist
        </button>

        <button
        type="button"
        onClick={() => removeFavorite(favorite.id)}
        >
        Remove
        </button>
                    </div>
                  ))}
                </div>
              )}
            </section>
          ) : showWatchlist ? (
            /* Watchlist */
            <section style={pageStyle}>
              <h2>📋 My Watchlist</h2>
              <p>Total movies: {watchlist.length}</p>

              {watchlist.length === 0 ? (
                <p>Your watchlist is empty.</p>
              ) : (
                <div style={gridStyle}>
                  {watchlist.map((movie) => (
                    <div key={movie.watchlistId} style={cardStyle}>
                      {movie.poster_path && (
                        <img
                          src={`https://image.tmdb.org/t/p/w300${movie.poster_path}`}
                          alt={movie.title}
                          style={posterStyle}
                        />
                      )}

                      <h3>{movie.title}</h3>
                      <p>Rating: {movie.vote_average}</p>

                      <button
                        type="button"
                        onClick={() => fetchMovieDetails(movie.id)}
                      >
                        View Details
                      </button>

                      <button
                        type="button"
                        onClick={() => removeFromWatchlist(movie.id)}
                      >
                        Remove
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </section>
          ) : showIndianMovies ? (
            /* Indian movies currently in theatres */
            <section style={pageStyle}>
              <h2>Indian Movies in Theatres</h2>
              <p>Browse theatrical releases in India, choose a movie, then find nearby cinemas.</p>

              {!selectedIndianMovie ? (
                <>
                  <form
                    onSubmit={(e) => e.preventDefault()}
                    style={{ display: "flex", gap: "10px", flexWrap: "wrap", margin: "16px 0" }}
                  >
                    <input
                      value={indianMovieSearch}
                      onChange={(e) => setIndianMovieSearch(e.target.value)}
                      placeholder="Search Indian theatrical movies..."
                      style={{ flex: "1", minWidth: "220px", padding: "10px" }}
                    />
                    <button type="button" onClick={fetchIndianNowPlaying}>Refresh movies</button>
                  </form>
                  {indianMoviesLoading ? (
                    <p>Loading current Indian theatrical releases...</p>
                  ) : (
                    <div style={gridStyle}>
                      {indianMovies
                        .filter((movie) => (movie.title || movie.original_title || "").toLowerCase().includes(indianMovieSearch.toLowerCase()))
                        .map((movie) => (
                          <div key={movie.id} style={cardStyle}>
                            {movie.poster_path && (
                              <img
                                src={`https://image.tmdb.org/t/p/w342${movie.poster_path}`}
                                alt={movie.title || movie.original_title}
                                style={posterStyle}
                              />
                            )}
                            <h3>{movie.title || movie.original_title}</h3>
                            <p>Release: {movie.release_date || "Date unavailable"}</p>
                            <p>Rating: {movie.vote_average ?? "N/A"}</p>
                            <button type="button" onClick={() => handleIndianMovieSelect(movie)}>
                              Select movie & find nearby theatres →
                            </button>
                          </div>
                        ))}
                    </div>
                  )}
                </>
              ) : (
                <>
                  <button type="button" onClick={() => { setSelectedIndianMovie(null); setSelectedIndianTheatre(null); setIndianShowtimes([]); }}>← Back to Indian movies</button>
                  <h3 style={{ marginTop: "16px" }}>{selectedIndianMovie.title || selectedIndianMovie.original_title}</h3>
                  <p>{selectedIndianMovie.overview || "Movie details unavailable."}</p>

                  <h3>Find cinemas near you</h3>
                  <p>{indianLocation ? "Using your current location." : "Allow location access or enter a city manually."}</p>
                  <form onSubmit={searchIndianTheatresByCity} style={{ display: "flex", gap: "10px", flexWrap: "wrap", margin: "12px 0" }}>
                    <input
                      value={indianTheatreCity}
                      onChange={(e) => setIndianTheatreCity(e.target.value)}
                      placeholder="Enter city, e.g. Chennai"
                      style={{ flex: "1", minWidth: "200px", padding: "10px" }}
                    />
                    <button type="submit" disabled={indianTheatresLoading}>Search city</button>
                    <button
                      type="button"
                      disabled={indianTheatresLoading}
                      onClick={() => {
                        if (!navigator.geolocation) {
                          setIndianScheduleMessage("Location is not supported by this browser. Search by city instead.");
                          return;
                        }
                        setIndianTheatresLoading(true);
                        setIndianScheduleMessage("");
                        navigator.geolocation.getCurrentPosition(
                          (position) => {
                            const location = {
                              lat: position.coords.latitude,
                              lng: position.coords.longitude,
                            };
                            setIndianLocation(location);
                            fetchIndianTheatresByLocation(location);
                          },
                          (error) => {
                            console.error("Indian theatre location error:", error);
                            const reason =
                              error.code === 1
                                ? "Location permission was denied. Allow location for localhost in your browser settings, or search by city."
                                : error.code === 2
                                  ? "Your device could not determine your location. Turn on device location services or search by city."
                                  : error.code === 3
                                    ? "Location request timed out. Try again or search by city."
                                    : "Could not get your location. Search by city instead.";
                            setIndianScheduleMessage(reason);
                            setIndianTheatresLoading(false);
                          },
                          { enableHighAccuracy: true, timeout: 15000, maximumAge: 60000 }
                        );
                      }}
                    >
                      Use current location
                    </button>
                  </form>

                  {indianTheatresLoading ? <p>Finding nearby cinemas...</p> : (
                    <div style={gridStyle}>
                      {indianTheatres.map((theatre, index) => (
                        <div key={theatre.id || index} style={cardStyle}>
                          <h4>{theatre.displayName?.text || "Cinema"}</h4>
                          <p>{theatre.formattedAddress || "Address unavailable"}</p>
                          <button
                            type="button"
                            onClick={() => fetchIndianTheatreShowtimes(theatre)}
                          >
                            View movie details →
                          </button>
                          <div style={{ display: "flex", gap: "12px", flexWrap: "wrap", marginTop: "12px" }}>
                            <a
                              href={theatre.googleMapsUri || `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${theatre.displayName?.text || "cinema"} ${theatre.formattedAddress || indianTheatreCity}`)}`}
                              target="_blank"
                              rel="noopener noreferrer"
                            >
                              View on Google Maps
                            </a>
                            <a
                              href={`https://www.google.com/search?q=${encodeURIComponent(`"${theatre.displayName?.text || "cinema"}" ${theatre.formattedAddress || indianTheatreCity} movie showtimes tickets`)}`}
                              target="_blank"
                              rel="noopener noreferrer"
                            >
                              Search this theatre's showtimes
                            </a>
                            {/^https:\/\//i.test(theatre.bookingUrl || theatre.booking_url || "") && (
                              <a
                                href={theatre.bookingUrl || theatre.booking_url}
                                target="_blank"
                                rel="noopener noreferrer"
                              >
                                Book Tickets
                              </a>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  {selectedIndianTheatre && (
                    <div style={{ ...cardStyle, marginTop: "20px" }}>
                      <h3>{selectedIndianTheatre.displayName?.text || "Selected cinema"} — Showtimes</h3>
                      {indianShowtimesLoading ? <p>Loading showtimes...</p> : indianShowtimes.length ? (
                        <div>{indianShowtimes.map((show, index) => (
                          <div key={show.id || show.session_id || index} style={{ borderTop: "1px solid #777", padding: "10px 0" }}>
                            <strong>{show.movieTitle || show.title || selectedIndianMovie.title}</strong>
                            <p>{show.time || show.time_label || show.starts_at || "Show time unavailable"}</p>
                            <p>{show.price ? `From ₹${show.price}` : show.price_min ? `From ₹${show.price_min}` : "Price unavailable"} · {show.availability || "Availability not supplied"}</p>
                            { (show.bookingUrl || show.bookingLink || show.booking_url) && <a href={show.bookingUrl || show.bookingLink || show.booking_url} target="_blank" rel="noopener noreferrer">Book tickets</a> }
                          </div>
                        ))}</div>
                      ) : <p>Showtime integration is not configured yet.</p>}
                    </div>
                  )}
                </>
              )}
              {indianScheduleMessage && <p style={{ marginTop: "16px" }}>{indianScheduleMessage}</p>}
            </section>
          ) : showTheatres ? (
            /* Nearby Theatres and theatre details */
            <section style={pageStyle}>
              {selectedTheatre ? (
                <div>
                  <button
                    type="button"
                    onClick={() => setSelectedTheatre(null)}
                    style={{ marginBottom: "16px" }}
                  >
                    ← Back to theatres
                  </button>

                  <h2>🎬 {selectedTheatre.displayName?.text || "Cinema details"}</h2>
                  <p>{selectedTheatre.formattedAddress || "Address unavailable"}</p>
                  <p>⭐ {selectedTheatre.rating ?? "Rating unavailable"}</p>

                  <div style={{ ...cardStyle, marginTop: "20px" }}>
                    <h3>Movies and showtimes</h3>
                    <p>
                      Live, theatre-specific movie schedules and seat availability
                      are not yet connected to M-Tube. Google Places provides cinema
                      details, but it does not provide showtimes.
                    </p>
                    <p>
                      Use the links below to check the latest schedule for this exact
                      cinema. M-Tube will only display showtimes here after a verified
                      cinema/ticketing data provider is connected.
                    </p>
                    <div style={{ display: "flex", gap: "10px", flexWrap: "wrap", marginTop: "12px" }}>
                      <a
                        href={`https://www.google.com/search?q=${encodeURIComponent(`${selectedTheatre.displayName?.text || "cinema"} ${theatreCity || "Chennai"} current movies showtimes BookMyShow`)}`}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        Search this theatre's current shows
                      </a>
                      <a
                        href={selectedTheatre.googleMapsUri || `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${selectedTheatre.displayName?.text || "cinema"} ${selectedTheatre.formattedAddress || theatreCity}`)}`}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        View on Google Maps
                      </a>
                      {/^https:\/\//i.test(selectedTheatre.bookingUrl || selectedTheatre.booking_url || "") && (
                        <a
                          href={selectedTheatre.bookingUrl || selectedTheatre.booking_url}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          Book Tickets
                        </a>
                      )}
                    </div>
                  </div>
                </div>
              ) : (
                <>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "12px" }}>
                <div>
                  <h2>📍 Nearby Theatres</h2>
                  <p>Search cinemas by Indian city or use your current location.</p>
                </div>
                <button
                  type="button"
                  onClick={fetchNearbyTheatres}
                >
                  📍 Use My Location
                </button>
              </div>

              <form
                onSubmit={searchTheatresByCity}
                style={{ display: "flex", gap: "10px", flexWrap: "wrap", marginTop: "16px" }}
              >
                <input
                  type="text"
                  value={theatreCity}
                  onChange={(e) => setTheatreCity(e.target.value)}
                  placeholder="Enter city in India (e.g. Mumbai, Chennai, Delhi)"
                  aria-label="Search theatres by Indian city"
                  style={{ flex: "1", minWidth: "220px", padding: "10px" }}
                />
                <button type="submit" disabled={theatreLoading}>
                  {theatreLoading ? "Searching..." : "Search City"}
                </button>
              </form>

              {theatreLoading ? (
                <p>Searching theatres...</p>
              ) : theatres.length === 0 ? (
                <p style={{ marginTop: "16px" }}>
                  No theatres displayed. Enter a city and select Search City, or use your current location.
                </p>
              ) : (
                <div style={{ ...gridStyle, marginTop: "20px" }}>
                  {theatres.map((theatre, index) => (
                    <div key={theatre.id || index} style={cardStyle}>
                      <h3>{theatre.displayName?.text || "Cinema"}</h3>
                      <p>{theatre.formattedAddress || "Address unavailable"}</p>
                      <p>
                        ⭐ {theatre.rating ?? "Rating unavailable"}
                      </p>
                      <button
                        type="button"
                        onClick={() => setSelectedTheatre(theatre)}
                        style={{ marginTop: "8px" }}
                      >
                        Theatre details →
                      </button>
                      <div style={{ display: "flex", gap: "12px", flexWrap: "wrap", marginTop: "12px" }}>
                        <a
                          href={theatre.googleMapsUri || `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${theatre.displayName?.text || "cinema"} ${theatre.formattedAddress || theatreCity}`)}`}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          View on Google Maps
                        </a>
                        <a
                          href={`https://www.google.com/search?q=${encodeURIComponent(`"${theatre.displayName?.text || "cinema"}" ${theatre.formattedAddress || theatreCity} movie showtimes tickets`)}`}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          Search this theatre's showtimes
                        </a>
                        {/^https:\/\//i.test(theatre.bookingUrl || theatre.booking_url || "") && (
                          <a
                            href={theatre.bookingUrl || theatre.booking_url}
                            target="_blank"
                            rel="noopener noreferrer"
                          >
                            Book Tickets
                          </a>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
              </>
              )}
            </section>
          ) : (
            /* Discover */
            <>
              <h2>Discover Popular Movies</h2>

              <form onSubmit={handleSearch}>
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search movies..."
                  required
                />

                <button type="submit">Search</button>
                <button type="button" onClick={fetchMovies}>
                  Popular Movies
                </button>
              </form>

              <div style={{ ...gridStyle, marginTop: "20px" }}>
                {movies.map((movie) => (
                  <div key={movie.id} style={cardStyle}>
                    {movie.poster_path && (
                      <img
                        src={`https://image.tmdb.org/t/p/w500${movie.poster_path}`}
                        alt={movie.title}
                        style={posterStyle}
                      />
                    )}

                    <h3>{movie.title}</h3>
                    <p>Rating: {movie.vote_average}</p>

                    <button
                      type="button"
                      onClick={() => addFavorite(movie.id)}
                    >
                      ❤️ Add to Favorites
                    </button>

                    <button
                      type="button"
                      onClick={() => addToWatchlist(movie.id)}
                    >
                      📋 Add to Watchlist
                    </button>

                    <button
                      type="button"
                      onClick={() => fetchMovieDetails(movie.id)}
                    >
                      View Details
                    </button>
                  </div>
                ))}
              </div>
            </>
          )}
        </>
      )}

      {/* Movie details popup */}
      {username && selectedMovie && (
        <div
          onClick={() => {
            setSelectedMovie(null);
            setEditingReview(false);
          }}
          style={modalOverlayStyle}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={modalContentStyle}
          >
            <button
              type="button"
              onClick={() => {
                setSelectedMovie(null);
                setEditingReview(false);
              }}
              style={{ float: "right" }}
            >
              ✕
            </button>

            <h2>{selectedMovie.title}</h2>

            {selectedMovie.poster_path && (
              <img
                src={`https://image.tmdb.org/t/p/w500${selectedMovie.poster_path}`}
                alt={selectedMovie.title}
                style={detailPosterStyle}
              />
            )}

            <p style={{ lineHeight: "1.6" }}>
              {selectedMovie.overview}
            </p>

            {/* Write review */}
            <div style={reviewSectionStyle}>
              <h3>✍️ Write a Review</h3>

              <label style={reviewLabelStyle}>
                Your Rating (1–10)
              </label>

              <select
                value={reviewRating}
                onChange={(e) => setReviewRating(e.target.value)}
                style={ratingSelectStyle}
              >
                {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((rating) => (
                  <option key={rating} value={rating}>
                    {rating}
                  </option>
                ))}
              </select>

              <textarea
                placeholder="Share your thoughts about this movie..."
                value={reviewComment}
                onChange={(e) => setReviewComment(e.target.value)}
                rows="4"
                style={reviewTextareaStyle}
              />

              <button
                type="button"
                onClick={submitReview}
                style={submitButtonStyle}
              >
                Submit Review
              </button>

              <hr style={{ margin: "25px 0" }} />

              <h3>⭐ Movie Reviews</h3>

              {movieReviews.length === 0 ? (
                <p>No reviews yet. Be the first to review!</p>
              ) : (
                movieReviews.map((review) => (
                  <div key={review.id} style={reviewCardStyle}>
                    <strong>Rating: {review.rating}/10</strong>

                    <p>{review.comment}</p>
                    <small>{review.createdAt}</small>

                    {Number(review.userId) === currentUserId && (
                      <div style={reviewActionsStyle}>
                        <button
                          type="button"
                          onClick={() => startEditReview(review)}
                        >
                          ✏️ Edit
                        </button>

                        <button
                          type="button"
                          onClick={deleteReview}
                        >
                          🗑️ Delete
                        </button>
                      </div>
                    )}

                    {editingReview &&
                      Number(review.userId) === currentUserId && (
                        <div style={editFormStyle}>
                          <h4>Edit Your Review</h4>

                          <label style={reviewLabelStyle}>
                            Rating (1–10)
                          </label>

                          <select
                            value={editReviewRating}
                            onChange={(e) =>
                              setEditReviewRating(e.target.value)
                            }
                            style={ratingSelectStyle}
                          >
                            {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(
                              (rating) => (
                                <option key={rating} value={rating}>
                                  {rating}
                                </option>
                              )
                            )}
                          </select>

                          <textarea
                            value={editReviewComment}
                            onChange={(e) =>
                              setEditReviewComment(e.target.value)
                            }
                            rows="4"
                            style={reviewTextareaStyle}
                          />

                          <button
                            type="button"
                            onClick={updateReview}
                          >
                            Save Changes
                          </button>

                          <button
                            type="button"
                            onClick={() => setEditingReview(false)}
                          >
                            Cancel
                          </button>
                        </div>
                      )}
                  </div>
                ))
              )}
            </div>

            {/* Movie information */}
            <div style={{ marginTop: "20px" }}>
              <p>Release Date: {selectedMovie.release_date}</p>
              <p>TMDB Rating: {selectedMovie.vote_average}</p>
              <p>Runtime: {selectedMovie.runtime} minutes</p>

              <p>
                Genres:{" "}
                {selectedMovie.genres
                  ?.map((genre) => genre.name)
                  .join(", ")}
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// Styles
const pageStyle = {
  marginTop: "25px",
};

const gridStyle = {
  display: "grid",
  gridTemplateColumns: "repeat(auto-fill, minmax(180px, 1fr))",
  gap: "20px",
};

const cardStyle = {
  border: "1px solid #777",
  padding: "12px",
  borderRadius: "10px",
};

const posterStyle = {
  width: "100%",
  borderRadius: "8px",
};

const modalOverlayStyle = {
  position: "fixed",
  top: 0,
  left: 0,
  width: "100%",
  height: "100%",
  backgroundColor: "rgba(0,0,0,0.85)",
  display: "flex",
  justifyContent: "center",
  alignItems: "center",
  zIndex: 9999,
  padding: "20px",
  boxSizing: "border-box",
};

const modalContentStyle = {
  backgroundColor: "#1c1c1c",
  color: "white",
  padding: "25px",
  borderRadius: "12px",
  maxWidth: "650px",
  width: "100%",
  maxHeight: "85vh",
  overflowY: "auto",
  boxSizing: "border-box",
};

const detailPosterStyle = {
  width: "180px",
  maxWidth: "100%",
  borderRadius: "8px",
  display: "block",
  margin: "15px auto",
};

const reviewSectionStyle = {
  marginTop: "25px",
  padding: "20px",
  backgroundColor: "#292929",
  borderRadius: "12px",
  textAlign: "left",
};

const reviewLabelStyle = {
  display: "block",
  marginBottom: "8px",
};

const ratingSelectStyle = {
  padding: "10px",
  marginBottom: "15px",
  borderRadius: "6px",
};

const reviewTextareaStyle = {
  display: "block",
  width: "100%",
  boxSizing: "border-box",
  padding: "12px",
  marginBottom: "15px",
  borderRadius: "8px",
  resize: "vertical",
  fontFamily: "inherit",
};

const submitButtonStyle = {
  padding: "10px 18px",
  borderRadius: "6px",
  cursor: "pointer",
};

const reviewCardStyle = {
  backgroundColor: "#383838",
  padding: "15px",
  marginTop: "12px",
  borderRadius: "8px",
};

const reviewActionsStyle = {
  display: "flex",
  gap: "10px",
  marginTop: "12px",
};

const editFormStyle = {
  marginTop: "15px",
  padding: "15px",
  backgroundColor: "#292929",
  borderRadius: "8px",
};

export default App;