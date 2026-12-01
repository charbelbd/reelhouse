<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Activity;
use App\Models\AdminAction;
use Illuminate\Http\Request;

class ActivityController extends Controller
{
    public function index(Request $request)
    {
        $q = $request->input('q');

        if ($request->input('log') === 'admins') {
            return AdminAction::with('user:id,name,username,avatar_url,role')
                ->when($q, fn ($w) => $w->where('summary', 'like', '%'.$q.'%'))
                ->when($request->filled('type'), fn ($w) => $w->where('action', 'like', $request->type.'.%'))
                ->latest()->paginate(25);
        }

        return Activity::with(['user:id,name,username,avatar_url,role', 'movie:id,title', 'movieList:id,title', 'targetUser:id,name,username'])
            ->when($request->filled('type'), fn ($w) => $w->where('type', $request->type))
            ->when($q, fn ($w) => $w->whereHas('user', fn ($u) => $u->where('name', 'like', '%'.$q.'%')->orWhere('username', 'like', '%'.$q.'%')))
            ->latest()->paginate(25);
    }
}
