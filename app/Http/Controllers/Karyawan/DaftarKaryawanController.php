<?php

namespace App\Http\Controllers\Karyawan;

use App\Http\Controllers\Controller;
use App\Services\AbsensiExcelExporter;
use Carbon\Carbon;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\Validator;
use Illuminate\Support\Str;
use Inertia\Inertia;
use Inertia\Response;
use Symfony\Component\HttpFoundation\StreamedResponse;

class DaftarKaryawanController extends Controller
{
    private array $inactiveStatuses = [
        'EXPIRED',
        'NON AKTIF',
        'NON-AKTIF',
        'TIDAK AKTIF',
        'INACTIVE',
        'RESIGN',
        'KELUAR',
    ];

    private array $detailColumns = [
        'id_key',
        'nama_karyawan',
        'nama_panggilan',
        'nip',
        'divisi',
        'jabatan',
        'level',
        'area',
        'agama',
        'jenis_kelamin',
        'tempat_lahir',
        'tanggal_lahir',
        'umur',
        'no_ponsel',
        'no_ktp',
        'no_kartu_keluarga',
        'alamat_sesuai_ktp',
        'alamat_domisili',
        'status_pernikahan',
        'email',
        'tanggal_bergabung',
        'awal_pkwt',
        'status_pkwt',
        'akhir_pkwt',
        'masa_aktif',
        'hari_aktif',
        'jenis_sim',
        'no_sim',
        'masa_berlaku',
        'status',
        'nama_bank',
        'rekening',
        'nama_pemilik_rekening',
        'pendidikan',
        'nama_sekolah_universitas',
        'fakultas',
        'jurusan',
        'no_npwp',
        'bpjk_kes',
        'bpjs_tk',
        'ukuran_baju',
        'ukuran_sepatu',
        'keterangan',
    ];

    private array $csvColumns = [
        ['STATUS', 'status'],
        ['nama_karyawan', 'nama_karyawan'],
        ['nip', 'nip'],
        ['area', 'area'],
        ['nama_bank', 'nama_bank'],
        ['rekening', 'rekening'],
        ['divisi', 'divisi'],
        ['jabatan', 'jabatan'],
        ['agama', 'agama'],
        ['tanggal_lahir', 'tanggal_lahir'],
        ['tanggal_bergabung', 'tanggal_bergabung'],
        ['awal_pkwt', 'awal_pkwt'],
        ['akhir_pkwt', 'akhir_pkwt'],
        ['masa_aktif', 'masa_aktif'],
        ['status_pkwt', 'status_pkwt'],
        ['jenis_sim', 'jenis_sim'],
        ['no_sim', 'no_sim'],
        ['masa_berlaku', 'masa_berlaku'],
        ['hari_aktif', 'hari_aktif'],
        ['status__20', 'status__20'],
        ['no_ponsel', 'no_ponsel'],
        ['no_ktp', 'no_ktp'],
        ['bpjk_kes', 'bpjk_kes'],
        ['bpjs_tk', 'bpjs_tk'],
        ['email', 'email'],
        ['tarif_ovt', 'tarif_ovt'],
        ['nama_panggilan', 'nama_panggilan'],
        ['jenis_kelamin', 'jenis_kelamin'],
        ['tempat_lahir', 'tempat_lahir'],
        ['umur', 'umur'],
        ['no_kartu_keluarga', 'no_kartu_keluarga'],
        ['alamat_sesuai_ktp', 'alamat_sesuai_ktp'],
        ['alamat_domisili', 'alamat_domisili'],
        ['status_pernikahan', 'status_pernikahan'],
        ['nama_pemilik_rekening', 'nama_pemilik_rekening'],
        ['no_npwp', 'no_npwp'],
        ['pendidikan', 'pendidikan'],
        ['nama_sekolah_universitas', 'nama_sekolah_universitas'],
        ['fakultas', 'fakultas'],
        ['jurusan', 'jurusan'],
        ['nama_ayah_kandung', 'nama_ayah_kandung'],
        ['nama_ibu_kandung', 'nama_ibu_kandung'],
        ['nama_istri', 'nama_istri'],
        ['nama_suami', 'nama_suami'],
        ['jumlah_anak', 'jumlah_anak'],
        ['nama_anak_pertama', 'nama_anak_pertama'],
        ['jenis_kelamin_anak_pertama', 'jenis_kelamin_anak_pertama'],
        ['tanggal_lahir_anak_pertama', 'tanggal_lahir_anak_pertama'],
        ['nama_anak_kedua', 'nama_anak_kedua'],
        ['jenis_kelamin_anak_kedua', 'jenis_kelamin_anak_kedua'],
        ['tanggal_lahir_anak_kedua', 'tanggal_lahir_anak_kedua'],
        ['nama_anak_ketiga', 'nama_anak_ketiga'],
        ['jenis_kelamin_anak_ketiga', 'jenis_kelamin_anak_ketiga'],
        ['tanggal_lahir_anak_kedua', 'tanggal_lahir_anak_ketiga'],
        ['nama_kerabat_1', 'nama_kerabat_1'],
        ['hubungan_dengan_pekerja_1', 'hubungan_dengan_pekerja_1'],
        ['nomor_telepon_atau_wa_1', 'nomor_telepon_atau_wa_1'],
        ['nama_kerabat_2', 'nama_kerabat_2'],
        ['hubungan_dengan_pekerja_2', 'hubungan_dengan_pekerja_2'],
        ['nomor_handphone_wa_2', 'nomor_handphone_wa_2'],
        ['ukuran_baju', 'ukuran_baju'],
        ['ukuran_sepatu', 'ukuran_sepatu'],
        ['level', 'level'],
        ['foto_ktp', 'foto_ktp'],
        ['foto_kartu_keluarga', 'foto_kartu_keluarga'],
        ['foto_sim', 'foto_sim'],
        ['foto_profil', 'foto_profil'],
        ['keterangan', 'keterangan'],
        ['Related ABSENs', 'Related ABSENs'],
    ];

    public function hub(): Response
    {
        $today = Carbon::today();
        $rows = DB::table('hr_manager_db_pegawai')
            ->select(['id_key', 'nama_karyawan', 'nip', 'jabatan', 'area', 'status', 'awal_pkwt', 'akhir_pkwt', 'tanggal_bergabung', 'jenis_sim', 'bpjk_kes', 'bpjs_tk', 'rekening'])
            ->orderByRaw("CASE WHEN nama_karyawan IS NULL OR nama_karyawan = '' THEN 1 ELSE 0 END")
            ->orderBy('nama_karyawan')
            ->get();

        $aktif = 0;
        $hampirExpired = 0;
        $expired = 0;
        $tetap = 0;
        $nonAktif = 0;
        $areas = [];
        $simTerisi = 0;
        $bpjsTerisi = 0;
        $rekeningTerisi = 0;

        foreach ($rows as $row) {
            if (in_array(strtoupper(trim((string) ($row->status ?? ''))), $this->inactiveStatuses, true)) {
                $nonAktif++;
            }
            $contract = $this->computeContractMetrics($row, $today);
            match ($contract['status_kontrak']) {
                'AKTIF' => $aktif++,
                'HAMPIR EXPIRED' => $hampirExpired++,
                'EXPIRED' => $expired++,
                'TETAP' => $tetap++,
                default => null,
            };

            $area = trim((string) ($row->area ?? ''));
            if ($area !== '') {
                $areas[$area] = true;
            }
            if (trim((string) ($row->jenis_sim ?? '')) !== '') {
                $simTerisi++;
            }
            if (trim((string) ($row->bpjk_kes ?? '')) !== '' || trim((string) ($row->bpjs_tk ?? '')) !== '') {
                $bpjsTerisi++;
            }
            if (trim((string) ($row->rekening ?? '')) !== '') {
                $rekeningTerisi++;
            }
        }

        $totalAbsensi = DB::table('operasional_absen')->count();

        $quickSearch = $rows->map(fn ($row) => [
            'id_key' => $row->id_key,
            'nama_karyawan' => $row->nama_karyawan,
            'nip' => $row->nip,
            'jabatan' => $row->jabatan,
            'area' => $row->area,
            'status' => $row->status,
        ])->values();

        return Inertia::render('Karyawan/DaftarKaryawan/Hub', [
            'metrics' => [
                'totalPegawai' => $rows->count(),
                'aktif' => $aktif,
                'hampirExpired' => $hampirExpired,
                'expired' => $expired,
                'tetap' => $tetap,
                'nonAktif' => $nonAktif,
                'totalAbsensi' => $totalAbsensi,
                'totalArea' => count($areas),
                'simTerisi' => $simTerisi,
                'bpjsTerisi' => $bpjsTerisi,
                'rekeningTerisi' => $rekeningTerisi,
            ],
            'quickSearch' => $quickSearch,
        ]);
    }

    public function absensi(Request $request): Response
    {
        $search = trim((string) $request->query('search', ''));
        $bulan = trim((string) $request->query('bulan', 'all'));
        $area = trim((string) $request->query('area', 'all'));
        $status = trim((string) $request->query('status', 'all'));
        $week = max(0, (int) $request->query('week', 0));

        $query = DB::table('operasional_absen');

        if ($search !== '') {
            $query->where(function ($q) use ($search) {
                $q->where('nama', 'like', "%{$search}%")
                    ->orWhere('area', 'like', "%{$search}%")
                    ->orWhere('nomer_si', 'like', "%{$search}%");
            });
        }

        if ($bulan !== '' && strtolower($bulan) !== 'all') {
            $query->where('bulan', $bulan);
        }

        if ($area !== '' && strtolower($area) !== 'all') {
            $query->where('area', $area);
        }

        if ($status !== '' && strtolower($status) !== 'all') {
            $query->where('status', $status);
        }

        $summaryRow = (clone $query)
            ->selectRaw("
                COUNT(*) as total,
                SUM(CASE WHEN UPPER(TRIM(COALESCE(status, ''))) = 'MASUK' THEN 1 ELSE 0 END) as masuk,
                SUM(CASE WHEN UPPER(TRIM(COALESCE(status, ''))) IN ('BERANGKAT LUAR KOTA', 'PULANG DARI LUAR KOTA') THEN 1 ELSE 0 END) as luar_kota,
                SUM(CASE WHEN (NULLIF(TRIM(COALESCE(jam_overtime, '')), '') IS NOT NULL AND TRIM(COALESCE(jam_overtime, '')) NOT IN ('0', '00:00:00', '00:00')) OR NULLIF(TRIM(COALESCE(lembur, '')), '') IS NOT NULL THEN 1 ELSE 0 END) as lembur
            ")
            ->first();

        $todayWib = Carbon::today('Asia/Jakarta');
        $today = Carbon::createFromDate($todayWib->year, $todayWib->month, $todayWib->day)->startOfDay();
        $endDate = $today->copy()->subDays($week * 7);
        $startDate = $endDate->copy()->subDays(6);
        $effectiveDateSql = $this->absensiEffectiveDateSql();

        $dailyRows = (clone $query)
            ->whereRaw("{$effectiveDateSql} BETWEEN ? AND ?", [$startDate->toDateString(), $endDate->toDateString()])
            ->selectRaw("
                {$effectiveDateSql} as tanggal_efektif,
                COUNT(*) as total,
                SUM(CASE WHEN UPPER(TRIM(COALESCE(status, ''))) = 'MASUK' THEN 1 ELSE 0 END) as masuk,
                SUM(CASE WHEN UPPER(TRIM(COALESCE(status, ''))) IN ('BERANGKAT LUAR KOTA', 'PULANG DARI LUAR KOTA') THEN 1 ELSE 0 END) as luar_kota,
                SUM(CASE WHEN UPPER(TRIM(COALESCE(status, ''))) IN ('IZIN', 'SAKIT') THEN 1 ELSE 0 END) as izin_sakit
            ")
            ->groupByRaw($effectiveDateSql)
            ->get()
            ->keyBy(fn ($row) => substr((string) $row->tanggal_efektif, 0, 10));

        $dailySummaries = [];
        for ($i = 0; $i < 7; $i++) {
            $dateString = $endDate->copy()->subDays($i)->toDateString();
            $row = $dailyRows->get($dateString);

            $dailySummaries[] = [
                'tanggal' => $dateString,
                'total' => (int) ($row->total ?? 0),
                'masuk' => (int) ($row->masuk ?? 0),
                'luarKota' => (int) ($row->luar_kota ?? 0),
                'izinSakit' => (int) ($row->izin_sakit ?? 0),
                'isToday' => $dateString === $today->toDateString(),
            ];
        }

        $minDate = DB::table('operasional_absen')
            ->selectRaw("MIN({$effectiveDateSql}) as min_tanggal")
            ->value('min_tanggal');
        $minDateString = $minDate ? substr((string) $minDate, 0, 10) : null;

        $records = $query
            ->select($this->absensiColumns())
            ->orderByRaw("{$effectiveDateSql} DESC")
            ->orderByDesc('waktu_masuk')
            ->paginate(50)
            ->withQueryString();

        $enrichedItems = $this->enrichAbsensiWithEmployees(collect($records->items()))->keyBy('id_key');
        $records->through(fn ($row) => $enrichedItems->get($row->id_key, $row));

        $absenDistinct = fn (string $column) => DB::table('operasional_absen')
            ->whereNotNull($column)
            ->where($column, '!=', '')
            ->distinct()
            ->orderBy($column)
            ->pluck($column)
            ->values()
            ->all();

        return Inertia::render('Karyawan/DaftarKaryawan/Absensi', [
            'records' => $records,
            'dailySummaries' => $dailySummaries,
            'dailyWeek' => [
                'offset' => $week,
                'start' => $startDate->toDateString(),
                'end' => $endDate->toDateString(),
                'today' => $today->toDateString(),
                'hasPrev' => $minDateString !== null && $startDate->toDateString() > $minDateString,
                'hasNext' => $week > 0,
            ],
            'summary' => [
                'total' => (int) ($summaryRow->total ?? 0),
                'masuk' => (int) ($summaryRow->masuk ?? 0),
                'luarKota' => (int) ($summaryRow->luar_kota ?? 0),
                'lembur' => (int) ($summaryRow->lembur ?? 0),
            ],
            'filters' => [
                'search' => $search,
                'bulan' => $bulan ?: 'all',
                'area' => $area ?: 'all',
                'status' => $status ?: 'all',
            ],
            'options' => [
                'bulan' => $absenDistinct('bulan'),
                'area' => $absenDistinct('area'),
                'status' => $absenDistinct('status'),
            ],
        ]);
    }

    public function absensiDaily(Request $request): JsonResponse
    {
        $validator = Validator::make($request->query(), [
            'tanggal' => ['required', 'date_format:Y-m-d'],
            'search' => ['nullable', 'string', 'max:150'],
            'area' => ['nullable', 'string', 'max:100'],
        ]);

        if ($validator->fails()) {
            return response()->json([
                'message' => 'Format tanggal tidak valid.',
                'errors' => $validator->errors(),
            ], 422);
        }

        $validated = $validator->validated();

        $tanggal = $validated['tanggal'];
        $search = trim((string) ($validated['search'] ?? ''));
        $area = trim((string) ($validated['area'] ?? 'all'));

        $query = DB::table('operasional_absen')
            ->whereRaw("{$this->absensiEffectiveDateSql()} = ?", [$tanggal]);

        if ($search !== '') {
            $query->where(function ($q) use ($search) {
                $q->where('nama', 'like', "%{$search}%")
                    ->orWhere('area', 'like', "%{$search}%")
                    ->orWhere('nomer_si', 'like', "%{$search}%");
            });
        }

        if ($area !== '' && strtolower($area) !== 'all') {
            $query->where('area', $area);
        }

        $rows = $this->enrichAbsensiWithEmployees(
            $query
                ->select($this->absensiColumns())
                ->orderBy('nama')
                ->orderByDesc('waktu_masuk')
                ->get()
        );

        $statusCounts = $rows
            ->groupBy(fn ($row) => strtoupper(trim((string) ($row->status ?? ''))) ?: 'LAINNYA')
            ->map(fn (Collection $group) => $group->count())
            ->sortDesc()
            ->all();

        return response()->json([
            'tanggal' => $tanggal,
            'total' => $rows->count(),
            'statusCounts' => $statusCounts,
            'records' => $rows->values()->all(),
        ]);
    }

    public function exportAbsensiExcel(Request $request, AbsensiExcelExporter $exporter): StreamedResponse
    {
        $lang = strtolower(trim((string) $request->query('lang', 'id')));
        if (! in_array($lang, ['id', 'en'], true)) {
            $lang = 'id';
        }

        $range = strtolower(trim((string) $request->query('range', 'month')));
        $allowedRanges = ['today', 'week', 'month', '3months', '6months', '1year', 'all'];
        if (! in_array($range, $allowedRanges, true)) {
            $range = 'month';
        }

        $tanggal = trim((string) $request->query('tanggal', ''));
        $hasSpecificDate = $tanggal !== '' && preg_match('/^\d{4}-\d{2}-\d{2}$/', $tanggal) === 1;

        $search = trim((string) $request->query('search', ''));
        $area = trim((string) $request->query('area', 'all'));
        $status = trim((string) $request->query('status', 'all'));

        $query = DB::table('operasional_absen');
        $todayWib = Carbon::today('Asia/Jakarta');
        $today = Carbon::createFromDate($todayWib->year, $todayWib->month, $todayWib->day)->startOfDay();
        $effectiveDateSql = $this->absensiEffectiveDateSql();

        if ($hasSpecificDate) {
            $query->whereRaw("{$effectiveDateSql} = ?", [$tanggal]);
            $dateObj = Carbon::createFromFormat('Y-m-d', $tanggal, 'Asia/Jakarta');
            $periodLabel = $dateObj->format('d/m/Y');
            $filenameSlug = $tanggal;
        } else {
            [$startDate, $endDate, $periodLabel, $filenameSlug] = match ($range) {
                'today' => [
                    $today->toDateString(),
                    $today->toDateString(),
                    ($lang === 'en' ? 'Today (' : 'Hari Ini (').$today->format('d/m/Y').')',
                    'hari-ini-'.$today->format('Ymd'),
                ],
                'week' => [
                    $today->copy()->subDays(6)->toDateString(),
                    $today->toDateString(),
                    $today->copy()->subDays(6)->format('d/m/Y').' - '.$today->format('d/m/Y'),
                    'mingguan',
                ],
                'month' => [
                    $today->copy()->subDays(29)->toDateString(),
                    $today->toDateString(),
                    $today->copy()->subDays(29)->format('d/m/Y').' - '.$today->format('d/m/Y'),
                    'bulanan',
                ],
                '3months' => [
                    $today->copy()->subMonths(3)->toDateString(),
                    $today->toDateString(),
                    $today->copy()->subMonths(3)->format('d/m/Y').' - '.$today->format('d/m/Y'),
                    '3-bulan',
                ],
                '6months' => [
                    $today->copy()->subMonths(6)->toDateString(),
                    $today->toDateString(),
                    $today->copy()->subMonths(6)->format('d/m/Y').' - '.$today->format('d/m/Y'),
                    '6-bulan',
                ],
                '1year' => [
                    $today->copy()->subYear()->toDateString(),
                    $today->toDateString(),
                    $today->copy()->subYear()->format('d/m/Y').' - '.$today->format('d/m/Y'),
                    '1-tahun',
                ],
                default => [
                    null,
                    null,
                    $lang === 'en' ? 'All Records' : 'Semua Data',
                    'semua',
                ],
            };

            if ($startDate !== null && $endDate !== null) {
                $query->whereRaw("{$effectiveDateSql} BETWEEN ? AND ?", [$startDate, $endDate]);
            }
        }

        $filterParts = [];

        if ($search !== '') {
            $query->where(function ($q) use ($search) {
                $q->where('nama', 'like', "%{$search}%")
                    ->orWhere('area', 'like', "%{$search}%")
                    ->orWhere('nomer_si', 'like', "%{$search}%");
            });
            $filterParts[] = ($lang === 'en' ? 'Search: ' : 'Cari: ').$search;
        }

        if ($area !== '' && strtolower($area) !== 'all') {
            $query->where('area', $area);
            $filterParts[] = 'Area: '.$area;
        }

        if ($status !== '' && strtolower($status) !== 'all') {
            $query->whereRaw('UPPER(TRIM(COALESCE(status, \'\'))) = ?', [strtoupper($status)]);
            $filterParts[] = 'Status: '.strtoupper($status);
        }

        $rows = $this->enrichAbsensiWithEmployees(
            $query
                ->select($this->absensiColumns())
                ->orderByRaw("{$effectiveDateSql} DESC")
                ->orderBy('nama')
                ->orderByDesc('waktu_masuk')
                ->get()
        );

        return $exporter->download(
            $rows,
            $lang,
            $periodLabel,
            $filenameSlug,
            $filterParts !== [] ? implode(', ', $filterParts) : null,
        );
    }

    /**
     * Prefer DATE(waktu_masuk) over tanggal so AppSheet edit-date overwrites never shift a record to the wrong day.
     */
    private function absensiEffectiveDateSql(): string
    {
        return 'COALESCE(DATE(waktu_masuk), tanggal)';
    }

    /**
     * @return list<string>
     */
    private function absensiColumns(): array
    {
        return [
            'id_key',
            'nomer_si',
            'nama',
            'area',
            'tanggal',
            'bulan',
            'waktu_masuk',
            'waktu_pulang',
            'total_waktu_kerja',
            'selisih_jam_kerja',
            'status',
            'jam_overtime',
            'lembur',
            'tarif_ovt',
            'total_ovt',
            'approval_ovt',
            'status_kerja',
            'email',
            'maps_masuk',
            'maps_pulang',
            'keterangan',
        ];
    }

    private function enrichAbsensiWithEmployees(Collection $rows): Collection
    {
        $names = $rows
            ->pluck('nama')
            ->filter(fn ($name) => filled($name))
            ->map(fn ($name) => strtoupper(trim((string) $name)))
            ->unique()
            ->values()
            ->all();

        $employeeLookup = [];
        if ($names !== []) {
            $placeholders = implode(',', array_fill(0, count($names), '?'));
            $employeeLookup = DB::table('hr_manager_db_pegawai')
                ->select(['id_key', 'nama_karyawan', 'divisi', 'jabatan', 'email'])
                ->whereRaw("UPPER(TRIM(COALESCE(nama_karyawan, ''))) IN ({$placeholders})", $names)
                ->get()
                ->keyBy(fn ($emp) => strtoupper(trim((string) $emp->nama_karyawan)))
                ->all();
        }

        return $rows->map(function ($row) use ($employeeLookup) {
            $match = $employeeLookup[strtoupper(trim((string) ($row->nama ?? '')))] ?? null;
            $row->employee_id_key = $match->id_key ?? null;
            $row->project = $match->divisi ?? null;
            $row->jabatan = $match->jabatan ?? null;
            $row->email = $row->email ?: ($match->email ?? null);

            return $row;
        });
    }

    public function status(): Response
    {
        return $this->renderSubView('status', [
            'status_pkwt',
            'awal_pkwt',
            'akhir_pkwt',
            'masa_aktif',
            'hari_aktif',
            'tanggal_bergabung',
        ]);
    }

    public function jabatanArea(): Response
    {
        return $this->renderSubView('jabatan-area', [
            'level',
            'tanggal_bergabung',
        ]);
    }

    public function sim(): Response
    {
        return $this->renderSubView('sim', [
            'jenis_sim',
            'no_sim',
            'masa_berlaku',
            'awal_pkwt',
            'akhir_pkwt',
        ]);
    }

    public function bpjs(): Response
    {
        return $this->renderSubView('bpjs', [
            'bpjk_kes',
            'bpjs_tk',
            'no_npwp',
        ]);
    }

    public function payroll(): Response
    {
        return $this->renderSubView('payroll', [
            'nama_bank',
            'rekening',
            'nama_pemilik_rekening',
        ]);
    }

    private function renderSubView(string $section, array $extraColumns): Response
    {
        $baseColumns = [
            'id_key',
            'nama_karyawan',
            'nama_panggilan',
            'nip',
            'divisi',
            'jabatan',
            'area',
            'status',
        ];

        $columns = array_values(array_unique(array_merge($baseColumns, $extraColumns)));

        $employees = DB::table('hr_manager_db_pegawai')
            ->select($columns)
            ->orderByRaw("CASE WHEN nama_karyawan IS NULL OR nama_karyawan = '' THEN 1 ELSE 0 END")
            ->orderBy('nama_karyawan')
            ->get();

        if ($section === 'status') {
            $todayWib = Carbon::today('Asia/Jakarta');
            $today = Carbon::createFromDate($todayWib->year, $todayWib->month, $todayWib->day)->startOfDay();
            $employees = $employees->map(function ($row) use ($today) {
                $contract = $this->computeContractMetrics($row, $today);
                $row->status_kontrak = $contract['status_kontrak'];
                $row->sisa_hari = $contract['sisa_hari'];
                $row->sisa_masa_pkwt = $contract['sisa_hari'].' Hari';
                $row->lama_bergabung = $contract['lama_bergabung'];

                return $row;
            });
        } elseif ($section === 'sim') {
            $today = Carbon::today();
            $employees = $employees
                ->filter(fn ($row) => $this->computeContractMetrics($row, $today)['status_kontrak'] !== 'EXPIRED')
                ->map(function ($row) use ($today) {
                    $sim = $this->computeSimMetrics($row, $today);
                    $row->status_sim = $sim['status_sim'];
                    $row->sisa_sim_hari = $sim['sisa_sim_hari'];
                    $row->jenis_sim_label = $sim['jenis_sim_label'];

                    return $row;
                })
                ->values();
        }

        return Inertia::render('Karyawan/DaftarKaryawan/SubView', [
            'section' => $section,
            'employees' => $employees,
            'filters' => [
                'divisi' => $this->distinctValues('divisi'),
                'jabatan' => $this->distinctValues('jabatan'),
                'area' => $this->distinctValues('area'),
                'status' => $this->distinctValues('status'),
                'status_pkwt' => $this->distinctValues('status_pkwt'),
                'jenis_sim' => $this->distinctValues('jenis_sim'),
                'nama_bank' => $this->distinctValues('nama_bank'),
            ],
        ]);
    }

    public function index(): Response
    {
        $todayWib = Carbon::today('Asia/Jakarta');
        $today = Carbon::createFromDate($todayWib->year, $todayWib->month, $todayWib->day)->startOfDay();

        $rows = DB::table('hr_manager_db_pegawai')
            ->select([
                'id_key',
                'nama_karyawan',
                'nama_panggilan',
                'nip',
                'divisi',
                'jabatan',
                'level',
                'area',
                'jenis_kelamin',
                'no_ponsel',
                'email',
                'tanggal_bergabung',
                'status',
                'status_pkwt',
                'awal_pkwt',
                'akhir_pkwt',
                'masa_aktif',
                'hari_aktif',
                'jenis_sim',
                'masa_berlaku',
            ])
            ->orderByRaw("CASE WHEN nama_karyawan IS NULL OR nama_karyawan = '' THEN 1 ELSE 0 END")
            ->orderBy('nama_karyawan')
            ->get()
            ->map(function ($row) use ($today) {
                $contract = $this->computeContractMetrics($row, $today);
                $sisaKontrakKerja = $contract['sisa_hari'];

                return [
                    'id_key' => $row->id_key,
                    'nama_karyawan' => $row->nama_karyawan,
                    'nama_panggilan' => $row->nama_panggilan,
                    'nip' => $row->nip,
                    'divisi' => $row->divisi,
                    'jabatan' => $row->jabatan,
                    'level' => $row->level,
                    'area' => $row->area,
                    'jenis_kelamin' => $row->jenis_kelamin,
                    'no_ponsel' => $row->no_ponsel,
                    'email' => $row->email,
                    'tanggal_bergabung' => $row->tanggal_bergabung,
                    'status' => $row->status,
                    'status_kontrak' => $contract['status_kontrak'],
                    'status_pkwt' => $row->status_pkwt,
                    'awal_pkwt' => $row->awal_pkwt,
                    'akhir_pkwt' => $row->akhir_pkwt,
                    'sisa_kontrak_kerja' => $sisaKontrakKerja,
                    'sisa_masa_pkwt' => "{$sisaKontrakKerja} Hari",
                    'masa_aktif' => $row->masa_aktif,
                    'hari_aktif' => $row->hari_aktif,
                    'jenis_sim' => $row->jenis_sim,
                    'masa_berlaku' => $row->masa_berlaku,
                ];
            });

        $filled = fn (string $column) => DB::table('hr_manager_db_pegawai')
            ->whereNotNull($column)
            ->where($column, '!=', '')
            ->count();

        $countBy = fn (string $column) => DB::table('hr_manager_db_pegawai')
            ->selectRaw("COALESCE(NULLIF($column, ''), 'BELUM DIISI') as label, COUNT(*) as value")
            ->groupBy('label')
            ->orderByDesc('value')
            ->limit(12)
            ->get();

        return Inertia::render('Karyawan/DaftarKaryawan/Index', [
            'employees' => $rows,
            'summary' => [
                'total' => $rows->count(),
                'aktif' => $rows->where('status_kontrak', 'AKTIF')->count(),
                'hampirExpired' => $rows->where('status_kontrak', 'HAMPIR EXPIRED')->count(),
                'tetap' => $rows->where('status_kontrak', 'TETAP')->count(),
                'expired' => $rows->where('status_kontrak', 'EXPIRED')->count(),
                'driver' => $rows->where('jabatan', 'DRIVER')->count(),
                'helper' => $rows->where('jabatan', 'HELPER')->count(),
                'kontakTerisi' => $filled('no_ponsel'),
            ],
            'distributions' => [
                'divisi' => $countBy('divisi'),
                'jabatan' => $countBy('jabatan'),
                'area' => $countBy('area'),
                'status' => $countBy('status'),
            ],
            'filters' => [
                'divisi' => $this->distinctValues('divisi'),
                'jabatan' => $this->distinctValues('jabatan'),
                'area' => $this->distinctValues('area'),
                'status' => $this->distinctValues('status'),
                'status_pkwt' => $this->distinctValues('status_pkwt'),
            ],
        ]);
    }

    public function exportCsv(Request $request): StreamedResponse
    {
        $availableColumns = Schema::getColumnListing('hr_manager_db_pegawai');
        $selectedColumns = collect($this->csvColumns)
            ->pluck(1)
            ->filter(fn (string $column) => in_array($column, $availableColumns, true))
            ->unique()
            ->values()
            ->all();

        $query = DB::table('hr_manager_db_pegawai')
            ->select($selectedColumns);

        $search = trim((string) $request->query('search', ''));

        if ($search !== '') {
            $query->where(function ($query) use ($search) {
                foreach (['nama_karyawan', 'nama_panggilan', 'nip', 'divisi', 'jabatan', 'area', 'no_ponsel', 'email'] as $column) {
                    $query->orWhere($column, 'like', "%{$search}%");
                }
            });
        }

        foreach (['divisi', 'jabatan', 'area', 'status', 'status_pkwt'] as $filter) {
            $value = trim((string) $request->query($filter, 'all'));

            if ($value !== '' && strtolower($value) !== 'all') {
                $query->where($filter, $value);
            }
        }

        $headers = collect($this->csvColumns)->pluck(0)->all();
        $columns = $this->csvColumns;

        return response()->streamDownload(function () use ($query, $headers, $columns) {
            $output = fopen('php://output', 'wb');
            fwrite($output, "\xEF\xBB\xBF");
            fputcsv($output, $headers, ';');

            foreach ($query->orderBy('nama_karyawan')->lazy(500) as $row) {
                $values = (array) $row;
                fputcsv($output, array_map(
                    fn (array $column) => $values[$column[1]] ?? '',
                    $columns,
                ), ';');
            }

            fclose($output);
        }, 'data-karyawan-'.now()->format('Ymd-His').'.csv', [
            'Content-Type' => 'text/csv; charset=UTF-8',
            'Cache-Control' => 'no-store, no-cache, must-revalidate, max-age=0',
            'X-Accel-Buffering' => 'no',
            'X-Content-Type-Options' => 'nosniff',
        ]);
    }

    public function archive(): Response
    {
        $rows = DB::table('hr_manager_db_pegawai')
            ->select([
                'id_key',
                'nama_karyawan',
                'nama_panggilan',
                'nip',
                'divisi',
                'jabatan',
                'level',
                'area',
                'jenis_kelamin',
                'no_ponsel',
                'email',
                'tanggal_bergabung',
                'status',
                'status_pkwt',
                'akhir_pkwt',
                'masa_aktif',
                'hari_aktif',
                'jenis_sim',
                'masa_berlaku',
            ])
            ->where(function ($query) {
                foreach ($this->inactiveStatuses as $status) {
                    $query->orWhereRaw('UPPER(TRIM(status)) = ?', [$status]);
                }
            })
            ->orderByRaw("CASE WHEN nama_karyawan IS NULL OR nama_karyawan = '' THEN 1 ELSE 0 END")
            ->orderBy('nama_karyawan')
            ->get()
            ->map(fn ($row) => [
                'id_key' => $row->id_key,
                'nama_karyawan' => $row->nama_karyawan,
                'nama_panggilan' => $row->nama_panggilan,
                'nip' => $row->nip,
                'divisi' => $row->divisi,
                'jabatan' => $row->jabatan,
                'level' => $row->level,
                'area' => $row->area,
                'jenis_kelamin' => $row->jenis_kelamin,
                'no_ponsel' => $row->no_ponsel,
                'email' => $row->email,
                'tanggal_bergabung' => $row->tanggal_bergabung,
                'status' => $row->status,
                'status_pkwt' => $row->status_pkwt,
                'akhir_pkwt' => $row->akhir_pkwt,
                'masa_aktif' => $row->masa_aktif,
                'hari_aktif' => $row->hari_aktif,
                'jenis_sim' => $row->jenis_sim,
                'masa_berlaku' => $row->masa_berlaku,
            ]);

        return Inertia::render('Karyawan/DaftarKaryawan/Archive', [
            'employees' => $rows,
            'filters' => [
                'divisi' => $this->distinctValues('divisi'),
                'jabatan' => $this->distinctValues('jabatan'),
                'area' => $this->distinctValues('area'),
                'status' => $rows->pluck('status')->filter()->unique()->sort()->values()->all(),
            ],
        ]);
    }

    public function show(string $id): Response
    {
        $employee = DB::table('hr_manager_db_pegawai')
            ->select($this->detailColumns)
            ->where('id_key', $id)
            ->first();

        abort_if(! $employee, 404);

        return Inertia::render('Karyawan/DaftarKaryawan/Detail', [
            'employee' => $employee,
        ]);
    }

    public function create(): Response
    {
        return Inertia::render('Karyawan/DaftarKaryawan/Form', [
            'mode' => 'create',
            'employee' => $this->blankEmployee(),
            'options' => $this->formOptions(),
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $data = $this->validatedData($request);
        $data['id_key'] = $this->newEmployeeKey();

        DB::table('hr_manager_db_pegawai')->insert($data);

        return redirect()
            ->route('daftar-karyawan.show', $data['id_key'])
            ->with('success', 'Data karyawan berhasil ditambahkan.');
    }

    public function edit(string $id): Response
    {
        $employee = DB::table('hr_manager_db_pegawai')
            ->select($this->detailColumns)
            ->where('id_key', $id)
            ->first();

        abort_if(! $employee, 404);

        return Inertia::render('Karyawan/DaftarKaryawan/Form', [
            'mode' => 'edit',
            'employee' => $employee,
            'options' => $this->formOptions(),
        ]);
    }

    public function update(Request $request, string $id): RedirectResponse
    {
        abort_unless(DB::table('hr_manager_db_pegawai')->where('id_key', $id)->exists(), 404);

        $data = $this->validatedData($request);
        unset($data['id_key']);

        DB::table('hr_manager_db_pegawai')
            ->where('id_key', $id)
            ->update($data);

        return redirect()
            ->route('daftar-karyawan.show', $id)
            ->with('success', 'Data karyawan berhasil diperbarui.');
    }

    public function destroy(string $id): RedirectResponse
    {
        DB::table('hr_manager_db_pegawai')
            ->where('id_key', $id)
            ->delete();

        return redirect()
            ->route('daftar-karyawan.index')
            ->with('success', 'Data karyawan berhasil dihapus.');
    }

    private function parseFlexibleDate(?string $value): ?Carbon
    {
        $text = trim((string) $value);
        if ($text === '' || str_starts_with($text, '0000-00-00')) {
            return null;
        }

        if (preg_match('/^(\d{4})-(\d{2})-(\d{2})/', $text, $match)) {
            return checkdate((int) $match[2], (int) $match[3], (int) $match[1])
                ? Carbon::createFromDate((int) $match[1], (int) $match[2], (int) $match[3])->startOfDay()
                : null;
        }

        if (preg_match('/^(\d{1,2})[-\/](\d{1,2})[-\/](\d{4})/', $text, $match)) {
            $first = (int) $match[1];
            $second = (int) $match[2];
            $year = (int) $match[3];

            if ($first > 12 && $second <= 12) {
                [$month, $day] = [$second, $first];
            } else {
                [$month, $day] = [$first, $second];
            }

            return checkdate($month, $day, $year)
                ? Carbon::createFromDate($year, $month, $day)->startOfDay()
                : null;
        }

        return null;
    }

    /**
     * @return array{status_kontrak: string, sisa_hari: int, lama_bergabung: ?string}
     */
    private function computeContractMetrics(object $row, Carbon $today): array
    {
        $awalBlank = trim((string) ($row->awal_pkwt ?? '')) === '';
        $akhirBlank = trim((string) ($row->akhir_pkwt ?? '')) === '';

        if ($awalBlank && $akhirBlank) {
            $sisaHari = 0;
            $statusKontrak = 'TETAP';
        } else {
            $akhirDate = $this->parseFlexibleDate($row->akhir_pkwt ?? null);
            $sisaHari = $akhirDate ? (int) $today->diffInDays($akhirDate, false) : 0;

            if ($sisaHari <= 0) {
                $statusKontrak = 'EXPIRED';
            } elseif ($sisaHari <= 30) {
                $statusKontrak = 'HAMPIR EXPIRED';
            } else {
                $statusKontrak = 'AKTIF';
            }
        }

        $lamaBergabung = null;
        $joinDate = $this->parseFlexibleDate($row->tanggal_bergabung ?? null);
        if ($joinDate) {
            // AppSheet formula: totalMonths = 12 * (YEAR(TODAY()) - YEAR([tanggal_bergabung])) + MONTH(TODAY()) - MONTH([tanggal_bergabung])
            $totalMonths = (12 * ($today->year - $joinDate->year)) + ($today->month - $joinDate->month);
            $years = (int) floor($totalMonths / 12);
            $months = $totalMonths % 12;

            if ($years === 0) {
                $lamaBergabung = "{$months} Bulan";
            } else {
                $lamaBergabung = "{$years} Tahun".($months > 0 ? " {$months} Bulan" : '');
            }
        }

        return [
            'status_kontrak' => $statusKontrak,
            'sisa_hari' => $sisaHari,
            'lama_bergabung' => $lamaBergabung,
        ];
    }

    /**
     * @return array{status_sim: string, sisa_sim_hari: int, jenis_sim_label: string}
     */
    private function computeSimMetrics(object $row, Carbon $today): array
    {
        $expiryDate = $this->parseFlexibleDate($row->masa_berlaku ?? null);
        $sisaHari = $expiryDate ? (int) $today->diffInDays($expiryDate, false) : 0;

        if ($sisaHari <= 0) {
            $statusSim = 'EXPIRED';
        } elseif ($sisaHari <= 30) {
            $statusSim = 'HAMPIR EXPIRED';
        } else {
            $statusSim = 'AKTIF';
        }

        $jenis = trim((string) ($row->jenis_sim ?? ''));

        return [
            'status_sim' => $statusSim,
            'sisa_sim_hari' => $sisaHari,
            'jenis_sim_label' => $jenis !== '' ? $jenis : 'NONE',
        ];
    }

    private function distinctValues(string $column): array
    {
        return DB::table('hr_manager_db_pegawai')
            ->whereNotNull($column)
            ->where($column, '!=', '')
            ->distinct()
            ->orderBy($column)
            ->pluck($column)
            ->values()
            ->all();
    }

    private function validatedData(Request $request): array
    {
        return $request->validate([
            'nama_karyawan' => ['nullable', 'string', 'max:255'],
            'nama_panggilan' => ['nullable', 'string', 'max:255'],
            'nip' => ['nullable', 'string', 'max:255'],
            'divisi' => ['nullable', 'string', 'max:255'],
            'jabatan' => ['nullable', 'string', 'max:255'],
            'level' => ['nullable', 'string', 'max:255'],
            'area' => ['nullable', 'string', 'max:255'],
            'agama' => ['nullable', 'string', 'max:255'],
            'jenis_kelamin' => ['nullable', 'string', 'max:255'],
            'tempat_lahir' => ['nullable', 'string', 'max:255'],
            'tanggal_lahir' => ['nullable', 'string', 'max:255'],
            'umur' => ['nullable', 'string', 'max:255'],
            'no_ponsel' => ['nullable', 'string', 'max:255'],
            'no_ktp' => ['nullable', 'string', 'max:255'],
            'no_kartu_keluarga' => ['nullable', 'string', 'max:255'],
            'alamat_sesuai_ktp' => ['nullable', 'string'],
            'alamat_domisili' => ['nullable', 'string'],
            'status_pernikahan' => ['nullable', 'string', 'max:255'],
            'email' => ['nullable', 'string', 'max:255'],
            'tanggal_bergabung' => ['nullable', 'string', 'max:255'],
            'awal_pkwt' => ['nullable', 'string', 'max:255'],
            'status_pkwt' => ['nullable', 'string', 'max:255'],
            'akhir_pkwt' => ['nullable', 'string', 'max:255'],
            'masa_aktif' => ['nullable', 'string', 'max:255'],
            'hari_aktif' => ['nullable', 'string', 'max:255'],
            'jenis_sim' => ['nullable', 'string', 'max:255'],
            'no_sim' => ['nullable', 'string', 'max:255'],
            'masa_berlaku' => ['nullable', 'string', 'max:255'],
            'status' => ['nullable', 'string', 'max:255'],
            'nama_bank' => ['nullable', 'string', 'max:255'],
            'rekening' => ['nullable', 'string', 'max:255'],
            'nama_pemilik_rekening' => ['nullable', 'string', 'max:255'],
            'pendidikan' => ['nullable', 'string', 'max:255'],
            'nama_sekolah_universitas' => ['nullable', 'string', 'max:255'],
            'fakultas' => ['nullable', 'string', 'max:255'],
            'jurusan' => ['nullable', 'string', 'max:255'],
            'no_npwp' => ['nullable', 'string', 'max:255'],
            'bpjk_kes' => ['nullable', 'string', 'max:255'],
            'bpjs_tk' => ['nullable', 'string', 'max:255'],
            'ukuran_baju' => ['nullable', 'string', 'max:255'],
            'ukuran_sepatu' => ['nullable', 'string', 'max:255'],
            'keterangan' => ['nullable', 'string'],
        ]);
    }

    private function newEmployeeKey(): string
    {
        do {
            $key = (string) Str::uuid();
        } while (DB::table('hr_manager_db_pegawai')->where('id_key', $key)->exists());

        return $key;
    }

    private function blankEmployee(): array
    {
        return collect($this->detailColumns)
            ->mapWithKeys(fn ($column) => [$column => ''])
            ->all();
    }

    private function formOptions(): array
    {
        return [
            'divisi' => $this->distinctValues('divisi'),
            'jabatan' => $this->distinctValues('jabatan'),
            'level' => $this->distinctValues('level'),
            'area' => $this->distinctValues('area'),
            'agama' => $this->distinctValues('agama'),
            'jenis_kelamin' => $this->distinctValues('jenis_kelamin'),
            'status_pernikahan' => $this->distinctValues('status_pernikahan'),
            'status_pkwt' => $this->distinctValues('status_pkwt'),
            'status' => $this->distinctValues('status'),
            'jenis_sim' => $this->distinctValues('jenis_sim'),
            'nama_bank' => $this->distinctValues('nama_bank'),
            'pendidikan' => $this->distinctValues('pendidikan'),
        ];
    }
}
