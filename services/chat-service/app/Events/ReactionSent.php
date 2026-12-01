<?php

namespace App\Events;

use Illuminate\Broadcasting\PrivateChannel;
use Illuminate\Contracts\Broadcasting\ShouldBroadcastNow;

class ReactionSent implements ShouldBroadcastNow
{
    public function __construct(public string $room, public string $emoji, public string $user) {}

    public function broadcastOn(): array
    {
        return [new PrivateChannel('room.'.$this->room)];
    }

    public function broadcastAs(): string
    {
        return 'reaction.sent';
    }
}
