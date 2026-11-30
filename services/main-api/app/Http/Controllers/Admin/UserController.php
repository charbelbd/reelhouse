<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\AdminAction;
use App\Models\User;
use Illuminate\Http\Request;

class UserController extends Controller
{
    public function index(Request $request)
    {
        return User::withCount(['reviews', 'followers', 'activities'])
            ->when($request->filled('q'), function ($q) use ($request) {
                $q->where(fn ($w) => $w->where('name', 'like', '%'.$request->q.'%')
                    ->orWhere('email', 'like', '%'.$request->q.'%')
                    ->orWhere('username', 'like', '%'.$request->q.'%'));
            })
            ->when($request->input('filter') === 'banned', fn ($q) => $q->where('is_banned', true))
            ->when($request->input('filter') === 'admins', fn ($q) => $q->where('role', 'admin'))
            ->when($request->input('filter') === 'active', fn ($q) => $q->where('is_banned', false))
            ->orderBy($this->sortColumn($request), $request->input('dir') === 'asc' ? 'asc' : 'desc')
            ->orderByDesc('id')
            ->paginate($this->perPage($request));
    }

    private function sortColumn(Request $request): string
    {
        return in_array($request->input('sort'), ['name', 'email', 'created_at', 'reviews_count', 'activities_count', 'followers_count'])
            ? $request->input('sort') : 'created_at';
    }

    private function perPage(Request $request): int
    {
        return min(100, max(5, (int) $request->input('per_page', 20)));
    }

    public function bulk(Request $request)
    {
        $data = $request->validate([
            'ids' => 'required|array|min:1|max:100',
            'ids.*' => 'integer',
            'action' => 'required|in:suspend,unsuspend,make_admin,make_member,delete',
        ]);

        $users = User::whereIn('id', $data['ids'])->where('id', '!=', $request->user()->id)->get();

        foreach ($users as $user) {
            match ($data['action']) {
                'suspend' => $user->forceFill(['is_banned' => true])->save(),
                'unsuspend' => $user->forceFill(['is_banned' => false])->save(),
                'make_admin' => $user->forceFill(['role' => 'admin'])->save(),
                'make_member' => $user->forceFill(['role' => 'user'])->save(),
                'delete' => $user->delete(),
            };
            if ($data['action'] === 'suspend') {
                $user->tokens()->delete();
            }
        }

        $labels = ['suspend' => 'Suspended', 'unsuspend' => 'Reactivated', 'make_admin' => 'Made admin:', 'make_member' => 'Made member:', 'delete' => 'Deleted'];
        $count = $users->count();
        if ($count) {
            AdminAction::record($request->user(), 'users.'.$data['action'], 'user', $count === 1 ? $users[0]->id : null,
                $labels[$data['action']].' '.($count === 1 ? $users[0]->name : $count.' users'));
        }

        $skipped = count($data['ids']) - $count;

        return response()->json([
            'message' => $count.' user'.($count === 1 ? '' : 's').' updated.'.($skipped ? ' Your own account was skipped.' : ''),
            'count' => $count,
        ]);
    }

    public function update(Request $request, $id)
    {
        $user = User::findOrFail($id);

        $data = $request->validate([
            'role' => 'sometimes|in:user,admin',
            'is_banned' => 'sometimes|boolean',
        ]);

        if ($user->id === $request->user()->id) {
            return response()->json(['message' => 'You cannot change your own account here.'], 422);
        }

        $user->fill($data)->save();

        if ($user->is_banned) {
            $user->tokens()->delete();
        }

        if (array_key_exists('is_banned', $data)) {
            AdminAction::record($request->user(), $user->is_banned ? 'users.suspend' : 'users.unsuspend', 'user', $user->id, ($user->is_banned ? 'Suspended ' : 'Reactivated ').$user->name);
        }
        if (array_key_exists('role', $data)) {
            AdminAction::record($request->user(), $user->role === 'admin' ? 'users.make_admin' : 'users.make_member', 'user', $user->id, ($user->role === 'admin' ? 'Made admin: ' : 'Made member: ').$user->name);
        }

        return response()->json(['message' => 'User updated !', 'user' => $user]);
    }

    public function destroy(Request $request, $id)
    {
        $user = User::findOrFail($id);

        if ($user->id === $request->user()->id) {
            return response()->json(['message' => 'You cannot delete your own account.'], 422);
        }

        $user->delete();
        AdminAction::record($request->user(), 'users.delete', 'user', $id, 'Deleted '.$user->name);

        return response()->json(['message' => 'User deleted.']);
    }
}
