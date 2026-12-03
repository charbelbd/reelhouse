<?php

namespace App\Services;

use Illuminate\Support\Facades\Http;
use Throwable;

// Sends live notifications through the chat service (WebSockets). Nothing is stored:
// only users who are online get them. Never fails the request that triggered it.
class Notifier
{
    public function send(array $userIds, string $type, string $message, ?string $link = null): void
    {
        $userIds = array_values(array_unique(array_map('intval', $userIds)));
        if (! $userIds) {
            return;
        }

        try {
            Http::timeout(2)->acceptJson()
                ->withHeaders(['X-Internal-Key' => (string) config('services.microservices.chat_secret')])
                ->post(config('services.microservices.chat').'/internal/notify', [
                    'user_ids' => $userIds,
                    'type' => $type,
                    'message' => $message,
                    'link' => $link,
                ]);
        } catch (Throwable $e) {
            report($e);
        }
    }
}
