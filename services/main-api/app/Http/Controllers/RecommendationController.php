<?php

namespace App\Http\Controllers;

use App\Models\Genre;
use App\Models\Movie;
use App\Services\CinemaService;
use App\Services\RecommendationClient;
use App\Services\WeatherService;
use Illuminate\Http\Request;

class RecommendationController extends Controller
{
    public function index(Request $request, RecommendationClient $recommender)
    {
        $results = $recommender->forUser($request->user(), $request->integer('limit', 12));

        if ($results->isNotEmpty()) {
            return ['source' => 'recommendation-service', 'results' => $results];
        }

        $watched = $request->user()->watchHistories()->pluck('movie_id');

        return [
            'source' => 'fallback',
            'results' => Movie::with('genres')->whereNotIn('id', $watched)
                ->withAvg('reviews', 'rating')->orderByDesc('tmdb_rating')->take(12)->get(),
        ];
    }

    public function weather(Request $request, WeatherService $weather, RecommendationClient $recommender)
    {
        $data = $request->validate([
            'lat' => 'required|numeric|between:-90,90',
            'lon' => 'required|numeric|between:-180,180',
        ]);

        $current = $weather->current($data['lat'], $data['lon']);
        $mood = $weather->moodFor($current['code'] ?? null, $current['temperature'] ?? null);
        $info = WeatherService::MOODS[$mood];

        $genres = Genre::whereIn('slug', $info['genres'])->get();
        $user = $request->user('sanctum');

        $movies = collect();
        if ($user) {
            $movies = $recommender->forUser($user, 10, $genres->pluck('id')->all());
        }
        if ($movies->isEmpty()) {
            $movies = Movie::with('genres')
                ->whereHas('genres', fn ($q) => $q->whereIn('slug', $info['genres']))
                ->orderByDesc('tmdb_rating')->take(10)->get();
        }

        return [
            'weather' => $current,
            'weather_available' => $current !== null,
            'mood' => $mood,
            'label' => $info['label'],
            'tip' => $info['tip'],
            'genres' => $genres,
            'movies' => $movies,
        ];
    }

    public function cinemas(Request $request, CinemaService $cinemas)
    {
        $data = $request->validate([
            'lat' => 'required|numeric|between:-90,90',
            'lon' => 'required|numeric|between:-180,180',
            'radius' => 'nullable|integer|min:1000|max:50000',
        ]);

        $list = $cinemas->nearby($data['lat'], $data['lon'], $data['radius'] ?? 15000);

        if ($list === null) {
            return response()->json(['message' => 'The map service is not reachable right now.', 'detail' => $cinemas->lastError, 'cinemas' => []], 503);
        }

        return ['cinemas' => $list];
    }
}
