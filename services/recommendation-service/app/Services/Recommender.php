<?php

namespace App\Services;

class Recommender
{
    public function recommend(array $profile, array $movies, int $limit = 12): array
    {
        $byId = collect($movies)->keyBy('id');
        $genreWeights = [];
        $peopleWeights = [];

        $add = function (array $movie, float $weight) use (&$genreWeights, &$peopleWeights) {
            foreach ($movie['genres'] as $g) {
                $genreWeights[$g] = ($genreWeights[$g] ?? 0) + $weight;
            }
            foreach ($movie['people'] as $p) {
                $peopleWeights[$p] = ($peopleWeights[$p] ?? 0) + $weight * 0.6;
            }
        };

        foreach ($profile['ratings'] ?? [] as $r) {
            if (isset($byId[$r['movie_id']])) {
                $add($byId[$r['movie_id']], ($r['rating'] - 3));
            }
        }
        foreach ($profile['watched'] ?? [] as $id) {
            if (isset($byId[$id])) {
                $add($byId[$id], 1);
            }
        }
        foreach ($profile['favorite_genres'] ?? [] as $g) {
            $genreWeights[$g] = ($genreWeights[$g] ?? 0) + 2;
        }

        $seen = collect($profile['watched'] ?? [])->merge(collect($profile['ratings'] ?? [])->pluck('movie_id'))->unique()->all();
        $prefer = $profile['prefer_genres'] ?? [];
        $maxPopularity = max(1, collect($movies)->max('popularity') ?? 1);

        $results = [];
        foreach ($movies as $movie) {
            if (in_array($movie['id'], $seen)) {
                continue;
            }

            $genreScore = 0;
            $topGenre = null;
            foreach ($movie['genres'] as $g) {
                $w = $genreWeights[$g] ?? 0;
                $genreScore += $w;
                if ($w > 0 && (! $topGenre || $w > ($genreWeights[$topGenre] ?? 0))) {
                    $topGenre = $g;
                }
            }
            $genreScore /= sqrt(max(1, count($movie['genres'])));

            $peopleScore = 0;
            $topPerson = null;
            foreach ($movie['people'] as $p) {
                $w = $peopleWeights[$p] ?? 0;
                $peopleScore += $w;
                if ($w > 0 && (! $topPerson || $w > ($peopleWeights[$topPerson] ?? 0))) {
                    $topPerson = $p;
                }
            }

            $quality = ($movie['avg_rating'] ?? null) !== null
                ? ($movie['avg_rating'] - 3) * 0.6
                : ((($movie['tmdb_rating'] ?? 6) - 6) * 0.3);
            $popularity = ($movie['popularity'] ?? 0) / $maxPopularity;

            $weatherMatch = count(array_intersect($movie['genres'], $prefer));
            $weatherBonus = $weatherMatch * 1.5;

            $score = $genreScore + $peopleScore + $quality + $popularity + $weatherBonus;

            $reasons = [];
            if ($weatherMatch > 0) {
                $reasons[] = 'Fits today\'s weather';
            }
            if ($topGenre) {
                $reasons[] = 'Because you like '.($movie['genre_names'][$topGenre] ?? 'this genre');
            }
            if ($topPerson) {
                $reasons[] = 'With '.($movie['people_names'][$topPerson] ?? 'people you like');
            }
            if (($movie['avg_rating'] ?? 0) >= 4) {
                $reasons[] = 'Loved by the community';
            }
            if (empty($reasons)) {
                $reasons[] = 'Popular on Reelhouse';
            }

            $results[] = ['movie_id' => $movie['id'], 'score' => round($score, 3), 'reasons' => array_slice($reasons, 0, 2)];
        }

        usort($results, fn ($a, $b) => $b['score'] <=> $a['score']);

        return array_slice($results, 0, $limit);
    }

    public function similar(int $movieId, array $movies, int $limit = 8): array
    {
        $base = collect($movies)->firstWhere('id', $movieId);
        if (! $base) {
            return [];
        }

        $results = [];
        foreach ($movies as $movie) {
            if ($movie['id'] === $movieId) {
                continue;
            }
            $genres = $this->jaccard($base['genres'], $movie['genres']);
            $people = $this->jaccard($base['people'], $movie['people']);
            $score = $genres * 0.7 + $people * 0.3 + (($movie['tmdb_rating'] ?? 6) / 100);

            if ($genres == 0 && $people == 0) {
                continue;
            }

            $shared = array_values(array_intersect($base['genres'], $movie['genres']));
            $reasons = [];
            if ($shared) {
                $reasons[] = 'Also '.implode(' & ', array_map(fn ($g) => $movie['genre_names'][$g] ?? '', array_slice($shared, 0, 2)));
            }
            $sharedPeople = array_values(array_intersect($base['people'], $movie['people']));
            if ($sharedPeople) {
                $reasons[] = 'With '.($movie['people_names'][$sharedPeople[0]] ?? 'the same team');
            }

            $results[] = ['movie_id' => $movie['id'], 'score' => round($score, 3), 'reasons' => $reasons];
        }

        usort($results, fn ($a, $b) => $b['score'] <=> $a['score']);

        return array_slice($results, 0, $limit);
    }

    private function jaccard(array $a, array $b): float
    {
        $union = count(array_unique(array_merge($a, $b)));

        return $union ? count(array_intersect($a, $b)) / $union : 0;
    }
}
