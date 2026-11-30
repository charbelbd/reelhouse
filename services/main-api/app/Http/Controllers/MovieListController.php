<?php

namespace App\Http\Controllers;

use App\Models\Activity;
use App\Models\Movie;
use App\Models\MovieList;
use Illuminate\Http\Request;

class MovieListController extends Controller
{
    public function index(Request $request)
    {
        return MovieList::with(['user:id,name,username,avatar_url,role', 'movies:id,title,poster_url'])
            ->withCount('movies')
            ->where('is_public', true)
            ->whereHas('user', fn ($q) => $q->where('show_lists', true))
            ->when($request->filled('q'), fn ($q) => $q->where('title', 'like', '%'.$request->q.'%'))
            ->has('movies')
            ->latest()
            ->paginate(18);
    }

    public function mine(Request $request)
    {
        return $request->user()->movieLists()
            ->with('movies:id,title,poster_url')
            ->withCount('movies')
            ->latest()
            ->get();
    }

    public function store(Request $request)
    {
        $data = $request->validate([
            'title' => 'required|string|max:120',
            'description' => 'nullable|string|max:1000',
            'is_public' => 'required|boolean',
            'movie_ids' => 'nullable|array',
            'movie_ids.*' => 'integer|exists:movies,id',
        ]);

        $list = new MovieList;
        $list->user_id = $request->user()->id;
        $list->title = $data['title'];
        $list->description = $data['description'] ?? null;
        $list->is_public = $data['is_public'];
        $list->save();

        if (! empty($data['movie_ids'])) {
            $list->movies()->sync($data['movie_ids']);
        }

        if ($list->is_public) {
            Activity::log($request->user(), 'created_list', ['movie_list_id' => $list->id]);
        }

        return response()->json(['message' => 'List created !', 'list' => $list->load('movies')], 201);
    }

    public function show(Request $request, $id)
    {
        $list = MovieList::with(['user:id,name,username,avatar_url,role,show_lists', 'movies.genres'])
            ->withCount('movies')
            ->findOrFail($id);

        $viewer = $request->user('sanctum');
        $isOwner = $viewer && $viewer->id === $list->user_id;

        if (! $isOwner && (! $list->is_public || ! $list->user->show_lists)) {
            return response()->json(['message' => 'This list is private.'], 403);
        }

        return array_merge($list->toArray(), ['is_owner' => $isOwner]);
    }

    public function update(Request $request, $id)
    {
        $list = $this->ownedList($request, $id);

        $data = $request->validate([
            'title' => 'required|string|max:120',
            'description' => 'nullable|string|max:1000',
            'is_public' => 'required|boolean',
        ]);

        $list->fill($data)->save();

        return response()->json(['message' => 'List updated !', 'list' => $list]);
    }

    public function destroy(Request $request, $id)
    {
        $this->ownedList($request, $id)->delete();

        return response()->json(['message' => 'List deleted.']);
    }

    public function addMovie(Request $request, $id, $movieId)
    {
        $list = $this->ownedList($request, $id);
        Movie::findOrFail($movieId);

        $list->movies()->syncWithoutDetaching([$movieId]);

        return response()->json(['message' => 'Movie added to "'.$list->title.'" !']);
    }

    public function removeMovie(Request $request, $id, $movieId)
    {
        $list = $this->ownedList($request, $id);
        $list->movies()->detach($movieId);

        return response()->json(['message' => 'Movie removed from the list.']);
    }

    private function ownedList(Request $request, $id): MovieList
    {
        $list = MovieList::findOrFail($id);
        abort_if($list->user_id !== $request->user()->id, 403, 'This is not your list.');

        return $list;
    }
}
