<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Activity;
use App\Models\Genre;
use App\Models\Movie;
use App\Models\MovieList;
use App\Models\Review;
use App\Models\Screening;
use App\Models\User;
use App\Models\WatchHistory;
use Illuminate\Support\Facades\DB;

class DashboardController extends Controller
{
    public function stats()
    {
        $totals = [
            'users' => User::count(),
            'new_users_7d' => User::where('created_at', '>=', now()->subDays(7))->count(),
            'reviews' => Review::count(),
            'hidden_reviews' => Review::where('is_hidden', true)->count(),
            'movies' => Movie::count(),
            'movies_with_video' => Movie::whereNotNull('video_path')->count(),
            'lists' => MovieList::count(),
            'views' => WatchHistory::count(),
            'upcoming_screenings' => Screening::whereNull('movie_night_id')->where('starts_at', '>', now())->count(),
        ];

        $week = fn ($query) => [
            'current' => (clone $query)->where('created_at', '>=', now()->subDays(7))->count(),
            'previous' => (clone $query)->whereBetween('created_at', [now()->subDays(14), now()->subDays(7)])->count(),
        ];
        $trends = [
            'users' => $week(User::query()),
            'reviews' => $week(Review::query()),
            'views' => $week(WatchHistory::query()),
            'lists' => $week(MovieList::query()),
            'activity' => $week(Activity::query()),
        ];
        $totals['needs_review'] = Review::where('sentiment', 'negative')->where('is_hidden', false)->count();
        $totals['banned_users'] = User::where('is_banned', true)->count();

        $recentActivity = Activity::with(['user:id,name,username,avatar_url,role', 'movie:id,title', 'movieList:id,title', 'targetUser:id,name,username'])
            ->latest()->take(8)->get();

        $mostWatched = WatchHistory::select('movie_id', DB::raw('COUNT(*) as views'))
            ->groupBy('movie_id')->orderByDesc('views')->take(5)
            ->with('movie:id,title,poster_url')->get();

        $topRated = Movie::select('id', 'title', 'poster_url')
            ->withAvg(['reviews' => fn ($q) => $q->where('is_hidden', false)], 'rating')
            ->withCount(['reviews' => fn ($q) => $q->where('is_hidden', false)])
            ->has('reviews')
            ->orderByDesc('reviews_avg_rating')->orderByDesc('reviews_count')
            ->take(5)->get();

        $genreViews = DB::table('watch_histories')
            ->join('genre_movie', 'genre_movie.movie_id', '=', 'watch_histories.movie_id')
            ->select('genre_movie.genre_id', DB::raw('COUNT(*) as total'))
            ->groupBy('genre_movie.genre_id')->pluck('total', 'genre_id');
        $genreReviews = DB::table('reviews')
            ->join('genre_movie', 'genre_movie.movie_id', '=', 'reviews.movie_id')
            ->select('genre_movie.genre_id', DB::raw('COUNT(*) as total'))
            ->groupBy('genre_movie.genre_id')->pluck('total', 'genre_id');
        $popularGenres = Genre::all()->map(fn ($g) => [
            'id' => $g->id,
            'name' => $g->name,
            'views' => (int) ($genreViews[$g->id] ?? 0),
            'reviews' => (int) ($genreReviews[$g->id] ?? 0),
            'score' => (int) ($genreViews[$g->id] ?? 0) + (int) ($genreReviews[$g->id] ?? 0),
        ])->sortByDesc('score')->take(8)->values();

        $perDay = Activity::where('created_at', '>=', now()->subDays(13)->startOfDay())
            ->select(DB::raw('DATE(created_at) as day'), DB::raw('COUNT(*) as total'))
            ->groupBy('day')->pluck('total', 'day');
        $activityPerDay = collect(range(13, 0))->map(function ($daysAgo) use ($perDay) {
            $day = now()->subDays($daysAgo)->toDateString();

            return ['day' => $day, 'total' => (int) ($perDay[$day] ?? 0)];
        });

        $activityByType = Activity::select('type', DB::raw('COUNT(*) as total'))->groupBy('type')->pluck('total', 'type');

        $mostActiveUsers = User::select('id', 'name', 'username', 'avatar_url', 'role')
            ->withCount(['activities' => fn ($q) => $q->where('created_at', '>=', now()->subDays(30))])
            ->orderByDesc('activities_count')->take(5)->get();

        $sentiments = Review::whereNotNull('sentiment')->select('sentiment', DB::raw('COUNT(*) as total'))
            ->groupBy('sentiment')->pluck('total', 'sentiment');

        return [
            'totals' => $totals,
            'most_watched' => $mostWatched,
            'top_rated' => $topRated,
            'popular_genres' => $popularGenres,
            'activity_per_day' => $activityPerDay,
            'activity_by_type' => $activityByType,
            'most_active_users' => $mostActiveUsers,
            'sentiments' => $sentiments,
            'trends' => $trends,
            'recent_activity' => $recentActivity,
        ];
    }
}
