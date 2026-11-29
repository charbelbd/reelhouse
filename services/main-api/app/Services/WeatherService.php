<?php

namespace App\Services;

use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Http;
use Throwable;

class WeatherService
{
    public const MOODS = [
        'rainy' => ['label' => 'Rainy day', 'genres' => ['drama', 'romance', 'mystery'], 'tip' => 'Stay in with something heartfelt or mysterious.'],
        'stormy' => ['label' => 'Stormy', 'genres' => ['thriller', 'horror', 'mystery'], 'tip' => 'Thunder outside? Perfect for a thriller.'],
        'snowy' => ['label' => 'Snowy', 'genres' => ['family', 'animation', 'fantasy'], 'tip' => 'Cozy blanket, warm drink, family classics.'],
        'cold' => ['label' => 'Cold', 'genres' => ['drama', 'family', 'animation'], 'tip' => 'Warm up with a comforting story.'],
        'cloudy' => ['label' => 'Cloudy', 'genres' => ['mystery', 'crime', 'drama'], 'tip' => 'Grey skies suit a good mystery.'],
        'hot' => ['label' => 'Hot', 'genres' => ['action', 'adventure', 'science-fiction'], 'tip' => 'Too hot outside? Big adventure inside.'],
        'clear' => ['label' => 'Clear skies', 'genres' => ['comedy', 'adventure', 'romance'], 'tip' => 'Light and fun picks for a bright day.'],
    ];

    public function current(float $lat, float $lon): ?array
    {
        $key = 'weather:'.round($lat, 2).':'.round($lon, 2);

        try {
            return Cache::remember($key, now()->addMinutes(20), function () use ($lat, $lon) {
                $response = Http::timeout(6)->get('https://api.open-meteo.com/v1/forecast', [
                    'latitude' => $lat,
                    'longitude' => $lon,
                    'current' => 'temperature_2m,weather_code,is_day',
                ]);
                if ($response->failed()) {
                    throw new \RuntimeException('weather failed');
                }

                return [
                    'temperature' => $response->json('current.temperature_2m'),
                    'code' => $response->json('current.weather_code'),
                    'is_day' => (bool) $response->json('current.is_day'),
                ];
            });
        } catch (Throwable $e) {
            return null;
        }
    }

    public function moodFor(?int $code, ?float $temperature): string
    {
        if ($code === null) {
            return 'clear';
        }
        if ($code >= 95) {
            return 'stormy';
        }
        if (in_array($code, [71, 73, 75, 77, 85, 86])) {
            return 'snowy';
        }
        if (($code >= 51 && $code <= 67) || ($code >= 80 && $code <= 82)) {
            return 'rainy';
        }
        if ($temperature !== null && $temperature <= 8) {
            return 'cold';
        }
        if ($temperature !== null && $temperature >= 30) {
            return 'hot';
        }
        if (in_array($code, [2, 3, 45, 48])) {
            return 'cloudy';
        }

        return 'clear';
    }
}
