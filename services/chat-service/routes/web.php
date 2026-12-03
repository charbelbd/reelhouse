<?php

use Illuminate\Support\Facades\Route;

Route::get('/', fn () => ['service' => 'Reelhouse chat service', 'websocket' => 'Laravel Reverb']);

// Internal, called by main-api only: not under /api, so nginx never forwards it. No CSRF (not a browser form).
Route::post('/internal/notify', \App\Http\Controllers\NotifyController::class)
    ->withoutMiddleware(\Illuminate\Foundation\Http\Middleware\ValidateCsrfToken::class);
