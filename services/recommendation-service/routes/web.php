<?php

use Illuminate\Support\Facades\Route;

Route::get('/', fn () => ['service' => 'Reelhouse recommendation service', 'endpoints' => ['POST /api/recommend', 'POST /api/similar']]);
