<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\AdminAction;
use App\Models\Review;
use Illuminate\Http\Request;

class ReviewController extends Controller
{
    public function index(Request $request)
    {
        $reviews = Review::with(['user:id,name,username,avatar_url,role', 'movie:id,title,poster_url'])
            ->when($request->input('filter') === 'hidden', fn ($q) => $q->where('is_hidden', true))
            ->when($request->input('filter') === 'flagged', fn ($q) => $q->where('flagged', true))
            ->when($request->input('filter') === 'negative', fn ($q) => $q->where('sentiment', 'negative'))
            ->when($request->input('filter') === 'visible', fn ($q) => $q->where('is_hidden', false))
            ->when(in_array($request->input('sentiment'), ['positive', 'neutral', 'negative']), fn ($q) => $q->where('sentiment', $request->sentiment))
            ->when($request->filled('q'), fn ($q) => $q->where(fn ($w) => $w->where('body', 'like', '%'.$request->q.'%')
                ->orWhereHas('movie', fn ($m) => $m->where('title', 'like', '%'.$request->q.'%'))
                ->orWhereHas('user', fn ($u) => $u->where('name', 'like', '%'.$request->q.'%'))))
            ->orderBy(in_array($request->input('sort'), ['created_at', 'rating']) ? $request->sort : 'created_at', $request->input('dir') === 'asc' ? 'asc' : 'desc')
            ->orderByDesc('id')
            ->paginate(min(100, max(5, (int) $request->input('per_page', 20))));

        $reviews->getCollection()->each->makeVisible(['flagged', 'flag_reason']);

        return $reviews;
    }

    public function update(Request $request, $id)
    {
        $data = $request->validate(['is_hidden' => 'required|boolean']);

        $review = Review::findOrFail($id);
        $review->is_hidden = $data['is_hidden'];
        $review->save();
        $review->load('movie:id,title', 'user:id,name,username,avatar_url,role');
        AdminAction::record($request->user(), $review->is_hidden ? 'reviews.hide' : 'reviews.show', 'review', $review->id,
            ($review->is_hidden ? 'Hid' : 'Restored').' a review by '.($review->user->name ?? 'a member').' on '.($review->movie->title ?? 'a film'));

        return response()->json(['message' => $review->is_hidden ? 'Review hidden.' : 'Review visible again.', 'review' => $review]);
    }

    // Keep a flagged review: the admin checked it and it follows the rules.
    public function approve(Request $request, $id)
    {
        $review = Review::with('movie:id,title', 'user:id,name,username,avatar_url,role')->findOrFail($id);
        $review->flagged = false;
        $review->flag_reason = null;
        $review->save();
        AdminAction::record($request->user(), 'reviews.approve', 'review', $review->id,
            'Approved a flagged review by '.($review->user->name ?? 'a member').' on '.($review->movie->title ?? 'a film'));

        return response()->json(['message' => 'Review approved.', 'review' => $review->makeVisible(['flagged', 'flag_reason'])]);
    }

    public function destroy(Request $request, $id)
    {
        $review = Review::with('movie:id,title', 'user:id,name,username,avatar_url,role')->findOrFail($id);
        $review->delete();
        AdminAction::record($request->user(), 'reviews.delete', 'review', $id, 'Deleted a review by '.($review->user->name ?? 'a member').' on '.($review->movie->title ?? 'a film'));

        return response()->json(['message' => 'Review deleted.']);
    }

    public function bulk(Request $request)
    {
        $data = $request->validate([
            'ids' => 'required|array|min:1|max:100',
            'ids.*' => 'integer',
            'action' => 'required|in:hide,show,delete,approve',
        ]);

        $query = Review::whereIn('id', $data['ids']);
        $count = match ($data['action']) {
            'delete' => $query->delete(),
            'approve' => $query->update(['flagged' => false, 'flag_reason' => null]),
            default => $query->update(['is_hidden' => $data['action'] === 'hide']),
        };

        $verb = ['hide' => 'Hid', 'show' => 'Restored', 'delete' => 'Deleted', 'approve' => 'Approved'][$data['action']];
        AdminAction::record($request->user(), 'reviews.'.$data['action'], 'review', null, $verb.' '.$count.' review'.($count === 1 ? '' : 's'));

        return response()->json(['message' => $count.' review'.($count === 1 ? '' : 's').' '.['Hid' => 'hidden', 'Restored' => 'restored', 'Deleted' => 'deleted', 'Approved' => 'approved'][$verb].'.', 'count' => $count]);
    }
}
