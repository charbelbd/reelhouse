<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\AdminAction;
use App\Models\Movie;
use App\Models\Screening;
use Illuminate\Http\Request;

class ScreeningController extends Controller
{
    public function index(Request $request)
    {
        return Screening::with('movie:id,title,poster_url,video_duration,runtime,video_path')
            ->whereNull('movie_night_id')
            ->when($request->input('filter') === 'upcoming', fn ($q) => $q->where('starts_at', '>', now()))
            ->when($request->input('filter') === 'past', fn ($q) => $q->where('starts_at', '<=', now()))
            ->when(! in_array($request->input('filter'), ['all', 'upcoming', 'past']), fn ($q) => $q->where('starts_at', '>', now()->subDay()))
            ->when($request->filled('q'), fn ($q) => $q->where(fn ($w) => $w->where('title', 'like', '%'.$request->q.'%')
                ->orWhereHas('movie', fn ($m) => $m->where('title', 'like', '%'.$request->q.'%'))))
            ->orderBy('starts_at', $request->input('dir') === 'asc' ? 'asc' : 'desc')
            ->get();
    }

    public function store(Request $request)
    {
        $data = $this->validateScreening($request);

        $movie = Movie::findOrFail($data['movie_id']);
        if (! $movie->has_video) {
            return response()->json(['message' => 'Upload a video for this movie before scheduling it.', 'errors' => ['movie_id' => ['This movie has no video.']]], 422);
        }

        $screening = new Screening;
        $screening->movie_id = $movie->id;
        $screening->title = $data['title'] ?? null;
        $screening->starts_at = $data['starts_at'];
        $screening->created_by = $request->user()->id;
        $screening->save();
        AdminAction::record($request->user(), 'screenings.create', 'screening', $screening->id, 'Scheduled '.$movie->title.' for '.$screening->starts_at->format('M j, H:i'));

        return response()->json(['message' => 'Screening scheduled !', 'screening' => $screening->load('movie')], 201);
    }

    public function update(Request $request, $id)
    {
        $screening = Screening::findOrFail($id);
        $data = $this->validateScreening($request);

        $movie = Movie::findOrFail($data['movie_id']);
        if (! $movie->has_video) {
            return response()->json(['message' => 'This movie has no video.', 'errors' => ['movie_id' => ['This movie has no video.']]], 422);
        }

        $screening->fill($data)->save();
        AdminAction::record($request->user(), 'screenings.update', 'screening', $screening->id, 'Rescheduled '.$movie->title.' to '.$screening->starts_at->format('M j, H:i'));

        return response()->json(['message' => 'Screening updated !', 'screening' => $screening->load('movie')]);
    }

    public function destroy(Request $request, $id)
    {
        $screening = Screening::with('movie:id,title')->findOrFail($id);
        $screening->delete();
        AdminAction::record($request->user(), 'screenings.cancel', 'screening', $id, 'Cancelled the screening of '.($screening->movie->title ?? 'a film'));

        return response()->json(['message' => 'Screening cancelled.']);
    }

    public function bulk(Request $request)
    {
        $data = $request->validate([
            'ids' => 'required|array|min:1|max:100',
            'ids.*' => 'integer',
            'action' => 'required|in:cancel',
        ]);

        $screenings = Screening::with('movie:id,title')->whereIn('id', $data['ids'])->whereNull('movie_night_id')->get();

        foreach ($screenings as $screening) {
            $screening->delete();
            AdminAction::record($request->user(), 'screenings.cancel', 'screening', $screening->id, 'Cancelled the screening of '.($screening->movie->title ?? 'a film'));
        }

        $count = $screenings->count();

        return response()->json(['message' => $count.' screening'.($count === 1 ? '' : 's').' cancelled.', 'count' => $count]);
    }

    private function validateScreening(Request $request): array
    {
        return $request->validate([
            'movie_id' => 'required|integer|exists:movies,id',
            'title' => 'nullable|string|max:150',
            'starts_at' => 'required|date',
        ]);
    }
}
