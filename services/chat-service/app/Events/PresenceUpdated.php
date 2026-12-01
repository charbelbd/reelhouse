<?php

namespace App\Events;

use Illuminate\Broadcasting\PrivateChannel;
use Illuminate\Contracts\Broadcasting\ShouldBroadcastNow;

class PresenceUpdated implements ShouldBroadcastNow
{
    public function __construct(public string $room, public array $viewers) {}

    public function broadcastOn(): array
    {
        return [new PrivateChannel('room.'.$this->room)];
    }

    public function broadcastAs(): string
    {
        return 'presence.updated';
    }

    public function broadcastWith(): array
    {
        return ['count' => count($this->viewers), 'viewers' => $this->viewers];
    }
}
