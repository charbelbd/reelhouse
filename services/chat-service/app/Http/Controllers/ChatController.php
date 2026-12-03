<?php

namespace App\Http\Controllers;

use App\Events\MessageDeleted;
use App\Events\MessageSent;
use App\Events\PresenceUpdated;
use App\Events\ReactionSent;
use App\Models\Message;
use App\Models\RoomPresence;
use App\Services\MainApi;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\RateLimiter;

class ChatController extends Controller
{
    public function __construct(private MainApi $mainApi) {}

    public function index(Request $request, string $room)
    {
        return Message::where('room', $room)
            ->when($request->filled('before_id'), fn ($q) => $q->where('id', '<', $request->before_id))
            ->latest('id')
            ->take(60)
            ->get()
            ->reverse()
            ->values();
    }

    public function store(Request $request, string $room)
    {
        $data = $request->validate(['body' => 'required|string|max:500']);
        $user = $request->attributes->get('chat_user');

        if ($this->mainApi->isReadOnly($request->bearerToken(), $room)) {
            return response()->json(['message' => 'This chat is closed.', 'read_only' => true], 423);
        }

        $key = 'chat:'.$user['id'];
        if (RateLimiter::tooManyAttempts($key, 15)) {
            return response()->json(['message' => 'Slow down a little!'], 429);
        }
        RateLimiter::hit($key, 30);

        $message = new Message;
        $message->room = $room;
        $message->user_id = $user['id'];
        $message->user_name = $user['name'];
        $message->username = $user['username'];
        $message->avatar_url = $user['avatar_url'] ?? null;
        $message->is_admin = (bool) ($user['is_admin'] ?? false);
        $message->body = trim($data['body']);
        $message->save();

        broadcast(new MessageSent($message));

        return response()->json($message, 201);
    }

    public function destroy(Request $request, $id)
    {
        $message = Message::findOrFail($id);
        $user = $request->attributes->get('chat_user');

        if ($message->user_id !== $user['id'] && ! ($user['is_admin'] ?? false)) {
            return response()->json(['message' => 'You can only delete your own messages.'], 403);
        }

        $message->delete();
        broadcast(new MessageDeleted($message->room, $message->id));

        return response()->json(['message' => 'Message deleted.']);
    }

    public function heartbeat(Request $request, string $room)
    {
        $user = $request->attributes->get('chat_user');
        $before = RoomPresence::online($room)->pluck('user_id')->sort()->values()->all();

        RoomPresence::updateOrCreate(
            ['room' => $room, 'user_id' => $user['id']],
            [
                'user_name' => $user['name'],
                'username' => $user['username'],
                'avatar_url' => $user['avatar_url'] ?? null,
                'is_admin' => (bool) ($user['is_admin'] ?? false),
                'last_seen_at' => now(),
            ]
        );

        $viewers = RoomPresence::online($room);

        if ($viewers->pluck('user_id')->sort()->values()->all() !== $before) {
            broadcast(new PresenceUpdated($room, $viewers->toArray()));
        }

        return ['count' => $viewers->count(), 'viewers' => $viewers];
    }

    public function leave(Request $request, string $room)
    {
        $user = $request->attributes->get('chat_user');
        RoomPresence::where('room', $room)->where('user_id', $user['id'])->delete();
        broadcast(new PresenceUpdated($room, RoomPresence::online($room)->toArray()));

        return response()->json(['message' => 'Left the room.']);
    }

    public function viewers(string $room)
    {
        $viewers = RoomPresence::online($room);

        return ['count' => $viewers->count(), 'viewers' => $viewers];
    }

    public function react(Request $request, string $room)
    {
        $data = $request->validate(['emoji' => 'required|in:👏,😂,😮,😢,❤️,🔥,🍿,😱']);
        $user = $request->attributes->get('chat_user');

        if ($this->mainApi->isReadOnly($request->bearerToken(), $room)) {
            return response()->json(['message' => 'This chat is closed.', 'read_only' => true], 423);
        }

        $key = 'react:'.$user['id'];
        if (RateLimiter::tooManyAttempts($key, 10)) {
            return response()->json(['message' => 'Too many reactions.'], 429);
        }
        RateLimiter::hit($key, 10);

        broadcast(new ReactionSent($room, $data['emoji'], $user['name']));

        return response()->json(['message' => 'ok']);
    }
}
