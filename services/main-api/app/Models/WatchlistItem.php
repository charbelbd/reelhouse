<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class WatchlistItem extends Model
{
    protected $fillable = ['user_id', 'movie_id', 'is_watched', 'watched_at'];

    protected function casts(): array
    {
        return [
            'is_watched' => 'boolean',
            'watched_at' => 'datetime',
        ];
    }

    public function movie()
    {
        return $this->belongsTo(Movie::class);
    }

    public function user()
    {
        return $this->belongsTo(User::class);
    }
}
