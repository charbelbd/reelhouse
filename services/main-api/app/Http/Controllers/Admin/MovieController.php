<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\AdminAction;
use App\Models\Genre;
use App\Models\Movie;
use App\Models\Person;
use App\Services\TmdbService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use RuntimeException;

class MovieController extends Controller
{
    public function index(Request $request)
    {
        return Movie::with(['genres', 'directors'])
            ->withCount(['reviews', 'watchHistories', 'screenings'])
            ->when($request->filled('q'), fn ($q) => $q->where('title', 'like', '%'.$request->q.'%'))
            ->when($request->input('filter') === 'video', fn ($q) => $q->whereNotNull('video_path'))
            ->when($request->input('filter') === 'no_video', fn ($q) => $q->whereNull('video_path'))
            ->when($request->filled('genre'), fn ($q) => $q->whereHas('genres', fn ($g) => $g->where('genres.id', $request->genre)))
            ->orderBy(in_array($request->input('sort'), ['title', 'created_at', 'release_date', 'watch_histories_count', 'reviews_count', 'screenings_count'])
                ? $request->sort : 'created_at', $request->input('dir') === 'asc' ? 'asc' : 'desc')
            ->orderByDesc('id')
            ->paginate(min(100, max(5, (int) $request->input('per_page', 20))));
    }

    public function show($id)
    {
        $movie = Movie::with(['genres', 'cast', 'directors'])->findOrFail($id);

        return array_merge($movie->toArray(), ['video_path' => $movie->video_path]);
    }

    public function store(Request $request)
    {
        $data = $this->validateMovie($request, true);

        $movie = new Movie;
        $this->fillMovie($movie, $data, $request);
        $movie->save();
        $this->syncRelations($movie, $data);
        AdminAction::record($request->user(), 'movies.create', 'movie', $movie->id, 'Added the film '.$movie->title);

        return response()->json(['message' => 'Movie created !', 'movie' => $movie->load(['genres', 'cast', 'directors'])], 201);
    }

    public function update(Request $request, $id)
    {
        $movie = Movie::findOrFail($id);
        $data = $this->validateMovie($request, false);

        $this->fillMovie($movie, $data, $request);
        $movie->save();
        $this->syncRelations($movie, $data);
        AdminAction::record($request->user(), 'movies.update', 'movie', $movie->id, 'Edited the film '.$movie->title);

        return response()->json(['message' => 'Movie updated !', 'movie' => $movie->load(['genres', 'cast', 'directors'])]);
    }

    public function destroy(Request $request, $id)
    {
        $movie = Movie::findOrFail($id);
        $movie->delete();
        AdminAction::record($request->user(), 'movies.delete', 'movie', $id, 'Deleted the film '.$movie->title);

        return response()->json(['message' => 'Movie deleted.']);
    }

    public function removeVideo($id)
    {
        $movie = Movie::findOrFail($id);
        if ($movie->video_path) {
            Storage::disk('public')->delete($movie->video_path);
        }
        $movie->video_path = null;
        $movie->video_duration = null;
        $movie->save();

        return response()->json(['message' => 'Video removed.']);
    }

    public function bulk(Request $request)
    {
        $data = $request->validate([
            'ids' => 'required|array|min:1|max:100',
            'ids.*' => 'integer',
            'action' => 'required|in:delete',
        ]);

        $movies = Movie::whereIn('id', $data['ids'])->get();
        foreach ($movies as $movie) {
            $movie->delete();
        }
        $count = $movies->count();
        AdminAction::record($request->user(), 'movies.delete', 'movie', null, 'Deleted '.($count === 1 ? 'the film '.$movies[0]->title : $count.' films'));

        return response()->json(['message' => $count.' film'.($count === 1 ? '' : 's').' deleted.', 'count' => $count]);
    }

    public function import($tmdbId, TmdbService $tmdb)
    {
        try {
            $movie = $tmdb->import((int) $tmdbId);
        } catch (RuntimeException $e) {
            return response()->json(['message' => $e->getMessage()], 503);
        }

        return response()->json(['message' => '"'.$movie->title.'" imported from TMDB !', 'movie' => $movie], 201);
    }

    private function validateMovie(Request $request, bool $creating): array
    {
        return $request->validate([
            'title' => ($creating ? 'required' : 'sometimes').'|string|max:200',
            'overview' => 'nullable|string|max:5000',
            'release_date' => 'nullable|date',
            'runtime' => 'nullable|integer|min:1|max:1000',
            'tmdb_rating' => 'nullable|numeric|min:0|max:10',
            'language' => 'nullable|string|max:10',
            'trailer_key' => 'nullable|string|max:50',
            'poster_url' => 'nullable|url|max:500',
            'backdrop_url' => 'nullable|url|max:500',
            'poster' => 'nullable|image|max:5120',
            'backdrop' => 'nullable|image|max:8192',
            'remove_backdrop' => 'nullable|boolean',
            'video' => 'nullable|file|mimetypes:video/mp4,video/webm,video/ogg,video/quicktime|max:512000',
            'video_duration' => 'nullable|integer|min:1',
            'genre_ids' => 'nullable|array',
            'genre_ids.*' => 'integer|exists:genres,id',
            'directors' => 'nullable|string|max:500',
            'cast' => 'nullable|string|max:2000',
        ]);
    }

    private function fillMovie(Movie $movie, array $data, Request $request): void
    {
        $movie->fill(collect($data)->only([
            'title', 'overview', 'release_date', 'runtime', 'tmdb_rating', 'language',
            'trailer_key', 'poster_url', 'backdrop_url',
        ])->all());

        if ($request->hasFile('poster')) {
            $path = $request->file('poster')->store('posters', 'public');
            $movie->poster_url = '/media/'.$path;
        }

        if ($request->hasFile('backdrop') || $request->boolean('remove_backdrop')) {
            if ($movie->backdrop_url && str_starts_with($movie->backdrop_url, '/media/')) {
                Storage::disk('public')->delete(substr($movie->backdrop_url, 7));
            }
            $movie->backdrop_url = $request->hasFile('backdrop')
                ? '/media/'.$request->file('backdrop')->store('backdrops', 'public')
                : null;
        }

        if ($request->hasFile('video')) {
            if ($movie->video_path) {
                Storage::disk('public')->delete($movie->video_path);
            }
            $movie->video_path = $request->file('video')->store('videos', 'public');
            $movie->video_duration = $data['video_duration'] ?? ($movie->runtime ? $movie->runtime * 60 : null);
        } elseif (! empty($data['video_duration'])) {
            $movie->video_duration = $data['video_duration'];
        }
    }

    private function syncRelations(Movie $movie, array $data): void
    {
        if (array_key_exists('genre_ids', $data)) {
            $movie->genres()->sync($data['genre_ids'] ?? []);
        }

        foreach (['directors' => 'director', 'cast' => 'cast'] as $field => $role) {
            if (! array_key_exists($field, $data)) {
                continue;
            }
            $movie->people()->wherePivot('role', $role)->detach();
            $names = collect(explode(',', $data[$field] ?? ''))->map(fn ($n) => trim($n))->filter()->unique()->values();
            foreach ($names as $i => $name) {
                $person = Person::firstOrCreate(['name' => $name]);
                $movie->people()->attach($person->id, ['role' => $role, 'order' => $i]);
            }
        }
    }
}
