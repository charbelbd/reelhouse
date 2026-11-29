<?php

namespace App\Http\Controllers;

use App\Models\Activity;
use App\Models\Movie;
use App\Models\WatchHistory;
use App\Models\WatchlistItem;
use Illuminate\Http\Request;

class WatchlistController extends Controller
{
    public function index(Request $request)
    {
        $query = WatchlistItem::with('movie.genres')->where('user_id', $request->user()->id);

        if ($request->input('filter') === 'watched') {
            $query->where('is_watched', true);
        } elseif ($request->input('filter') === 'to_watch') {
            $query->where('is_watched', false);
        }

        return $query->latest()->get();
    }

    public function store(Request $request, $movieId)
    {
        $movie = Movie::findOrFail($movieId);

        $item = WatchlistItem::firstOrCreate([
            'user_id' => $request->user()->id,
            'movie_id' => $movie->id,
        ]);

        return response()->json([
            'message' => 'Added to your watchlist !',
            'item' => $item->load('movie'),
        ], $item->wasRecentlyCreated ? 201 : 200);
    }

    public function destroy(Request $request, $movieId)
    {
        WatchlistItem::where('user_id', $request->user()->id)->where('movie_id', $movieId)->delete();

        return response()->json(['message' => 'Removed from your watchlist.']);
    }

    public function toggleWatched(Request $request, $movieId)
    {
        $user = $request->user();
        $movie = Movie::findOrFail($movieId);

        $item = WatchlistItem::firstOrCreate(['user_id' => $user->id, 'movie_id' => $movie->id]);
        $item->is_watched = ! $item->is_watched;
        $item->watched_at = $item->is_watched ? now() : null;
        $item->save();

        if ($item->is_watched) {
            WatchHistory::create([
                'user_id' => $user->id,
                'movie_id' => $movie->id,
                'source' => 'manual',
                'watched_at' => now(),
            ]);
            Activity::log($user, 'watched', ['movie_id' => $movie->id]);
        }

        return response()->json([
            'message' => $item->is_watched ? 'Marked as watched !' : 'Marked as not watched.',
            'item' => $item,
        ]);
    }

    public function history(Request $request)
    {
        return WatchHistory::with('movie:id,title,poster_url,release_date,runtime')
            ->where('user_id', $request->user()->id)
            ->latest('watched_at')
            ->paginate(30);
    }
}
