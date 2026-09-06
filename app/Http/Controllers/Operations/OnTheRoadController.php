<?php

namespace App\Http\Controllers\Operations;

use App\Http\Controllers\Controller;
use App\Support\LegacyDate;
use Illuminate\Support\Carbon;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;

class OnTheRoadController extends Controller
{
    private array $groups = [
        'primary' => ['label' => 'PRIMARY', 'projects' => ['PRIMARY']],
        'secondary' => ['label' => 'SECONDARY', 'projects' => ['ON DEMAND - FULL SERVICE', 'RENTAL']],
        'lcl' => ['label' => 'LCL', 'projects' => ['LCL', 'REGULER', 'DOORING']],
        'rental' => ['label' => 'RENTAL', 'projects' => ['ON DEMAND - UNIT ONLY']],
    ];

    public function index()
    {
        $date = $this->activeDate();
        $rows = $this->rowsForDate($date);
        $runningNopols = $rows->pluck('nopol')->filter()->unique();
        $standbyCount = DB::table('hr_manager_db_inventori')
            ->whereNotIn('nopol', $runningNopols)
            ->count();

        $cards = collect($this->groups)->map(function ($config, $slug) use ($rows, $date) {
            $items = $rows->whereIn('project', $config['projects'])->values();

            return [
                'slug' => $slug,
                'label' => $config['label'],
                'count' => $items->count(),
                'issueCount' => $items->filter(fn ($row) => $this->hasIssue($row))->count(),
                'href' => route('on-the-road.table', ['category' => $slug, 'tanggal' => $date]),
            ];
        })->values();

        return Inertia::render('Operations/OnTheRoad/Index', [
            'date' => $date,
            'dateOptions' => $this->dateOptions(),
            'summary' => [
                'totalUnit' => DB::table('hr_manager_db_inventori')->count(),
                'runningCount' => $rows->count(),
                'standbyCount' => $standbyCount,
                'delayCount' => $rows->filter(fn ($row) => $this->hasIssue($row))->count(),
            ],
            'cards' => $cards,
            'standbyHref' => route('on-the-road.table', ['category' => 'standby', 'tanggal' => $date]),
            'typeBreakdown' => $this->breakdown($rows, 'tipe_unit', 'type', $date),
            'areaBreakdown' => $this->breakdown($rows, 'area', 'area', $date),
            'sampleRows' => $rows->take(12)->values(),
            'latestPositions' => $this->latestUnitPositions(),
        ]);
    }

    private function latestUnitPositions(): array
    {
        return DB::table('operasional_update_posisi_unit')
            ->whereNotNull('nopol')
            ->where('nopol', '!=', '')
            ->orderByRaw(LegacyDate::sql('tanggal_jam').' desc')
            ->get(['id', 'tanggal_jam', 'nopol', 'nama_driver', 'location', 'keterangan'])
            ->unique(fn ($row) => mb_strtoupper(trim((string) $row->nopol)))
            ->map(fn ($row) => $this->positionPayload($row))
            ->values()
            ->all();
    }

    public function positionDetail(string $id)
    {
        $current = DB::table('operasional_update_posisi_unit')
            ->where('id', urldecode($id))
            ->first();

        abort_if(! $current, 404);

        $range = $this->requestedRange();
        $feed = $this->positionFeedData((string) $current->nopol, $range, 0);

        $unit = isset($feed['items'][0])
            ? $this->positionStatusPayload($feed['items'][0])
            : ($this->positionStatusPayload($this->positionPayload($current)));

        return Inertia::render('Operations/OnTheRoad/PositionDetail', [
            'unit' => $unit,
            'history' => $feed['items'],
            'path' => $feed['path'],
            'total' => $feed['total'],
            'hasMore' => $feed['hasMore'],
            'range' => $range['key'],
            'customStart' => $range['customStart'],
            'customEnd' => $range['customEnd'],
            'summary' => $feed['summary'],
            'backUrl' => url()->previous() ?: route('on-the-road.index'),
        ]);
    }

    public function positionFeed(string $id)
    {
        $current = DB::table('operasional_update_posisi_unit')
            ->where('id', urldecode($id))
            ->first();

        abort_if(! $current, 404);

        $range = $this->requestedRange();
        $offset = max(0, (int) request()->query('offset', 0));
        $feed = $this->positionFeedData((string) $current->nopol, $range, $offset);

        $unit = isset($feed['items'][0])
            ? $this->positionStatusPayload($feed['items'][0])
            : $this->positionPayload($current);

        return response()->json($feed + ['unit' => $unit]);
    }

    private function positionStatusPayload(array $payload): array
    {
        $row = (object) $payload;

        return $payload + [
            'status_label' => $this->positionStatusLabel($row),
            'issue' => $this->positionIssueText($row),
        ];
    }

    private function positionFeedData(string $nopol, array $range, int $offset): array
    {
        $baseQuery = function () use ($nopol, $range) {
            $query = DB::table('operasional_update_posisi_unit')
                ->where('nopol', $nopol);

            if ($range['key'] !== 'all') {
                $query->whereBetween('tanggal_jam', [
                    $range['start']->format('Y-m-d H:i:s'),
                    $range['end']->format('Y-m-d H:i:s'),
                ]);
            }

            return $query;
        };

        $total = (int) $baseQuery()->count();
        $items = $baseQuery()
            ->orderBy('tanggal_jam', 'desc')
            ->orderBy('id', 'desc')
            ->offset($offset)
            ->limit(25)
            ->get()
            ->map(fn ($row) => $this->positionPayload($row))
            ->values()
            ->all();

        $cached = $this->tripSummary($nopol, $range);

        return [
            'items' => $items,
            'path' => $cached['path'],
            'summary' => $cached['summary'],
            'total' => $total,
            'hasMore' => $offset + count($items) < $total,
            'offset' => $offset,
        ];
    }

    private function tripSummary(string $nopol, array $range): array
    {
        $cacheKey = sprintf(
            'on_road.trip.%s.%s.%s.%s',
            mb_strtoupper(trim($nopol)),
            $range['key'],
            $range['start']->format('YmdHis'),
            $range['end']->format('YmdHis'),
        );

        return Cache::remember($cacheKey, now()->addMinutes(10), function () use ($nopol, $range) {
            $query = DB::table('operasional_update_posisi_unit')
                ->where('nopol', $nopol);

            if ($range['key'] !== 'all') {
                $query->whereBetween('tanggal_jam', [
                    $range['start']->format('Y-m-d H:i:s'),
                    $range['end']->format('Y-m-d H:i:s'),
                ]);
            }

            $rows = $query->orderBy('tanggal_jam', 'asc')
                ->get(['tanggal_jam', 'location']);

            $coordinates = [];
            $stops = $rows->count();
            $activeMinutes = 0;

            foreach ($rows as $row) {
                [$latitude, $longitude] = $this->positionCoordinates($row->location ?? '');
                if ($latitude !== null && $longitude !== null) {
                    $coordinates[] = [$latitude, $longitude];
                }
            }

            if ($rows->isNotEmpty()) {
                $first = strtotime((string) $rows->first()->tanggal_jam);
                $last = strtotime((string) $rows->last()->tanggal_jam);
                if ($first !== false && $last !== false && $last >= $first) {
                    $activeMinutes = (int) round(($last - $first) / 60);
                }
            }

            return [
                'path' => $coordinates,
                'summary' => [
                    'stops' => $stops,
                    'distanceKm' => round($this->haversineDistance($coordinates), 1),
                    'activeMinutes' => $activeMinutes,
                ],
            ];
        });
    }

    private function positionCoordinates(string $location): array
    {
        $coordinates = array_map('trim', explode(',', $location));
        $latitude = isset($coordinates[0]) && is_numeric($coordinates[0]) ? (float) $coordinates[0] : null;
        $longitude = isset($coordinates[1]) && is_numeric($coordinates[1]) ? (float) $coordinates[1] : null;

        return [$latitude, $longitude];
    }

    private function haversineDistance(array $coordinates): float
    {
        $total = 0.0;
        $earthRadiusKm = 6371.0;

        for ($index = 1; $index < count($coordinates); $index++) {
            [$lat1, $lon1] = $coordinates[$index - 1];
            [$lat2, $lon2] = $coordinates[$index];

            $dLat = deg2rad((float) $lat2 - (float) $lat1);
            $dLon = deg2rad((float) $lon2 - (float) $lon1);
            $a = sin($dLat / 2) ** 2
                + cos(deg2rad((float) $lat1)) * cos(deg2rad((float) $lat2)) * sin($dLon / 2) ** 2;

            $total += $earthRadiusKm * 2 * atan2(sqrt($a), sqrt(1 - $a));
        }

        return $total;
    }

    private function requestedRange(): array
    {
        $key = (string) request()->query('range', 'all');
        $customStart = (string) request()->query('customStart', '');
        $customEnd = (string) request()->query('customEnd', '');
        $now = now();

        if ($key === 'custom' && $customStart !== '' && $customEnd !== '') {
            $start = $this->parseRangeBound($customStart);
            $end = $this->parseRangeBound($customEnd);

            if ($start && $end) {
                return [
                    'key' => 'custom',
                    'customStart' => $customStart,
                    'customEnd' => $customEnd,
                    'start' => $start->startOfDay(),
                    'end' => $end->endOfDay(),
                ];
            }
        }

        if ($key === 'week') {
            return [
                'key' => 'week',
                'customStart' => '',
                'customEnd' => '',
                'start' => $now->copy()->startOfWeek(),
                'end' => $now->copy()->endOfWeek(),
            ];
        }

        if ($key === 'month') {
            return [
                'key' => 'month',
                'customStart' => '',
                'customEnd' => '',
                'start' => $now->copy()->startOfMonth(),
                'end' => $now->copy()->endOfMonth(),
            ];
        }

        if ($key === 'today') {
            return [
                'key' => 'today',
                'customStart' => '',
                'customEnd' => '',
                'start' => $now->copy()->startOfDay(),
                'end' => $now->copy()->endOfDay(),
            ];
        }

        return [
            'key' => 'all',
            'customStart' => '',
            'customEnd' => '',
            'start' => $now->copy()->subYears(5),
            'end' => $now->copy(),
        ];
    }

    private function parseRangeBound(string $value): ?Carbon
    {
        $value = trim($value);
        if ($value === '') {
            return null;
        }

        $parsed = LegacyDate::parse($value);
        if (! $parsed) {
            return null;
        }

        return Carbon::instance($parsed);
    }

    private function positionStatusLabel(object $row): string
    {
        $text = trim((string) ($row->keterangan ?? ''));
        $upper = strtoupper($text);

        if (str_contains($upper, 'SELESAI') || str_contains($upper, 'BONGKAR')) {
            return 'Selesai';
        }
        if (preg_match('/macet|kendala|rusak|berhenti|pemeriksaan/i', $text)) {
            return 'Kendala';
        }
        if (str_contains($upper, 'MUAT')) {
            return 'Proses Muat';
        }
        if (str_contains($upper, 'BANDARA') || str_contains($upper, 'GUDANG') || str_contains($upper, 'TIB DI') || str_contains($upper, 'SAMPAI')) {
            return 'Tiba di Tujuan';
        }

        return 'Berjalan';
    }

    private function positionIssueText(object $row): string
    {
        $text = trim((string) ($row->keterangan ?? ''));
        if ($text === '') {
            return '-';
        }

        return preg_match('/kendala|delay|terlambat|rusak|macet|berhenti/i', $text) ? $text : '-';
    }

    private function positionPayload(object $row): array
    {
        [$latitude, $longitude] = $this->positionCoordinates((string) ($row->location ?? ''));
        $valid = $latitude !== null && $longitude !== null
            && $latitude >= -90 && $latitude <= 90
            && $longitude >= -180 && $longitude <= 180;

        return [
            'id' => $row->id,
            'tanggal_jam' => $row->tanggal_jam,
            'nopol' => $row->nopol,
            'nama_driver' => $row->nama_driver,
            'location' => $row->location,
            'keterangan' => $row->keterangan,
            'latitude' => $valid ? $latitude : null,
            'longitude' => $valid ? $longitude : null,
        ];
    }

    public function table(string $category)
    {
        abort_unless($category === 'standby' || isset($this->groups[$category]), 404);

        $date = $this->activeDate();
        $rows = $category === 'standby'
            ? $this->standbyRows($date)
            : $this->rowsForDate($date)->whereIn('project', $this->groups[$category]['projects'])->values();

        $rows = $this->withDetailHrefs($rows);

        return Inertia::render('Operations/OnTheRoad/Table', [
            'category' => $category,
            'title' => $category === 'standby' ? 'UNIT STANDBY' : $this->groups[$category]['label'],
            'date' => $date,
            'dateOptions' => $this->dateOptions(),
            'tablePath' => route('on-the-road.table', ['category' => $category]),
            'backHref' => route('on-the-road.index', ['tanggal' => $date]),
            'rows' => $rows->take(1500)->values(),
            'summary' => [
                'count' => $rows->count(),
                'delayCount' => $rows->filter(fn ($row) => $this->hasIssue($row))->count(),
            ],
        ]);
    }

    public function breakdownTable(string $field, string $value)
    {
        abort_unless(in_array($field, ['type', 'area'], true), 404);

        $date = $this->activeDate();
        $column = $field === 'type' ? 'tipe_unit' : 'area';
        $title = ($field === 'type' ? 'JENIS UNIT: ' : 'AREA UNIT: ').strtoupper(urldecode($value));
        $rows = $this->rowsForDate($date)
            ->filter(fn ($row) => strtoupper((string) ($row->{$column} ?: 'TIDAK DIKETAHUI')) === strtoupper(urldecode($value)))
            ->values();
        $rows = $this->withDetailHrefs($rows);

        return Inertia::render('Operations/OnTheRoad/Table', [
            'category' => 'breakdown',
            'title' => $title,
            'date' => $date,
            'dateOptions' => $this->dateOptions(),
            'tablePath' => route('on-the-road.breakdown', ['field' => $field, 'value' => $value]),
            'backHref' => route('on-the-road.index', ['tanggal' => $date]),
            'rows' => $rows->take(1500)->values(),
            'summary' => [
                'count' => $rows->count(),
                'delayCount' => $rows->filter(fn ($row) => $this->hasIssue($row))->count(),
            ],
        ]);
    }

    public function detail(string $category, string $id)
    {
        abort_unless($category === 'standby' || isset($this->groups[$category]), 404);

        if ($category === 'standby') {
            $decodedId = urldecode($id);
            $row = DB::table('hr_manager_db_inventori')
                ->where('id_key', $decodedId)
                ->orWhere('nopol', $decodedId)
                ->first();
            abort_if(! $row, 404);
            $row->tipe_unit = $row->tipe ?? null;
            $row->tagihan = 0;
            $row->total_biaya_operasional = 0;
            $row->profit_trip = 0;

            return Inertia::render('Operations/OnTheRoad/Detail', [
                'category' => $category,
                'record' => $row,
                'isStandby' => true,
                'backUrl' => url()->previous() ?: route('on-the-road.table', ['category' => 'standby']),
            ]);
        }

        $row = DB::table('operasional_secondary_input')->where('id_key', $id)->first();
        abort_if(! $row, 404);
        $row->tagihan = $this->tagihan($row);
        $row->profit_trip = $this->profitTrip($row);

        return Inertia::render('Operations/OnTheRoad/Detail', [
            'category' => $category,
            'record' => $row,
            'isStandby' => false,
            'backUrl' => url()->previous() ?: route('on-the-road.table', ['category' => $category]),
        ]);
    }

    private function rowsForDate(string $date): Collection
    {
        return DB::table('operasional_secondary_input')
            ->get()
            ->map(function ($row) {
                $row->tanggal_normalized = $this->normalizeDate($row->tanggal);
                $row->tagihan = $this->tagihan($row);
                $row->profit_trip = $this->profitTrip($row);
                $row->status_label = $this->statusLabel($row);
                $row->eta = $this->eta($row);
                $row->issue = $this->issueText($row);
                $row->timeline = $this->timelinePayload($row);

                return $row;
            })
            ->filter(fn ($row) => $row->tanggal_normalized === $date)
            ->filter(fn ($row) => trim((string) $row->status) === '' || strtoupper((string) $row->status) === 'JALAN')
            ->values();
    }

    private function standbyRows(string $date): Collection
    {
        $runningNopols = $this->rowsForDate($date)->pluck('nopol')->filter()->unique()->values();

        return DB::table('hr_manager_db_inventori')
            ->whereNotIn('nopol', $runningNopols)
            ->get()
            ->map(function ($row) {
                $identifier = trim((string) ($row->id_key ?? '')) !== ''
                    ? (string) $row->id_key
                    : (string) $row->nopol;

                $row->tipe_unit = $row->tipe;
                $row->tagihan = 0;
                $row->total_biaya_operasional = 0;
                $row->profit_trip = 0;
                $row->tanggal_normalized = null;
                $row->detail_href = route('on-the-road.detail', [
                    'category' => 'standby',
                    'id' => $identifier,
                ]);

                return $row;
            })
            ->values();
    }

    private function activeDate(): string
    {
        $requested = request()->query('tanggal');
        if ($requested) {
            return $this->normalizeDate((string) $requested) ?: (string) $requested;
        }

        return $this->dateOptions()[0] ?? now()->toDateString();
    }

    private function dateOptions(): array
    {
        return Cache::remember('on_the_road.v2.date_options', now()->addMinutes(10), function () {
            return DB::table('operasional_secondary_input')
                ->select('tanggal')
                ->whereNotNull('tanggal')
                ->where('tanggal', '!=', '')
                ->get()
                ->map(fn ($row) => $this->normalizeDate($row->tanggal))
                ->filter()
                ->unique()
                ->sortDesc()
                ->take(90)
                ->values()
                ->all();
        });
    }

    private function normalizeDate(?string $value): ?string
    {
        $value = trim((string) $value);
        if ($value === '') {
            return null;
        }

        foreach (['Y-m-d H:i:s', 'Y-m-d', 'm-d-Y', 'd/m/Y', 'm/d/Y'] as $format) {
            try {
                $date = Carbon::createFromFormat($format, $value);
                if ($date !== false) {
                    return $date->toDateString();
                }
            } catch (\Throwable) {
                // Try the next known AppSheet/local date format.
            }
        }

        try {
            return Carbon::parse($value)->toDateString();
        } catch (\Throwable) {
            return null;
        }
    }

    private function statusLabel(object $row): string
    {
        $text = strtoupper(trim((string) ($row->status ?? '')));
        if ($text === '') {
            return 'In Transit';
        }

        return str_contains($text, 'SELESAI') ? 'Selesai' : (str_contains($text, 'STANDBY') ? 'Standby' : 'In Transit');
    }

    private function issueText(object $row): string
    {
        $text = trim((string) ($row->keterangan ?? ''));
        if ($text === '') {
            return '-';
        }

        return preg_match('/kendala|delay|terlambat|rusak|macet|idle/i', $text) ? $text : '-';
    }

    private function hasIssue(object $row): bool
    {
        return $this->issueText($row) !== '-';
    }

    private function eta(object $row): string
    {
        $date = $this->normalizeDate((string) ($row->tanggal ?? ''));
        if (! $date) {
            return '-';
        }

        return Carbon::parse($date)->setTime(18, 0)->format('H:i');
    }

    private function timelinePayload(object $row): array
    {
        $seed = abs(crc32((string) ($row->nopol ?? $row->id_key ?? 'unit')));
        $start = 6 + ($seed % 8);
        $duration = 3 + ($seed % 7);
        $status = $this->hasIssue($row) ? 'issue' : (strtoupper((string) ($row->status ?? '')) === 'SELESAI' ? 'done' : 'transit');

        return [
            'start' => $start,
            'end' => min(23, $start + $duration),
            'status' => $status,
        ];
    }

    private function tagihan(object $row): float
    {
        return $this->num($row->total_tarif ?? 0)
            + $this->num($row->add_cost_long_route ?? 0)
            + $this->num($row->tkbm ?? 0)
            + $this->num($row->spsi ?? 0)
            + $this->num($row->parkir_liar_keamanan ?? 0)
            + $this->num($row->penyebrangan_pas_masuk ?? 0)
            + $this->num($row->rapid_antigen ?? 0)
            + ($this->num($row->allowance ?? 0) > 0 ? 125000 : 0)
            + $this->num($row->total_subsidi_bbm ?? 0)
            + $this->num($row->subsidi_hotel ?? 0);
    }

    private function profitTrip(object $row): float
    {
        return $this->tagihan($row) - $this->num($row->total_biaya_operasional ?? 0);
    }

    private function num(mixed $value): float
    {
        return (float) ($value ?: 0);
    }

    private function breakdown(Collection $rows, string $field, string $routeField, string $date): array
    {
        return $rows
            ->groupBy(fn ($row) => (string) ($row->{$field} ?: 'TIDAK DIKETAHUI'))
            ->map(fn ($items, $name) => [
                'name' => $name,
                'value' => $items->count(),
                'href' => route('on-the-road.breakdown', [
                    'field' => $routeField,
                    'value' => $name,
                    'tanggal' => $date,
                ]),
            ])
            ->sortByDesc('value')
            ->values()
            ->take(8)
            ->all();
    }

    private function withDetailHrefs(Collection $rows): Collection
    {
        return $rows->map(function ($row) {
            if (! isset($row->detail_href)) {
                $category = $this->categoryForProject((string) ($row->project ?? ''));
                if ($category && isset($row->id_key)) {
                    $row->detail_href = route('on-the-road.detail', ['category' => $category, 'id' => $row->id_key]);
                }
            }

            return $row;
        });
    }

    private function categoryForProject(string $project): ?string
    {
        foreach ($this->groups as $slug => $group) {
            if (in_array($project, $group['projects'], true)) {
                return $slug;
            }
        }

        return null;
    }
}
