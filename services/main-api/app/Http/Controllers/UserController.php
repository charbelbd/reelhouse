<?php

namespace App\Http\Controllers;

use App\Models\Activity;
use App\Models\User;
use Illuminate\Http\Request;

class UserController extends Controller
{
    private const ACTIVITY_USER = 'user:id,name,username,avatar_url,role,show_reviews,show_ratings,show_lists,show_watch_activity,show_follows';

    public function search(Request $request)
    {
        $me = $request->user();

        return User::select('id', 'name', 'username', 'avatar_url', 'role', 'bio')
            ->where('is_banned', false)
            ->when($request->filled('q'), function ($q) use ($request) {
                $q->where(fn ($w) => $w->where('name', 'like', '%'.$request->q.'%')
                    ->orWhere('username', 'like', '%'.$request->q.'%'));
            })
            ->where('id', '!=', $me->id)
            ->withCount('followers')
            ->orderByDesc('followers_count')
            ->take(20)
            ->get()
            ->map(fn ($u) => array_merge($u->toArray(), ['is_following' => $me->isFollowing($u)]));
    }

    public function show(Request $request, $username)
    {
        $user = User::where('username', $username)->with('favoriteGenres')->firstOrFail();
        $viewer = $request->user('sanctum');
        $isMe = $viewer && $viewer->id === $user->id;

        $profile = [
            'id' => $user->id,
            'name' => $user->name,
            'username' => $user->username,
            'avatar_url' => $user->avatar_url,
            'bio' => $user->bio,
            'role' => $user->role,
            'joined_at' => $user->created_at,
            'favorite_genres' => $user->favoriteGenres,
            'is_me' => $isMe,
            'is_following' => $viewer ? $viewer->isFollowing($user) : false,
            'followers_count' => $user->followers()->count(),
            'following_count' => $user->following()->count(),
            'privacy' => $user->only(['show_reviews', 'show_ratings', 'show_lists', 'show_watch_activity', 'show_follows']),
            'stats' => [
                'reviews' => ($isMe || $user->show_reviews)
                    ? $user->reviews()->where('is_hidden', false)->count() : null,
                'watched' => ($isMe || $user->show_watch_activity)
                    ? $user->watchHistories()->distinct('movie_id')->count('movie_id') : null,
                'lists' => ($isMe || $user->show_lists)
                    ? $user->movieLists()->where('is_public', true)->count() : null,
            ],
        ];

        $profile['reviews'] = ($isMe || $user->show_reviews)
            ? $user->reviews()->where('is_hidden', false)->with('movie:id,title,poster_url,release_date')->latest()->take(12)->get()
            : null;

        if (! $isMe && ! $user->show_ratings && $profile['reviews'] !== null) {
            $profile['reviews']->each(fn ($review) => $review->makeHidden('rating'));
        }

        $profile['lists'] = ($isMe || $user->show_lists)
            ? $user->movieLists()->when(! $isMe, fn ($q) => $q->where('is_public', true))
                ->with('movies:id,title,poster_url')->withCount('movies')->latest()->get()
            : null;

        $profile['recently_watched'] = ($isMe || $user->show_watch_activity)
            ? $user->watchHistories()->with('movie:id,title,poster_url')->latest('watched_at')->take(10)->get()
            : null;

        $profile['activity'] = $this->visibleActivities(
            $user->activities()->with([self::ACTIVITY_USER, 'movie:id,title,poster_url', 'movieList:id,title,is_public', 'targetUser:id,name,username'])->latest()->take(30)->get(),
            $isMe
        )->take(15)->values();

        return $profile;
    }

    public function followers(Request $request, $id)
    {
        $user = User::findOrFail($id);
        $this->checkFollowsVisible($request, $user);

        return $user->followers()->select('users.id', 'name', 'username', 'avatar_url')->get();
    }

    public function following(Request $request, $id)
    {
        $user = User::findOrFail($id);
        $this->checkFollowsVisible($request, $user);

        return $user->following()->select('users.id', 'name', 'username', 'avatar_url')->get();
    }

    public function follow(Request $request, $id)
    {
        $me = $request->user();
        $user = User::findOrFail($id);

        if ($me->id === $user->id) {
            return response()->json(['message' => 'You cannot follow yourself.'], 422);
        }

        if (! $me->isFollowing($user)) {
            $me->following()->attach($user->id);
            Activity::log($me, 'followed', ['target_user_id' => $user->id]);
        }

        return response()->json(['message' => 'You are now following '.$user->name.' !']);
    }

    public function unfollow(Request $request, $id)
    {
        $request->user()->following()->detach($id);

        return response()->json(['message' => 'Unfollowed.']);
    }

    public function feed(Request $request)
    {
        $me = $request->user();
        $followingIds = $me->following()->pluck('users.id');

        $activities = Activity::with([
            self::ACTIVITY_USER,
            'movie:id,title,poster_url,release_date',
            'movieList:id,title,is_public',
            'targetUser:id,name,username',
        ])
            ->whereIn('user_id', $followingIds)
            ->latest()
            ->take(80)
            ->get();

        $visible = $this->visibleActivities($activities, false)->take(40)->values();

        $reviewIds = $visible->where('type', 'reviewed');
        $reviews = \App\Models\Review::whereIn('user_id', $reviewIds->pluck('user_id'))
            ->whereIn('movie_id', $reviewIds->pluck('movie_id'))->where('is_hidden', false)->get()
            ->keyBy(fn ($r) => $r->user_id.'-'.$r->movie_id);

        $visible->each(function ($a) use ($reviews) {
            if ($a->type === 'reviewed') {
                $review = $reviews[$a->user_id.'-'.$a->movie_id] ?? null;
                if ($review && ! $a->user->show_ratings) {
                    $review->makeHidden('rating');
                }
                $a->setAttribute('review', $review);
            }
        });

        $suggestions = User::select('id', 'name', 'username', 'avatar_url', 'role', 'bio')
            ->where('id', '!=', $me->id)->whereNotIn('id', $followingIds)->where('is_banned', false)
            ->withCount('activities')->orderByDesc('activities_count')->take(6)->get();

        return ['activities' => $visible, 'suggestions' => $suggestions];
    }

    private function visibleActivities($activities, bool $isOwner)
    {
        return $activities->filter(function ($a) use ($isOwner) {
            if ($isOwner) {
                return true;
            }
            $flag = Activity::privacyFlagFor($a->type);
            if ($flag && ! $a->user->{$flag}) {
                return false;
            }
            if ($a->type === 'created_list' && $a->movieList && ! $a->movieList->is_public) {
                return false;
            }

            return true;
        })->map(function ($a) use ($isOwner) {
            if (! $isOwner && ! $a->user->show_ratings && is_array($a->meta)) {
                $meta = $a->meta;
                unset($meta['rating']);
                $a->meta = $meta;
            }

            return $a;
        });
    }

    private function checkFollowsVisible(Request $request, User $user): void
    {
        $viewer = $request->user('sanctum');
        abort_if(! $user->show_follows && (! $viewer || $viewer->id !== $user->id), 403, 'This user keeps their followers private.');
    }
}
