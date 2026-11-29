<?php

namespace App\Services;

use Carbon\Carbon;

class CalendarService
{
    public function event(string $uid, string $title, Carbon $start, Carbon $end, ?string $description = null, ?string $location = null, bool $allDay = false): string
    {
        $lines = [
            'BEGIN:VCALENDAR',
            'VERSION:2.0',
            'PRODID:-//Reelhouse//Movie Platform//EN',
            'CALSCALE:GREGORIAN',
            'METHOD:PUBLISH',
            'BEGIN:VEVENT',
            'UID:'.$uid.'@reelhouse',
            'DTSTAMP:'.now()->utc()->format('Ymd\THis\Z'),
        ];

        if ($allDay) {
            $lines[] = 'DTSTART;VALUE=DATE:'.$start->format('Ymd');
            $lines[] = 'DTEND;VALUE=DATE:'.$start->copy()->addDay()->format('Ymd');
        } else {
            $lines[] = 'DTSTART:'.$start->copy()->utc()->format('Ymd\THis\Z');
            $lines[] = 'DTEND:'.$end->copy()->utc()->format('Ymd\THis\Z');
        }

        $lines[] = 'SUMMARY:'.$this->escape($title);
        if ($description) {
            $lines[] = 'DESCRIPTION:'.$this->escape($description);
        }
        if ($location) {
            $lines[] = 'LOCATION:'.$this->escape($location);
        }
        if (! $allDay) {
            $lines = array_merge($lines, ['BEGIN:VALARM', 'TRIGGER:-PT30M', 'ACTION:DISPLAY', 'DESCRIPTION:Reminder', 'END:VALARM']);
        }
        $lines[] = 'END:VEVENT';
        $lines[] = 'END:VCALENDAR';

        return implode("\r\n", $lines)."\r\n";
    }

    private function escape(string $text): string
    {
        return str_replace(["\\", ';', ',', "\n"], ["\\\\", '\;', '\,', '\n'], $text);
    }
}
