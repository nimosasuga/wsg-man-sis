<?php

use App\Http\Controllers\Approval\NeedApprovalController;
use App\Http\Controllers\Biaya\BiayaController;
use App\Http\Controllers\BusinessControlController;
use App\Http\Controllers\DashboardController;
use App\Http\Controllers\DatabaseManagerController;
use App\Http\Controllers\Finance\DokumenInvoiceController;
use App\Http\Controllers\GlobalSearchController;
use App\Http\Controllers\ImportExportController;
use App\Http\Controllers\Inventori\DaftarAssetController;
use App\Http\Controllers\Inventori\DaftarUnitController;
use App\Http\Controllers\Inventori\KirController;
use App\Http\Controllers\Inventori\PajakController;
use App\Http\Controllers\Inventori\StnkController;
use App\Http\Controllers\Karyawan\DaftarKaryawanController;
use App\Http\Controllers\Maintenance\RiwayatServiceController;
use App\Http\Controllers\ModuleCrudController;
use App\Http\Controllers\Operations\OnTheRoadController;
use App\Http\Controllers\ProfitUnit\ProfitUnitController;
use App\Http\Controllers\System\AccessControlController;
use App\Http\Controllers\System\DataHealthController;
use App\Http\Controllers\System\HeaderNotificationController;
use App\Http\Controllers\System\SystemActivityLogController;
use Illuminate\Support\Facades\Route;

Route::redirect('/', '/dashboard');

Route::middleware(['auth'])->group(function () {

    Route::get('/global-search', GlobalSearchController::class)->name('global-search');
    Route::get('/import-export', [ImportExportController::class, 'index'])->name('import-export.index');
    Route::get('/import-export/{module}/template', [ImportExportController::class, 'template'])->name('import-export.template');
    Route::get('/import-export/{module}/export', [ImportExportController::class, 'export'])->name('import-export.export');
    Route::post('/import-export/{module}/preview', [ImportExportController::class, 'preview'])->name('import-export.preview');
    Route::post('/import-export/{module}/commit', [ImportExportController::class, 'commit'])->name('import-export.commit');
    Route::middleware('role:super-admin')->prefix('database-manager')->name('database-manager.')->group(function () {
        Route::get('/', [DatabaseManagerController::class, 'index'])->name('index');
        Route::get('/create', [DatabaseManagerController::class, 'create'])->name('create');
        Route::post('/', [DatabaseManagerController::class, 'store'])->name('store');
        Route::get('/{table}/template', [DatabaseManagerController::class, 'template'])->name('template');
        Route::get('/{table}/export', [DatabaseManagerController::class, 'export'])->name('export');
        Route::get('/{table}/export-csv', [DatabaseManagerController::class, 'exportCsv'])->name('export-csv');
        Route::post('/{table}/empty/prepare', [DatabaseManagerController::class, 'prepareEmpty'])->name('empty.prepare');
        Route::delete('/{table}/empty', [DatabaseManagerController::class, 'empty'])->name('empty');
        Route::get('/{table}/import', [DatabaseManagerController::class, 'import'])->name('import');
        Route::post('/{table}/import/preview', [DatabaseManagerController::class, 'previewImport'])->name('import.preview');
        Route::post('/{table}/import/commit', [DatabaseManagerController::class, 'commitImport'])->name('import.commit');
        Route::get('/{table}/structure', [DatabaseManagerController::class, 'structure'])->name('structure');
        Route::get('/{table}/structure/preview', [DatabaseManagerController::class, 'redirectStructurePreview'])->name('structure.preview.redirect');
        Route::get('/{table}/structure/add/preview', [DatabaseManagerController::class, 'redirectStructurePreview'])->name('structure.add.preview.redirect');
        Route::post('/{table}/structure/preview', [DatabaseManagerController::class, 'previewStructure'])->name('structure.preview');
        Route::post('/{table}/structure/add/preview', [DatabaseManagerController::class, 'previewAddColumn'])->name('structure.add.preview');
        Route::post('/{table}/structure/add', [DatabaseManagerController::class, 'storeAddColumn'])->name('structure.add.store');
        Route::put('/{table}/structure', [DatabaseManagerController::class, 'updateStructure'])->name('structure.update');
        Route::get('/{table}', [DatabaseManagerController::class, 'show'])->name('show');
    });
    Route::get('/notifications', [HeaderNotificationController::class, 'index'])->name('notifications.index');
    Route::put('/notifications/read-all', [HeaderNotificationController::class, 'markAllRead'])->name('notifications.read-all');
    Route::put('/notifications/{notification}/read', [HeaderNotificationController::class, 'markRead'])->name('notifications.read');
    Route::middleware('role:super-admin')->prefix('module-records')->name('module-records.')->group(function () {
        Route::get('/', [ModuleCrudController::class, 'modules'])->name('modules');
        Route::get('/{module}', [ModuleCrudController::class, 'index'])->name('index');
        Route::get('/{module}/create', [ModuleCrudController::class, 'create'])->name('create');
        Route::post('/{module}', [ModuleCrudController::class, 'store'])->name('store');
        Route::get('/{module}/{id}/edit', [ModuleCrudController::class, 'edit'])->name('edit');
        Route::put('/{module}/{id}', [ModuleCrudController::class, 'update'])->name('update');
        Route::delete('/{module}/{id}', [ModuleCrudController::class, 'destroy'])->name('destroy');
    });

    Route::get('/dashboard', [DashboardController::class, 'index'])->middleware('permission:dashboard.view')->name('dashboard');
    Route::get('/api/dashboard/fat-status', [DashboardController::class, 'fatStatusApi'])->middleware('permission:dashboard.view')->name('api.dashboard.fat-status');

    Route::get('/business-control/performance', [BusinessControlController::class, 'performance'])->middleware('permission:dashboard.view')->name('business-control.performance');
    Route::get('/business-control/health', [BusinessControlController::class, 'health'])->middleware('permission:dashboard.view')->name('business-control.health');
    Route::get('/business-control/fat-primary', [BusinessControlController::class, 'fatDocumentsPrimary'])->middleware('permission:dashboard.view')->name('business-control.fat-primary');
    Route::get('/business-control/fat-primary/{id}', [BusinessControlController::class, 'fatDocumentsPrimaryDetail'])->middleware('permission:dashboard.view')->name('business-control.fat-primary.detail');
    Route::get('/business-control/fat-secondary', [BusinessControlController::class, 'fatDocumentsSecondary'])->middleware('permission:dashboard.view')->name('business-control.fat-secondary');
    Route::get('/business-control/fat-secondary/{id}', [BusinessControlController::class, 'fatDocumentsSecondaryDetail'])->middleware('permission:dashboard.view')->name('business-control.fat-secondary.detail');
    Route::get('/api/primary-editor/{id}', [BusinessControlController::class, 'primaryEditor'])->middleware('permission:dashboard.view')->name('api.primary-editor');

    Route::prefix('biaya')->name('biaya.')->middleware('permission:biaya.view')->group(function () {
        Route::get('/', [BiayaController::class, 'index'])->name('index');
        Route::get('/unit/{nopol}', [BiayaController::class, 'unitDetail'])->name('unit.detail');
        Route::get('/{slug}', [BiayaController::class, 'category'])->name('category');
        Route::get('/{slug}/{id}', [BiayaController::class, 'detail'])->name('detail');
    });

    Route::middleware('permission:profit-unit.view')->group(function () {
        Route::get('/profit-unit', [ProfitUnitController::class, 'index'])->name('profit-unit.index');
        Route::get('/profit-unit/primary', [ProfitUnitController::class, 'primary'])->name('profit-unit.primary');
        Route::get('/profit-unit/primary/table', [ProfitUnitController::class, 'primaryTable'])->name('profit-unit.primary.table');
        Route::get('/profit-unit/primary/table/{id}', [ProfitUnitController::class, 'primaryDetail'])->name('profit-unit.primary.detail');
        Route::get('/profit-unit/secondary', [ProfitUnitController::class, 'secondary'])->name('profit-unit.secondary');
        Route::get('/profit-unit/secondary/table', [ProfitUnitController::class, 'secondaryTable'])->name('profit-unit.secondary.table');
        Route::get('/profit-unit/secondary/table/{id}', [ProfitUnitController::class, 'secondaryDetail'])->name('profit-unit.secondary.detail');
        Route::get('/profit-unit/rental', [ProfitUnitController::class, 'rental'])->name('profit-unit.rental');
        Route::get('/profit-unit/rental/table', [ProfitUnitController::class, 'rentalTable'])->name('profit-unit.rental.table');
        Route::get('/profit-unit/rental/table/{id}', [ProfitUnitController::class, 'rentalDetail'])->name('profit-unit.rental.detail');
        Route::get('/profit-unit/lcl', [ProfitUnitController::class, 'lcl'])->name('profit-unit.lcl');
        Route::get('/profit-unit/lcl/table', [ProfitUnitController::class, 'lclTable'])->name('profit-unit.lcl.table');
        Route::get('/profit-unit/lcl/table/{id}', [ProfitUnitController::class, 'lclDetail'])->name('profit-unit.lcl.detail');
    });

    Route::middleware('permission:approval.view')->group(function () {
        Route::get('/need-approval', [NeedApprovalController::class, 'index'])->name('need-approval.index');
        Route::get('/need-approval/outstanding', [NeedApprovalController::class, 'outstanding'])->name('need-approval.outstanding');
        Route::get('/need-approval/outstanding/{id}', [NeedApprovalController::class, 'outstandingDetail'])->name('need-approval.outstanding.detail');
        Route::post('/need-approval/outstanding/{id}/approve', [NeedApprovalController::class, 'approve'])->middleware('permission:approval.manage')->name('need-approval.approve');
        Route::post('/need-approval/outstanding/{id}/reject', [NeedApprovalController::class, 'reject'])->middleware('permission:approval.manage')->name('need-approval.reject');
    });

    Route::middleware('permission:on-the-road.view')->group(function () {
        Route::get('/on-the-road', [OnTheRoadController::class, 'index'])->name('on-the-road.index');
        Route::get('/on-the-road/position/{id}', [OnTheRoadController::class, 'positionDetail'])->name('on-the-road.position.detail');
        Route::get('/on-the-road/position/{id}/feed', [OnTheRoadController::class, 'positionFeed'])->name('on-the-road.position.feed');
        Route::get('/on-the-road/breakdown/{field}/{value}', [OnTheRoadController::class, 'breakdownTable'])->name('on-the-road.breakdown');
        Route::get('/on-the-road/{category}', [OnTheRoadController::class, 'table'])->name('on-the-road.table');
        Route::get('/on-the-road/{category}/{id}', [OnTheRoadController::class, 'detail'])->name('on-the-road.detail');
    });

    Route::middleware('permission:service.view')->group(function () {
        Route::get('/riwayat-service-unit', [RiwayatServiceController::class, 'index'])->name('riwayat-service-unit.index');
        Route::get('/riwayat-service-unit/service-umum', [RiwayatServiceController::class, 'serviceUmum'])->name('riwayat-service-unit.service-umum');
        Route::get('/riwayat-service-unit/service-ban', [RiwayatServiceController::class, 'serviceBan'])->name('riwayat-service-unit.service-ban');
    });
    Route::middleware('permission:service.manage')->group(function () {
        Route::get('/riwayat-service-unit/service-umum/create', [RiwayatServiceController::class, 'createServiceUmum'])->name('riwayat-service-unit.service-umum.create');
        Route::post('/riwayat-service-unit/service-umum', [RiwayatServiceController::class, 'storeServiceUmum'])->name('riwayat-service-unit.service-umum.store');
        Route::get('/riwayat-service-unit/service-umum/{id}/edit', [RiwayatServiceController::class, 'editServiceUmum'])->name('riwayat-service-unit.service-umum.edit');
        Route::put('/riwayat-service-unit/service-umum/{id}', [RiwayatServiceController::class, 'updateServiceUmum'])->name('riwayat-service-unit.service-umum.update');
        Route::delete('/riwayat-service-unit/service-umum/{id}', [RiwayatServiceController::class, 'destroyServiceUmum'])->name('riwayat-service-unit.service-umum.destroy');
        Route::get('/riwayat-service-unit/service-ban/create', [RiwayatServiceController::class, 'createServiceBan'])->name('riwayat-service-unit.service-ban.create');
        Route::post('/riwayat-service-unit/service-ban', [RiwayatServiceController::class, 'storeServiceBan'])->name('riwayat-service-unit.service-ban.store');
        Route::get('/riwayat-service-unit/service-ban/{id}/edit', [RiwayatServiceController::class, 'editServiceBan'])->name('riwayat-service-unit.service-ban.edit');
        Route::put('/riwayat-service-unit/service-ban/{id}', [RiwayatServiceController::class, 'updateServiceBan'])->name('riwayat-service-unit.service-ban.update');
        Route::delete('/riwayat-service-unit/service-ban/{id}', [RiwayatServiceController::class, 'destroyServiceBan'])->name('riwayat-service-unit.service-ban.destroy');
    });
    Route::middleware('permission:service.view')->group(function () {
        Route::get('/riwayat-service-unit/service-umum/{id}', [RiwayatServiceController::class, 'serviceUmumDetail'])->name('riwayat-service-unit.service-umum.detail');
        Route::get('/riwayat-service-unit/service-ban/{id}', [RiwayatServiceController::class, 'serviceBanDetail'])->name('riwayat-service-unit.service-ban.detail');
    });
    Route::middleware('role:super-admin')->group(function () {
        Route::get('/system/activity-log', [SystemActivityLogController::class, 'index'])->name('system.activity-log.index');
        Route::get('/system/activity-log/user', [SystemActivityLogController::class, 'userActivity'])->name('system.activity-log.user');
        Route::get('/system/activity-log/user/{id}', [SystemActivityLogController::class, 'userActivityDetail'])->name('system.activity-log.user.detail');
        Route::get('/system/data-health', [DataHealthController::class, 'index'])->name('system.data-health');
        Route::get('/system/access-control', [AccessControlController::class, 'index'])->name('system.access-control.index');
        Route::get('/system/access-control/users/create', [AccessControlController::class, 'create'])->name('system.access-control.users.create');
        Route::post('/system/access-control/users', [AccessControlController::class, 'store'])->name('system.access-control.users.store');
        Route::get('/system/access-control/users/{user}', [AccessControlController::class, 'show'])->name('system.access-control.users.show');
        Route::get('/system/access-control/users/{user}/edit', [AccessControlController::class, 'edit'])->name('system.access-control.users.edit');
        Route::put('/system/access-control/users/{user}', [AccessControlController::class, 'update'])->name('system.access-control.users.update');
        Route::delete('/system/access-control/users/{user}', [AccessControlController::class, 'destroy'])->name('system.access-control.users.destroy');
        Route::put('/system/access-control/users/{user}/access', [AccessControlController::class, 'updateUserAccess'])->name('system.access-control.users.access');
        Route::put('/system/access-control/users/{user}/role', [AccessControlController::class, 'updateUserRole'])->name('system.access-control.users.role');
        Route::put('/system/access-control/roles/{role}/permissions', [AccessControlController::class, 'updateRolePermissions'])->name('system.access-control.roles.permissions');
    });

    Route::middleware('permission:employees.view')->group(function () {
        Route::get('/daftar-karyawan', [DaftarKaryawanController::class, 'hub'])->name('daftar-karyawan.index');
        Route::get('/daftar-karyawan/database', [DaftarKaryawanController::class, 'index'])->name('daftar-karyawan.database');
        Route::get('/daftar-karyawan/absensi', [DaftarKaryawanController::class, 'absensi'])->name('daftar-karyawan.absensi');
        Route::get('/daftar-karyawan/absensi/harian', [DaftarKaryawanController::class, 'absensiDaily'])->name('daftar-karyawan.absensi.daily');
        Route::get('/daftar-karyawan/absensi/export.xlsx', [DaftarKaryawanController::class, 'exportAbsensiExcel'])->name('daftar-karyawan.absensi.export-xlsx');
        Route::get('/daftar-karyawan/status', [DaftarKaryawanController::class, 'status'])->name('daftar-karyawan.status');
        Route::get('/daftar-karyawan/jabatan-area', [DaftarKaryawanController::class, 'jabatanArea'])->name('daftar-karyawan.jabatan-area');
        Route::get('/daftar-karyawan/sim', [DaftarKaryawanController::class, 'sim'])->name('daftar-karyawan.sim');
        Route::get('/daftar-karyawan/bpjs', [DaftarKaryawanController::class, 'bpjs'])->name('daftar-karyawan.bpjs');
        Route::get('/daftar-karyawan/payroll', [DaftarKaryawanController::class, 'payroll'])->name('daftar-karyawan.payroll');
        Route::get('/daftar-karyawan/export.csv', [DaftarKaryawanController::class, 'exportCsv'])->name('daftar-karyawan.export-csv');
        Route::get('/daftar-karyawan/arsip', [DaftarKaryawanController::class, 'archive'])->name('daftar-karyawan.archive');
    });
    Route::middleware('permission:employees.manage')->group(function () {
        Route::get('/daftar-karyawan/create', [DaftarKaryawanController::class, 'create'])->name('daftar-karyawan.create');
        Route::post('/daftar-karyawan', [DaftarKaryawanController::class, 'store'])->name('daftar-karyawan.store');
        Route::get('/daftar-karyawan/{id}/edit', [DaftarKaryawanController::class, 'edit'])->name('daftar-karyawan.edit');
        Route::put('/daftar-karyawan/{id}', [DaftarKaryawanController::class, 'update'])->name('daftar-karyawan.update');
        Route::delete('/daftar-karyawan/{id}', [DaftarKaryawanController::class, 'destroy'])->name('daftar-karyawan.destroy');
    });
    Route::get('/daftar-karyawan/{id}', [DaftarKaryawanController::class, 'show'])
        ->middleware('permission:employees.view')
        ->name('daftar-karyawan.show');

    Route::prefix('inventori')->name('inventori.')->middleware('permission:inventory.view')->group(function () {
        Route::get('/daftar-unit', [DaftarUnitController::class, 'index'])->name('daftar-unit.index');
        Route::get('/daftar-unit/{category}', [DaftarUnitController::class, 'category'])->name('daftar-unit.category');
        Route::get('/daftar-asset', [DaftarAssetController::class, 'index'])->name('daftar-asset.index');
        Route::get('/daftar-asset/asset-ho', [DaftarAssetController::class, 'assetHo'])->name('daftar-asset.asset-ho');
        Route::get('/daftar-asset/asset-ho/{id}', [DaftarAssetController::class, 'assetHoDetail'])->name('daftar-asset.asset-ho.detail');
        Route::get('/daftar-asset/kendaraan-operasional', [DaftarAssetController::class, 'kendaraanOperasional'])->name('daftar-asset.kendaraan-operasional');
        Route::get('/daftar-asset/kendaraan-operasional/{id}', [DaftarAssetController::class, 'kendaraanOperasionalDetail'])->name('daftar-asset.kendaraan-operasional.detail');
        Route::get('/daftar-asset/toolkit', [DaftarAssetController::class, 'toolkit'])->name('daftar-asset.toolkit');
        Route::get('/daftar-asset/toolkit/{id}', [DaftarAssetController::class, 'toolkitDetail'])->name('daftar-asset.toolkit.detail');

        Route::get('/pajak', [PajakController::class, 'index'])->name('pajak.index');
        Route::get('/pajak/{id}', [PajakController::class, 'show'])->name('pajak.detail');

        Route::get('/stnk', [StnkController::class, 'index'])->name('stnk.index');
        Route::get('/stnk/{nopol}', [StnkController::class, 'show'])->name('stnk.detail');

        Route::get('/kir', [KirController::class, 'index'])->name('kir.index');
        Route::get('/kir/{nopol}', [KirController::class, 'show'])->name('kir.detail');
    });

    Route::prefix('finance')->name('finance.')->middleware('permission:finance-documents.view')->group(function () {
        Route::get('/dokumen-invoice', [DokumenInvoiceController::class, 'index'])->name('dokumen-invoice.index');
        Route::get('/dokumen-invoice/{id}', [DokumenInvoiceController::class, 'show'])->name('dokumen-invoice.detail');
    });
});

require __DIR__.'/auth.php';
