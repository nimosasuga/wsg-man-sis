<?php

namespace Tests\Feature;

use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class DaftarKaryawanHubTest extends TestCase
{
    protected function setUp(): void
    {
        parent::setUp();

        Schema::create('hr_manager_db_pegawai', function (Blueprint $table) {
            foreach ([
                'id_key', 'nama_karyawan', 'nama_panggilan', 'nip', 'divisi', 'jabatan', 'level', 'area',
                'jenis_kelamin', 'no_ponsel', 'email', 'tanggal_bergabung', 'status', 'status_pkwt',
                'awal_pkwt', 'akhir_pkwt', 'masa_aktif', 'hari_aktif', 'jenis_sim', 'no_sim',
                'masa_berlaku', 'bpjk_kes', 'bpjs_tk', 'no_npwp', 'nama_bank', 'rekening',
                'nama_pemilik_rekening',
            ] as $column) {
                $table->string($column)->nullable();
            }
        });

        Schema::create('operasional_absen', function (Blueprint $table) {
            foreach ([
                'id_key', 'nomer_si', 'nama', 'area', 'tanggal', 'bulan', 'waktu_masuk', 'waktu_pulang',
                'total_waktu_kerja', 'selisih_jam_kerja', 'status', 'jam_overtime', 'lembur', 'tarif_ovt',
                'total_ovt', 'approval_ovt', 'status_kerja', 'email', 'maps_masuk', 'maps_pulang',
                'keterangan',
            ] as $column) {
                $table->string($column)->nullable();
            }
        });

        DB::table('hr_manager_db_pegawai')->insert([
            [
                'id_key' => 'emp-1',
                'nama_karyawan' => 'Budi Santoso',
                'nip' => 'WSG-001',
                'divisi' => 'OPERASIONAL',
                'jabatan' => 'DRIVER',
                'area' => 'SURABAYA',
                'status' => 'AKTIF',
                'status_pkwt' => 'PKWT',
                'jenis_sim' => 'B2 UMUM',
                'bpjk_kes' => '00012345',
                'rekening' => '1234567890',
                'nama_bank' => 'BCA',
            ],
            [
                'id_key' => 'emp-2',
                'nama_karyawan' => 'Siti Aminah',
                'nip' => 'WSG-002',
                'divisi' => 'HO',
                'jabatan' => 'ADMIN',
                'area' => 'JAKARTA',
                'status' => 'HAMPIR EXPIRED',
                'status_pkwt' => 'TETAP',
                'jenis_sim' => null,
                'bpjk_kes' => null,
                'rekening' => null,
                'nama_bank' => null,
            ],
        ]);

        DB::table('operasional_absen')->insert([
            [
                'id_key' => 'abs-1',
                'nama' => 'Budi Santoso',
                'area' => 'SURABAYA',
                'tanggal' => '2026-12-20',
                'bulan' => 'L.Desember',
                'waktu_masuk' => '2026-12-20 08:00:00',
                'status' => 'MASUK',
                'jam_overtime' => '02:00',
            ],
            [
                'id_key' => 'abs-2',
                'nama' => 'Siti Aminah',
                'area' => 'JAKARTA',
                'tanggal' => '2026-12-19',
                'bulan' => 'L.Desember',
                'waktu_masuk' => '2026-12-19 08:15:00',
                'status' => 'BERANGKAT LUAR KOTA',
                'jam_overtime' => '0',
            ],
        ]);
    }

    public function test_hub_returns_aggregated_metrics(): void
    {
        $this->withoutMiddleware()
            ->get('/daftar-karyawan')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Karyawan/DaftarKaryawan/Hub')
                ->where('metrics.totalPegawai', 2)
                ->where('metrics.tetap', 2)
                ->where('metrics.totalAbsensi', 2)
                ->where('metrics.totalArea', 2)
                ->where('metrics.simTerisi', 1)
                ->where('metrics.bpjsTerisi', 1)
                ->where('metrics.rekeningTerisi', 1));
    }

    public function test_status_virtual_formula_matches_appsheet(): void
    {
        $today = now()->startOfDay();
        DB::table('hr_manager_db_pegawai')->delete();
        DB::table('hr_manager_db_pegawai')->insert([
            [
                'id_key' => 'st-1',
                'nama_karyawan' => 'Tetap Pegawai',
                'tanggal_bergabung' => $today->copy()->subYears(2)->subMonths(3)->format('Y-m-d'),
                'awal_pkwt' => null,
                'akhir_pkwt' => null,
            ],
            [
                'id_key' => 'st-2',
                'nama_karyawan' => 'Expired US Format',
                'tanggal_bergabung' => $today->copy()->subMonths(6)->format('Y-m-d'),
                'awal_pkwt' => '',
                'akhir_pkwt' => $today->copy()->subDays(10)->format('m-d-Y'),
            ],
            [
                'id_key' => 'st-3',
                'nama_karyawan' => 'Hampir Expired Pegawai',
                'tanggal_bergabung' => null,
                'awal_pkwt' => $today->copy()->subYear()->format('Y-m-d'),
                'akhir_pkwt' => $today->copy()->addDays(10)->format('Y-m-d'),
            ],
            [
                'id_key' => 'st-4',
                'nama_karyawan' => 'Aktif Pegawai',
                'tanggal_bergabung' => null,
                'awal_pkwt' => $today->copy()->subYear()->format('Y-m-d'),
                'akhir_pkwt' => $today->copy()->addDays(41)->format('Y-m-d'),
            ],
        ]);

        $this->withoutMiddleware()
            ->get('/daftar-karyawan/status')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Karyawan/DaftarKaryawan/SubView')
                ->where('section', 'status')
                ->where('employees.0.nama_karyawan', 'Aktif Pegawai')
                ->where('employees.0.status_kontrak', 'AKTIF')
                ->where('employees.0.sisa_hari', 41)
                ->where('employees.1.nama_karyawan', 'Expired US Format')
                ->where('employees.1.status_kontrak', 'EXPIRED')
                ->where('employees.1.sisa_hari', -10)
                ->where('employees.2.nama_karyawan', 'Hampir Expired Pegawai')
                ->where('employees.2.status_kontrak', 'HAMPIR EXPIRED')
                ->where('employees.2.sisa_hari', 10)
                ->where('employees.3.nama_karyawan', 'Tetap Pegawai')
                ->where('employees.3.status_kontrak', 'TETAP')
                ->where('employees.3.sisa_hari', 0)
                ->where('employees.3.lama_bergabung', '2 Tahun 3 Bulan'));
    }

    public function test_sim_virtual_status_matches_appsheet(): void
    {
        $today = now()->startOfDay();
        DB::table('hr_manager_db_pegawai')->delete();
        DB::table('hr_manager_db_pegawai')->insert([
            [
                'id_key' => 'sim-1',
                'nama_karyawan' => 'SIM Aktif',
                'awal_pkwt' => null,
                'akhir_pkwt' => null,
                'jenis_sim' => 'BII UMUM',
                'masa_berlaku' => $today->copy()->addDays(120)->format('Y-m-d'),
            ],
            [
                'id_key' => 'sim-2',
                'nama_karyawan' => 'SIM Hampir Expired',
                'awal_pkwt' => null,
                'akhir_pkwt' => null,
                'jenis_sim' => 'A',
                'masa_berlaku' => $today->copy()->addDays(15)->format('Y-m-d'),
            ],
            [
                'id_key' => 'sim-3',
                'nama_karyawan' => 'SIM Kosong',
                'awal_pkwt' => null,
                'akhir_pkwt' => null,
                'jenis_sim' => '',
                'masa_berlaku' => null,
            ],
            [
                'id_key' => 'sim-4',
                'nama_karyawan' => 'Kontrak Expired Excluded',
                'awal_pkwt' => $today->copy()->subYear()->format('Y-m-d'),
                'akhir_pkwt' => $today->copy()->subDays(5)->format('Y-m-d'),
                'jenis_sim' => 'BI',
                'masa_berlaku' => $today->copy()->addDays(200)->format('Y-m-d'),
            ],
        ]);

        $this->withoutMiddleware()
            ->get('/daftar-karyawan/sim')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Karyawan/DaftarKaryawan/SubView')
                ->where('section', 'sim')
                ->has('employees', 3)
                ->where('employees.0.status_sim', 'AKTIF')
                ->where('employees.0.sisa_sim_hari', 120)
                ->where('employees.0.jenis_sim_label', 'BII UMUM')
                ->where('employees.1.status_sim', 'HAMPIR EXPIRED')
                ->where('employees.1.sisa_sim_hari', 15)
                ->where('employees.2.status_sim', 'EXPIRED')
                ->where('employees.2.jenis_sim_label', 'NONE'));
    }

    public function test_sub_menu_routes_resolve_before_wildcard_show(): void
    {
        $this->withoutMiddleware()
            ->get('/daftar-karyawan/database')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page->component('Karyawan/DaftarKaryawan/Index'));

        foreach (['status', 'jabatan-area', 'sim', 'bpjs', 'payroll'] as $section) {
            $this->withoutMiddleware()
                ->get("/daftar-karyawan/{$section}")
                ->assertOk()
                ->assertInertia(fn (Assert $page) => $page
                    ->component('Karyawan/DaftarKaryawan/SubView')
                    ->where('section', $section));
        }

        $this->withoutMiddleware()
            ->get('/daftar-karyawan/absensi?status=MASUK')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Karyawan/DaftarKaryawan/Absensi')
                ->where('summary.total', 1)
                ->where('summary.masuk', 1)
                ->where('summary.lembur', 1)
                ->where('records.data.0.employee_id_key', 'emp-1')
                ->where('records.data.0.project', 'OPERASIONAL')
                ->where('records.data.0.jabatan', 'DRIVER'));
    }
}
