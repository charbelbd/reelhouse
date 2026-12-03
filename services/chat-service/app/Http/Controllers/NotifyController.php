<?php

namespace App\Http\Controllers;

use App\Events\UserNotified;
use Illuminate\Http\Request;

// Internal: only main-api calls this (the route is not under /api, so nginx never forwards it).
class NotifyController extends Controller
{
    public function __invoke(Request $request)
    {
        $secret = (string) config('reverb.apps.apps.0.secret');
        if ($secret === '' || ! hash_equals($secret, (string) $request->header('X-Internal-Key'))) {
            return response()->json(['message' => 'Forbidden.'], 403);
        }

        $data = $request->validate([
            'user_ids' => 'required|array|min:1|max:50',
            'user_ids.*' => 'integer',
            'type' => 'required|string|max:40',
            'message' => 'required|string|max:255',
            'link' => 'nullable|string|max:255',
        ]);

        foreach (array_unique($data['user_ids']) as $userId) {
            broadcast(new UserNotified((int) $userId, $data['type'], $data['message'], $data['link'] ?? null));
        }

        return response()->json(['sent' => count(array_unique($data['user_ids']))]);
    }
}
