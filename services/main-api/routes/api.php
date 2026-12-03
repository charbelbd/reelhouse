<?php

use App\Http\Controllers\Admin\DashboardController;
use App\Http\Controllers\Admin\ActivityController as AdminActivityController;
use App\Http\Controllers\Admin\MovieController as AdminMovieController;
use App\Http\Controllers\Admin\ReviewController as AdminReviewController;
use App\Http\Controllers\Admin\ScreeningController as AdminScreeningController;
use App\Http\Controllers\Admin\UserController as AdminUserController;
use App\Http\Controllers\AuthController;
use App\Http\Controllers\CalendarController;
use App\Http\Controllers\MovieController;
use App\Http\Controllers\MovieListController;
use App\Http\Controllers\MovieNightController;
use App\Http\Controllers\RecommendationController;
use App\Http\Controllers\ReviewController;
use App\Http\Controllers\RoomController;
use App\Http\Controllers\ScreeningController;
use App\Http\Controllers\SocialAuthController;
use App\Http\Controllers\TmdbController;
use App\Http\Controllers\UserController;
use App\Http\Controllers\WatchlistController;
use Illuminate\Support\Facades\Route;

Route::get('/', fn () => ['service' => 'main-api', 'status' => 'ok']);

Route::post('register', [AuthController::class, 'register'])->middleware('throttle:auth');
Route::post('login', [AuthController::class, 'login'])->middleware('throttle:auth');
Route::post('forgot-password', [AuthController::class, 'forgotPassword'])->middleware('throttle:password-email');
Route::post('reset-password', [AuthController::class, 'resetPassword'])->middleware('throttle:password-email');
Route::post('email/verify', [\App\Http\Controllers\EmailVerificationController::class, 'verify'])->middleware('throttle:password-email');

Route::get('auth/providers', [SocialAuthController::class, 'providers']);
Route::get('auth/{provider}/redirect', [SocialAuthController::class, 'redirect']);
Route::get('auth/{provider}/callback', [SocialAuthController::class, 'callback']);

Route::get('movies', [MovieController::class, 'index']);
Route::get('movies/{id}', [MovieController::class, 'show'])->whereNumber('id');
Route::get('movies/{id}/similar', [MovieController::class, 'similar'])->whereNumber('id');
Route::get('movies/{id}/reviews', [ReviewController::class, 'index'])->whereNumber('id');
Route::get('genres', [MovieController::class, 'genres']);
Route::get('people/{id}', [MovieController::class, 'person'])->whereNumber('id');

Route::get('tmdb/status', [TmdbController::class, 'status']);
Route::get('tmdb/popular', [TmdbController::class, 'popular']);
Route::get('tmdb/upcoming', [TmdbController::class, 'upcoming']);
Route::get('tmdb/search', [TmdbController::class, 'search']);
Route::get('tmdb/movies/{tmdbId}', [TmdbController::class, 'show'])->whereNumber('tmdbId');

Route::get('screenings', [ScreeningController::class, 'index']);
Route::get('screenings/{id}', [ScreeningController::class, 'show'])->whereNumber('id');
Route::get('time', [ScreeningController::class, 'time']);

Route::get('lists', [MovieListController::class, 'index']);
Route::get('lists/{id}', [MovieListController::class, 'show'])->whereNumber('id');
Route::get('users/{username}', [UserController::class, 'show'])->where('username', '[A-Za-z0-9_-]+');
Route::get('users/{id}/followers', [UserController::class, 'followers'])->whereNumber('id');
Route::get('users/{id}/following', [UserController::class, 'following'])->whereNumber('id');

Route::get('recommendations/weather', [RecommendationController::class, 'weather']);
Route::get('cinemas', [RecommendationController::class, 'cinemas']);

Route::get('calendar/movies/{id}', [CalendarController::class, 'movieRelease'])->whereNumber('id');
Route::get('calendar/tmdb/{tmdbId}', [CalendarController::class, 'tmdbRelease'])->whereNumber('tmdbId');

Route::middleware(['auth:sanctum', 'not-banned'])->group(function () {
    Route::post('email/verification-notification', [\App\Http\Controllers\EmailVerificationController::class, 'send'])->middleware('throttle:password-email');

    Route::post('logout', [AuthController::class, 'logout']);
    Route::get('me', [AuthController::class, 'me']);
    Route::put('me', [AuthController::class, 'updateProfile']);
    Route::post('me/avatar', [AuthController::class, 'uploadAvatar'])->middleware('throttle:10,1');
    Route::delete('me/avatar', [AuthController::class, 'removeAvatar']);
    Route::put('me/password', [AuthController::class, 'changePassword']);
    Route::put('me/privacy', [AuthController::class, 'updatePrivacy']);
    Route::put('me/genres', [AuthController::class, 'updateGenres']);
    Route::get('me/reviews', [ReviewController::class, 'mine']);
    Route::get('me/lists', [MovieListController::class, 'mine']);

    Route::post('movies/tmdb/{tmdbId}', [MovieController::class, 'fromTmdb'])->whereNumber('tmdbId');
    Route::post('movies/{id}/watched', [MovieController::class, 'watched'])->whereNumber('id');

    Route::post('movies/{id}/reviews', [ReviewController::class, 'store'])->whereNumber('id');
    Route::put('reviews/{id}', [ReviewController::class, 'update'])->whereNumber('id');
    Route::delete('reviews/{id}', [ReviewController::class, 'destroy'])->whereNumber('id');

    Route::get('watchlist', [WatchlistController::class, 'index']);
    Route::post('watchlist/{movieId}', [WatchlistController::class, 'store'])->whereNumber('movieId');
    Route::delete('watchlist/{movieId}', [WatchlistController::class, 'destroy'])->whereNumber('movieId');
    Route::post('watchlist/{movieId}/toggle-watched', [WatchlistController::class, 'toggleWatched'])->whereNumber('movieId');
    Route::get('history', [WatchlistController::class, 'history']);

    Route::post('lists', [MovieListController::class, 'store']);
    Route::put('lists/{id}', [MovieListController::class, 'update'])->whereNumber('id');
    Route::delete('lists/{id}', [MovieListController::class, 'destroy'])->whereNumber('id');
    Route::post('lists/{id}/movies/{movieId}', [MovieListController::class, 'addMovie'])->whereNumber(['id', 'movieId']);
    Route::delete('lists/{id}/movies/{movieId}', [MovieListController::class, 'removeMovie'])->whereNumber(['id', 'movieId']);

    Route::get('users', [UserController::class, 'search']);
    Route::post('users/{id}/follow', [UserController::class, 'follow'])->whereNumber('id');
    Route::delete('users/{id}/follow', [UserController::class, 'unfollow'])->whereNumber('id');
    Route::get('feed', [UserController::class, 'feed']);

    Route::get('recommendations', [RecommendationController::class, 'index']);

    Route::get('movie-nights', [MovieNightController::class, 'index']);
    Route::post('movie-nights', [MovieNightController::class, 'store']);
    Route::get('movie-nights/{id}', [MovieNightController::class, 'show'])->whereNumber('id');
    Route::put('movie-nights/{id}', [MovieNightController::class, 'update'])->whereNumber('id');
    Route::delete('movie-nights/{id}', [MovieNightController::class, 'destroy'])->whereNumber('id');
    Route::post('movie-nights/{id}/invite', [MovieNightController::class, 'invite'])->whereNumber('id');
    Route::post('movie-nights/{id}/respond', [MovieNightController::class, 'respond'])->whereNumber('id');
    Route::post('movie-nights/{id}/candidates', [MovieNightController::class, 'addCandidate'])->whereNumber('id');
    Route::delete('movie-nights/{id}/candidates/{candidateId}', [MovieNightController::class, 'removeCandidate'])->whereNumber(['id', 'candidateId']);
    Route::post('movie-nights/{id}/vote', [MovieNightController::class, 'vote'])->whereNumber('id');
    Route::post('movie-nights/{id}/close', [MovieNightController::class, 'close'])->whereNumber('id');
    Route::post('movie-nights/{id}/reopen', [MovieNightController::class, 'reopen'])->whereNumber('id');
    Route::post('movie-nights/{id}/start', [MovieNightController::class, 'start'])->whereNumber('id');
    Route::post('movie-nights/{id}/end', [MovieNightController::class, 'end'])->whereNumber('id');

    Route::get('calendar/screenings/{id}', [CalendarController::class, 'screening'])->whereNumber('id');
    Route::get('calendar/movie-nights/{id}', [CalendarController::class, 'movieNight'])->whereNumber('id');

    Route::get('rooms/{room}/access', [RoomController::class, 'access']);

    Route::middleware('admin')->prefix('admin')->group(function () {
        Route::get('stats', [DashboardController::class, 'stats']);
        Route::get('activity', [AdminActivityController::class, 'index']);

        Route::get('users', [AdminUserController::class, 'index']);
        Route::post('users/bulk', [AdminUserController::class, 'bulk']);
        Route::put('users/{id}', [AdminUserController::class, 'update'])->whereNumber('id');
        Route::delete('users/{id}', [AdminUserController::class, 'destroy'])->whereNumber('id');

        Route::get('reviews', [AdminReviewController::class, 'index']);
        Route::post('reviews/bulk', [AdminReviewController::class, 'bulk']);
        Route::put('reviews/{id}', [AdminReviewController::class, 'update'])->whereNumber('id');
        Route::post('reviews/{id}/approve', [AdminReviewController::class, 'approve'])->whereNumber('id');
        Route::delete('reviews/{id}', [AdminReviewController::class, 'destroy'])->whereNumber('id');

        Route::get('movies', [AdminMovieController::class, 'index']);
        Route::post('movies/bulk', [AdminMovieController::class, 'bulk']);
        Route::post('movies', [AdminMovieController::class, 'store']);
        Route::get('movies/{id}', [AdminMovieController::class, 'show'])->whereNumber('id');
        Route::post('movies/{id}', [AdminMovieController::class, 'update'])->whereNumber('id');
        Route::delete('movies/{id}', [AdminMovieController::class, 'destroy'])->whereNumber('id');
        Route::delete('movies/{id}/video', [AdminMovieController::class, 'removeVideo'])->whereNumber('id');
        Route::post('movies/import/{tmdbId}', [AdminMovieController::class, 'import'])->whereNumber('tmdbId');

        Route::get('screenings', [AdminScreeningController::class, 'index']);
        Route::post('screenings/bulk', [AdminScreeningController::class, 'bulk']);
        Route::post('screenings', [AdminScreeningController::class, 'store']);
        Route::put('screenings/{id}', [AdminScreeningController::class, 'update'])->whereNumber('id');
        Route::delete('screenings/{id}', [AdminScreeningController::class, 'destroy'])->whereNumber('id');
    });
});
