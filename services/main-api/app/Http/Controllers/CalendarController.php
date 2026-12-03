<?php

namespace App\Http\Controllers;

use App\Models\Movie;
use App\Models\MovieNight;
use App\Models\Screening;
use App\Services\CalendarService;
use App\Services\TmdbService;
use Carbon\Carbon;
use Illuminate\Http\Request;
use RuntimeException;

class CalendarController extends Controller
{
    public function __construct(private CalendarService $calendar) {}

    public function screening(Request $request, $id)
    {
        $s = Screening::with(['movie', 'movieNight'])->findOrFail($id);
        if ($s->movie_night_id && ! $s->movieNight->isParticipant($request->user())) {
            abort(403);
        }

        $url = config('services.frontend_url').'/screenings/'.$s->id;
        $ics = $this->calendar->event(
            'screening-'.$s->id,
            'Live screening: '.$s->movie->title,
            $s->starts_at,
            $s->ends_at,
            "Watch together on Reelhouse with live chat.\n".$url,
            $url
        );

        return $this->download($ics, 'screening-'.$s->id.'.ics');
    }

    public function movieNight(Request $request, $id)
    {
        $night = MovieNight::with('winner')->findOrFail($id);
        abort_unless($night->canView($request->user()), 403);
        abort_if($night->isOver(), 422, 'This movie night has ended.');

        $description = $night->description ?? '';
        if ($night->winner) {
            $description .= "\nMovie: ".$night->winner->title;
        }
        if ($night->meeting_link) {
            $description .= "\nJoin: ".$night->meeting_link;
        }

        $ics = $this->calendar->event(
            'night-'.$night->id,
            'Movie night: '.$night->title,
            $night->scheduled_at,
            $night->scheduled_at->copy()->addMinutes(($night->winner->runtime ?? 120) + 30),
            trim($description),
            $night->location ?: $night->meeting_link
        );

        return $this->download($ics, 'movie-night-'.$night->id.'.ics');
    }

    public function movieRelease($id)
    {
        $movie = Movie::findOrFail($id);
        abort_unless($movie->release_date, 422, 'This movie has no release date.');

        $ics = $this->calendar->event('release-'.$movie->id, $movie->title.' – release day', Carbon::parse($movie->release_date), Carbon::parse($movie->release_date), $movie->overview, null, true);

        return $this->download($ics, \Illuminate\Support\Str::slug($movie->title).'-release.ics');
    }

    public function tmdbRelease($tmdbId, TmdbService $tmdb)
    {
        try {
            $m = $tmdb->details((int) $tmdbId);
        } catch (RuntimeException $e) {
            return response()->json(['message' => $e->getMessage()], 503);
        }
        abort_unless($m['release_date'], 422, 'This movie has no release date.');

        $ics = $this->calendar->event('tmdb-'.$tmdbId, $m['title'].' – release day', Carbon::parse($m['release_date']), Carbon::parse($m['release_date']), $m['overview'], null, true);

        return $this->download($ics, 'release-'.$tmdbId.'.ics');
    }

    private function download(string $ics, string $filename)
    {
        return response($ics, 200, [
            'Content-Type' => 'text/calendar; charset=utf-8',
            'Content-Disposition' => 'attachment; filename="'.$filename.'"',
        ]);
    }
}
