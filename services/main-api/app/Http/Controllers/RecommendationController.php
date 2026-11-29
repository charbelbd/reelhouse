<?php

namespace App\Http\Controllers;

use App\Models\Movie;
use App\Services\CinemaService;
use App\Services\RecommendationClient;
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
