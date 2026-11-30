<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class AdminAction extends Model
{
    protected $fillable = ['user_id', 'action', 'subject_type', 'subject_id', 'summary'];

    public function user()
    {
        return $this->belongsTo(User::class);
    }

    public static function record(User $admin, string $action, ?string $type, $id, string $summary): AdminAction
    {
        return self::create([
            'user_id' => $admin->id,
            'action' => $action,
            'subject_type' => $type,
            'subject_id' => $id,
            'summary' => mb_substr($summary, 0, 255),
        ]);
    }
}
