<?php

namespace App\Http\Controllers;

use App\Services\GeminiClassifier;
use App\Services\SentimentAnalyzer;
use Illuminate\Http\Request;

class SentimentController extends Controller
{
    public function __construct(private SentimentAnalyzer $analyzer, private GeminiClassifier $gemini) {}

    // Gemini first; the word list when Gemini is not configured or does not answer.
    // "flagged" is null when the review could not be checked for moderation.
    private function classify(string $text): array
    {
        $local = $this->analyzer->analyze($text);
        $gemini = $this->gemini->classify($text);

        if ($gemini) {
            return array_merge($local, $gemini);
        }

        return array_merge($local, ['flagged' => null, 'reason' => null, 'source' => 'lexicon']);
    }

    public function analyze(Request $request)
    {
        $data = $request->validate(['text' => 'required|string|max:5000']);

        return $this->classify($data['text']);
    }

    public function batch(Request $request)
    {
        $data = $request->validate([
            'texts' => 'required|array|max:100',
            'texts.*' => 'required|string|max:5000',
        ]);

        return collect($data['texts'])->map(fn ($t) => $this->classify($t));
    }
}
