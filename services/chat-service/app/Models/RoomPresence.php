<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class RoomPresence extends Model
{
    public $timestamps = false;

    protected $fillable = ['room', 'user_id', 'user_name', 'username', 'avatar_url', 'is_admin', 'last_seen_at'];

    protected function casts(): array
    {
        return ['last_seen_at' => 'datetime', 'is_admin' => 'boolean'];
    }

    public static function online(string $room)
    {
        return self::where('room', $room)
            ->where('last_seen_at', '>=', now()->subSeconds(45))
            ->orderBy('user_name')
            ->get(['user_id', 'user_name', 'username', 'avatar_url', 'is_admin']);
    }
}
