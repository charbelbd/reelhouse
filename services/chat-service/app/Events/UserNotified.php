<?php

namespace App\Events;

use Illuminate\Broadcasting\PrivateChannel;
use Illuminate\Contracts\Broadcasting\ShouldBroadcastNow;

// A live notification for one user (not stored: only users online right now get it).
class UserNotified implements ShouldBroadcastNow
{
    public function __construct(public int $userId, public string $type, public string $message, public ?string $link = null) {}

    public function broadcastOn(): array
    {
        return [new PrivateChannel('user.'.$this->userId)];
    }

    public function broadcastAs(): string
    {
        return 'notification';
    }

    public function broadcastWith(): array
    {
        return ['type' => $this->type, 'message' => $this->message, 'link' => $this->link];
    }
}
