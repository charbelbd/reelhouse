<?php

use App\Http\Controllers\RecommendationController;
use Illuminate\Support\Facades\Route;

Route::get('/', fn () => ['service' => 'recommendation-service', 'status' => 'ok']);
Route::post('recommend', [RecommendationController::class, 'recommend']);
Route::post('similar', [RecommendationController::class, 'similar']);
