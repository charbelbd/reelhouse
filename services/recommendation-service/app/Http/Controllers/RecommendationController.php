<?php

namespace App\Http\Controllers;

use App\Services\Recommender;
use Illuminate\Http\Request;

class RecommendationController extends Controller
{
    public function __construct(private Recommender $recommender) {}

    public function recommend(Request $request)
    {
        $data = $request->validate([
            'profile' => 'required|array',
            'profile.ratings' => 'present|array',
            'profile.watched' => 'present|array',
            'profile.favorite_genres' => 'present|array',
            'profile.prefer_genres' => 'nullable|array',
            'movies' => 'present|array',
            'movies.*.id' => 'required|integer',
            'movies.*.genres' => 'present|array',
            'movies.*.people' => 'present|array',
            'limit' => 'nullable|integer|min:1|max:50',
        ]);

        return ['results' => $this->recommender->recommend($data['profile'], $request->input('movies'), $data['limit'] ?? 12)];
    }

    public function similar(Request $request)
    {
        $data = $request->validate([
            'movie_id' => 'required|integer',
            'movies' => 'present|array',
            'movies.*.id' => 'required|integer',
            'limit' => 'nullable|integer|min:1|max:50',
        ]);

        return ['results' => $this->recommender->similar($data['movie_id'], $request->input('movies'), $data['limit'] ?? 8)];
    }
}
