<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Review extends Model
{
    protected $fillable = ['user_id', 'movie_id', 'rating', 'body', 'sentiment', 'sentiment_score', 'flagged', 'flag_reason', 'is_hidden'];

    // Moderation details are only for admins (see Admin\ReviewController).
    protected $hidden = ['flagged', 'flag_reason'];

    protected function casts(): array
    {
        return [
            'is_hidden' => 'boolean',
            'rating' => 'integer',
            'sentiment_score' => 'float',
            'flagged' => 'boolean',
        ];
    }

    public function user()
    {
        return $this->belongsTo(User::class);
    }

    public function movie()
    {
        return $this->belongsTo(Movie::class);
    }
}
