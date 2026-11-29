<?php

namespace App\Services;

use App\Models\Movie;
use App\Models\User;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\Http;
use Throwable;

class RecommendationClient
{
    public function forUser(User $user, int $limit = 12, ?array $preferGenreIds = null): Collection
    {
        $ratings = $user->reviews()->get(['movie_id', 'rating'])
            ->map(fn ($r) => ['movie_id' => $r->movie_id, 'rating' => $r->rating])->values();

        $watched = $user->watchHistories()->pluck('movie_id')
            ->merge($user->watchlistItems()->where('is_watched', true)->pluck('movie_id'))
            ->unique()->values();

        $payload = [
            'profile' => [
                'ratings' => $ratings,
                'watched' => $watched,
                'favorite_genres' => $user->favoriteGenres()->pluck('genres.id'),
                'prefer_genres' => $preferGenreIds ?? [],
            ],
            'movies' => $this->catalog(),
            'limit' => $limit,
        ];

        return $this->call('/api/recommend', $payload);
    }

    public function similar(Movie $movie, int $limit = 8): Collection
    {
        return $this->call('/api/similar', [
            'movie_id' => $movie->id,
            'movies' => $this->catalog(),
            'limit' => $limit,
        ]);
    }

    private function call(string $path, array $payload): Collection
    {
        try {
            $response = Http::timeout(8)->acceptJson()
                ->post(config('services.microservices.recommendation').$path, $payload);
            $items = $response->successful() ? collect($response->json('results', [])) : collect();
        } catch (Throwable $e) {
            report($e);
            $items = collect();
        }

        if ($items->isEmpty()) {
            return collect();
        }

        $movies = Movie::with('genres')->whereIn('id', $items->pluck('movie_id'))->get()->keyBy('id');

        return $items->filter(fn ($i) => isset($movies[$i['movie_id']]))
            ->map(function ($i) use ($movies) {
                $movie = $movies[$i['movie_id']];
                $movie->setAttribute('score', $i['score']);
                $movie->setAttribute('reasons', $i['reasons'] ?? []);

                return $movie;
            })->values();
    }

    private function catalog(): array
    {
        return Movie::with(['genres:id,name', 'people:id,name'])
            ->withCount('watchHistories')
            ->withAvg('reviews', 'rating')
            ->get()
            ->map(fn ($m) => [
                'id' => $m->id,
                'title' => $m->title,
                'genres' => $m->genres->pluck('id'),
                'genre_names' => $m->genres->pluck('name', 'id'),
                'people' => $m->people->pluck('id'),
                'people_names' => $m->people->pluck('name', 'id'),
                'tmdb_rating' => $m->tmdb_rating,
                'avg_rating' => $m->reviews_avg_rating ? round($m->reviews_avg_rating, 2) : null,
                'popularity' => $m->watch_histories_count,
                'year' => $m->release_year,
                'has_video' => $m->has_video,
            ])->all();
    }
}
