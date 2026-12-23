import React, { useEffect, useMemo, useState } from "react";
import { Head, Link, router, usePage } from "@inertiajs/react";
import {
    ArrowLeft,
    ArrowUpDown,
    BadgeCheck,
    CalendarClock,
    Download,
    Edit3,
    Eye,
    Mail,
    Phone,
    Plus,
    RefreshCw,
    RotateCcw,
    Search,
    ShieldAlert,
    UserCheck,
    Users,
    X,
} from "lucide-react";
import AdminLayout from "../../../Layouts/AdminLayout";
import {
    PkwtBadge,
    SelectFilter,
    StatusPill,
    displayText,
    formatNumber,
    getInitials,
    isInactiveEmployee,
    normalizeStatus,
} from "./employeeUi";

const TABLE_PAGE_SIZE = 50;

function EmployeeMetricCard({ title, value, helper, icon: Icon, tone, active, onClick }) {
    return (
        <button
            type="button"
            onClick={onClick}
            aria-pressed={active}
            className={`w-full rounded-xl border bg-white p-4 text-left shadow-sm transition hover:-translate-y-0.5 hover:shadow ${
                active
                    ? "border-[#635bff] ring-2 ring-[#635bff]/20"
                    : "border-slate-200 hover:border-slate-300"
            }`}
        >
            <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                    <p className="text-xs font-semibold text-slate-500">{title}</p>
                    <p className="mt-1.5 text-2xl font-bold tracking-tight text-slate-950">
                        {formatNumber(value)}
                    </p>
                    <p className="mt-1.5 text-xs leading-5 text-slate-500">{helper}</p>
                </div>
                <div className={`grid h-10 w-10 shrink-0 place-items-center rounded-lg ${tone}`}>
                    <Icon size={19} />
                </div>
            </div>
            <p className={`mt-2 text-[11px] font-semibold ${active ? "text-[#635bff]" : "text-slate-400"}`}>
                {active ? "Filter aktif (klik untuk lepas)" : "Klik untuk filter tabel"}
            </p>
        </button>
    );
}

export default function Index({ employees = [], filters = {} }) {
    const canManage = (usePage().props.auth?.permissions || []).includes("employees.manage");
    const [tab, setTab] = useState("aktif");
    const [search, setSearch] = useState("");
    const [divisi, setDivisi] = useState("all");
    const [jabatan, setJabatan] = useState("all");
    const [area, setArea] = useState("all");
    const [status, setStatus] = useState("all");
    const [statusPkwt, setStatusPkwt] = useState("all");
    const [sortBy, setSortBy] = useState("nama");
    const [sortDir, setSortDir] = useState("asc");
    const [tablePage, setTablePage] = useState(1);

    const getContractStatus = (employee) => normalizeStatus(employee.status_kontrak || employee.status);

    const activeEmployees = useMemo(
        () => employees.filter((employee) => getContractStatus(employee) !== "EXPIRED"),
        [employees],
    );

    const inactiveEmployees = useMemo(
        () => employees.filter((employee) => getContractStatus(employee) === "EXPIRED"),
        [employees],
    );

    const statusOptions = useMemo(
        () => (tab === "aktif" ? ["AKTIF", "HAMPIR EXPIRED", "TETAP"] : ["EXPIRED"]),
        [tab],
    );

    const employeeMetrics = useMemo(() => {
        const aktif = activeEmployees.filter((employee) => getContractStatus(employee) === "AKTIF").length;
        const hampirExpired = activeEmployees.filter((employee) => getContractStatus(employee) === "HAMPIR EXPIRED").length;
        const tetap = activeEmployees.filter((employee) => getContractStatus(employee) === "TETAP").length;

        return {
            aktif,
            hampirExpired,
            tetap,
            kontrakPkwt: aktif + hampirExpired,
            nonAktif: inactiveEmployees.length,
        };
    }, [activeEmployees, inactiveEmployees]);

    const sourceList = tab === "aktif" ? activeEmployees : inactiveEmployees;

    const filteredEmployees = useMemo(() => {
        const keyword = search.trim().toLowerCase();

        const list = sourceList.filter((employee) => {
            const matchKeyword =
                !keyword ||
                [
                    employee.nama_karyawan,
                    employee.nama_panggilan,
                    employee.nip,
                    employee.divisi,
                    employee.jabatan,
                    employee.area,
                    employee.no_ponsel,
                    employee.email,
                    employee.status,
                ]
                    .filter(Boolean)
                    .some((value) => String(value).toLowerCase().includes(keyword));

            const contractStatus = getContractStatus(employee);
            const matchPkwt =
                statusPkwt === "all" ||
                (statusPkwt === "TETAP"
                    ? contractStatus === "TETAP"
                    : statusPkwt === "PKWT"
                      ? contractStatus === "AKTIF" || contractStatus === "HAMPIR EXPIRED"
                      : normalizeStatus(employee.status_pkwt) === normalizeStatus(statusPkwt));

            return (
                matchKeyword &&
                (divisi === "all" || employee.divisi === divisi) &&
                (jabatan === "all" || employee.jabatan === jabatan) &&
                (area === "all" || employee.area === area) &&
                (status === "all" || contractStatus === normalizeStatus(status)) &&
                matchPkwt
            );
        });

        const direction = sortDir === "asc" ? 1 : -1;

        return [...list].sort((a, b) => {
            if (sortBy === "sisa_masa_pkwt") {
                return (Number(a.sisa_kontrak_kerja ?? 0) - Number(b.sisa_kontrak_kerja ?? 0)) * direction;
            }

            const valA =
                sortBy === "bergabung"
                    ? String(a.tanggal_bergabung || "")
                    : sortBy === "akhir_pkwt"
                      ? String(a.akhir_pkwt || "")
                      : String(a.nama_karyawan || "");
            const valB =
                sortBy === "bergabung"
                    ? String(b.tanggal_bergabung || "")
                    : sortBy === "akhir_pkwt"
                      ? String(b.akhir_pkwt || "")
                      : String(b.nama_karyawan || "");

            if (!valA && valB) return 1;
            if (valA && !valB) return -1;

            return valA.localeCompare(valB, "id", { sensitivity: "base" }) * direction;
        });
    }, [sourceList, search, divisi, jabatan, area, status, statusPkwt, sortBy, sortDir]);

    const totalPages = Math.max(1, Math.ceil(filteredEmployees.length / TABLE_PAGE_SIZE));
    const currentPage = Math.min(tablePage, totalPages);
    const paginatedEmployees = useMemo(
        () => filteredEmployees.slice((currentPage - 1) * TABLE_PAGE_SIZE, currentPage * TABLE_PAGE_SIZE),
        [filteredEmployees, currentPage],
    );
    const visiblePages = useMemo(
        () =>
            [...new Set([1, currentPage - 1, currentPage, currentPage + 1, totalPages])].filter(
                (pageNumber) => pageNumber >= 1 && pageNumber <= totalPages,
            ),
        [currentPage, totalPages],
    );

    useEffect(() => {
        setTablePage(1);
    }, [tab, search, divisi, jabatan, area, status, statusPkwt, sortBy, sortDir]);

    const resetFilters = () => {
        setSearch("");
        setDivisi("all");
        setJabatan("all");
        setArea("all");
        setStatus("all");
        setStatusPkwt("all");
    };

    const switchTab = (nextTab) => {
        setTab(nextTab);
        setStatus("all");
        setStatusPkwt("all");
    };

    const toggleSort = (column) => {
        if (sortBy === column) {
            setSortDir((prev) => (prev === "asc" ? "desc" : "asc"));
            return;
        }
        setSortBy(column);
        setSortDir("asc");
    };

    const toggleStatusCard = (targetStatus) => {
        setTab("aktif");
        setStatusPkwt("all");
        setStatus((prev) => (normalizeStatus(prev) === targetStatus ? "all" : targetStatus));
    };

    const togglePkwtCard = (targetPkwt) => {
        setTab("aktif");
        setStatus("all");
        setStatusPkwt((prev) => (normalizeStatus(prev) === targetPkwt ? "all" : targetPkwt));
    };

    const activeFilterChips = [
        search.trim() ? { key: "search", label: `Cari: "${search.trim()}"`, clear: () => setSearch("") } : null,
        divisi !== "all" ? { key: "divisi", label: `Divisi: ${divisi}`, clear: () => setDivisi("all") } : null,
        jabatan !== "all" ? { key: "jabatan", label: `Jabatan: ${jabatan}`, clear: () => setJabatan("all") } : null,
        area !== "all" ? { key: "area", label: `Area: ${area}`, clear: () => setArea("all") } : null,
        status !== "all" ? { key: "status", label: `Status: ${status}`, clear: () => setStatus("all") } : null,
        statusPkwt !== "all" ? { key: "pkwt", label: `Kontrak: ${statusPkwt}`, clear: () => setStatusPkwt("all") } : null,
    ].filter(Boolean);

    const exportUrl = useMemo(() => {
        const params = new URLSearchParams({
            search,
            divisi,
            jabatan,
            area,
            status,
            status_pkwt: statusPkwt,
        });

        return `/daftar-karyawan/export.csv?${params.toString()}`;
    }, [search, divisi, jabatan, area, status, statusPkwt]);

    const openDetail = (event, idKey) => {
        if (event.target.closest("a, button")) {
            return;
        }
        router.visit(`/daftar-karyawan/${idKey}`);
    };

    return (
        <AdminLayout>
            <Head title="Database Karyawan" />

            <div className="space-y-5">
                <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
                    <div className="flex flex-col gap-4 p-5 sm:p-6 lg:flex-row lg:items-center lg:justify-between">
                        <div>
                            <div className="inline-flex items-center gap-2 rounded-full bg-[#f1efff] px-3 py-1 text-xs font-bold text-[#635bff]">
                                <Users size={14} />
                                HR Manager
                            </div>
                            <h1 className="mt-3 text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl">
                                Database Karyawan
                            </h1>
                            <p className="mt-1.5 max-w-2xl text-sm text-slate-500">
                                Pantau karyawan aktif, status kontrak, dan arsip non-aktif dalam satu halaman.
                            </p>
                        </div>
                        <div className="flex flex-wrap items-center gap-2.5">
                            <Link
                                href="/daftar-karyawan"
                                className="inline-flex h-10 items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-4 text-xs font-semibold text-slate-700 shadow-sm transition hover:border-[#bdb8ff] hover:text-[#635bff]"
                            >
                                <ArrowLeft size={15} />
                                Menu Karyawan
                            </Link>
                            <a
                                href={exportUrl}
                                className="inline-flex h-10 items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-4 text-xs font-semibold text-slate-700 shadow-sm transition hover:border-[#635bff] hover:text-[#635bff]"
                            >
                                <Download size={15} />
                                Export CSV
                            </a>
                            {canManage && (
                                <Link
                                    href="/daftar-karyawan/create"
                                    className="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-[#635bff] px-4 text-xs font-semibold text-white shadow-sm transition hover:bg-[#554de8]"
                                >
                                    <Plus size={16} />
                                    Tambah Karyawan
                                </Link>
                            )}
                        </div>
                    </div>
                    <div className="h-1 bg-gradient-to-r from-[#635bff] via-cyan-400 to-emerald-400" />
                </section>

                <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                    <EmployeeMetricCard
                        title="Karyawan Aktif"
                        value={employeeMetrics.aktif}
                        helper="PKWT aktif (sisa kontrak > 30 hari)."
                        icon={UserCheck}
                        tone="bg-emerald-50 text-emerald-600"
                        active={tab === "aktif" && normalizeStatus(status) === "AKTIF"}
                        onClick={() => toggleStatusCard("AKTIF")}
                    />
                    <EmployeeMetricCard
                        title="Hampir Expired"
                        value={employeeMetrics.hampirExpired}
                        helper="PKWT mendekati habis (1–30 hari)."
                        icon={ShieldAlert}
                        tone="bg-amber-50 text-amber-600"
                        active={tab === "aktif" && normalizeStatus(status) === "HAMPIR EXPIRED"}
                        onClick={() => toggleStatusCard("HAMPIR EXPIRED")}
                    />
                    <EmployeeMetricCard
                        title="Karyawan Tetap"
                        value={employeeMetrics.tetap}
                        helper="Status tetap / PKWTT (tanpa akhir PKWT)."
                        icon={BadgeCheck}
                        tone="bg-cyan-50 text-cyan-600"
                        active={tab === "aktif" && normalizeStatus(statusPkwt) === "TETAP"}
                        onClick={() => togglePkwtCard("TETAP")}
                    />
                    <EmployeeMetricCard
                        title="Kontrak (PKWT)"
                        value={employeeMetrics.kontrakPkwt}
                        helper="Total PKWT berjalan (Aktif + Hampir Expired)."
                        icon={RefreshCw}
                        tone="bg-indigo-50 text-indigo-600"
                        active={tab === "aktif" && normalizeStatus(statusPkwt) === "PKWT"}
                        onClick={() => togglePkwtCard("PKWT")}
                    />
                </div>

                <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
                    <div className="flex flex-col gap-3 border-b border-slate-100 px-4 pt-4 sm:flex-row sm:items-center sm:justify-between">
                        <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1">
                            <button
                                type="button"
                                onClick={() => switchTab("aktif")}
                                className={`rounded-md px-3.5 py-2 text-xs font-bold transition ${
                                    tab === "aktif"
                                        ? "bg-white text-slate-950 shadow-sm"
                                        : "text-slate-500 hover:text-slate-800"
                                }`}
                            >
                                Karyawan Aktif
                                <span className="ml-1.5 rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] text-emerald-700">
                                    {formatNumber(activeEmployees.length)}
                                </span>
                            </button>
                            <button
                                type="button"
                                onClick={() => switchTab("arsip")}
                                className={`rounded-md px-3.5 py-2 text-xs font-bold transition ${
                                    tab === "arsip"
                                        ? "bg-white text-slate-950 shadow-sm"
                                        : "text-slate-500 hover:text-slate-800"
                                }`}
                            >
                                Arsip Non-Aktif
                                <span className="ml-1.5 rounded-full bg-rose-50 px-2 py-0.5 text-[11px] text-rose-700">
                                    {formatNumber(employeeMetrics.nonAktif)}
                                </span>
                            </button>
                        </div>

                        <div className="flex items-center justify-between gap-3 pb-3 sm:pb-0">
                            <p className="text-xs font-semibold text-slate-500">
                                Menampilkan <span className="text-slate-900">{formatNumber(filteredEmployees.length)}</span> dari{" "}
                                {formatNumber(sourceList.length)} data
                            </p>
                            {tab === "arsip" && (
                                <Link
                                    href="/daftar-karyawan/arsip"
                                    className="text-xs font-semibold text-[#635bff] hover:underline"
                                >
                                    Halaman arsip penuh →
                                </Link>
                            )}
                        </div>
                    </div>

                    <div className="border-b border-slate-100 bg-slate-50/60 p-4">
                        <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-6">
                            <div className="lg:col-span-2">
                                <span className="mb-1 block text-xs font-semibold text-slate-500">Pencarian</span>
                                <div className="relative">
                                    <Search
                                        className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                                        size={16}
                                    />
                                    <input
                                        value={search}
                                        onChange={(event) => setSearch(event.target.value)}
                                        placeholder="Cari nama, NIP, ponsel, area..."
                                        className="h-10 w-full rounded-lg border border-slate-200 bg-white pl-9 pr-8 text-sm font-medium text-slate-700 placeholder:text-slate-400 outline-none transition focus:border-[#a8a2ff] focus:ring-4 focus:ring-[#f1efff]"
                                    />
                                    {search && (
                                        <button
                                            type="button"
                                            onClick={() => setSearch("")}
                                            aria-label="Hapus pencarian"
                                            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                                        >
                                            <X size={15} />
                                        </button>
                                    )}
                                </div>
                            </div>
                            <SelectFilter label="Divisi" value={divisi} options={filters.divisi} onChange={setDivisi} />
                            <SelectFilter label="Jabatan" value={jabatan} options={filters.jabatan} onChange={setJabatan} />
                            <SelectFilter label="Area" value={area} options={filters.area} onChange={setArea} />
                            <SelectFilter label="Status" value={status} options={statusOptions} onChange={setStatus} />
                        </div>

                        {activeFilterChips.length > 0 && (
                            <div className="mt-3 flex flex-wrap items-center gap-2">
                                {activeFilterChips.map((chip) => (
                                    <button
                                        key={chip.key}
                                        type="button"
                                        onClick={chip.clear}
                                        className="inline-flex items-center gap-1.5 rounded-full border border-[#d6d3ff] bg-[#f5f3ff] px-2.5 py-1 text-xs font-semibold text-[#554de8] transition hover:bg-[#ebe8ff]"
                                    >
                                        {chip.label}
                                        <X size={12} />
                                    </button>
                                ))}
                                <button
                                    type="button"
                                    onClick={resetFilters}
                                    className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-600 transition hover:bg-slate-100"
                                >
                                    <RotateCcw size={12} />
                                    Reset Semua
                                </button>
                            </div>
                        )}
                    </div>

                    <div className="hidden md:block">
                        <div className="table-scroll max-h-[64vh] overflow-auto">
                            <table className="w-full whitespace-nowrap text-left text-sm">
                                <thead className="sticky top-0 z-20 bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-500 shadow-[0_1px_0_rgba(226,232,240,1)]">
                                    <tr>
                                        <th className="px-4 py-3">
                                            <button
                                                type="button"
                                                onClick={() => toggleSort("nama")}
                                                className="inline-flex items-center gap-1 hover:text-slate-900"
                                            >
                                                Nama Karyawan
                                                <ArrowUpDown size={12} className={sortBy === "nama" ? "text-[#635bff]" : "text-slate-400"} />
                                            </button>
                                        </th>
                                        <th className="px-4 py-3">NIP</th>
                                        <th className="px-4 py-3">Area</th>
                                        <th className="px-4 py-3">
                                            <button
                                                type="button"
                                                onClick={() => toggleSort("bergabung")}
                                                className="inline-flex items-center gap-1 hover:text-slate-900"
                                            >
                                                Tanggal Bergabung
                                                <ArrowUpDown size={12} className={sortBy === "bergabung" ? "text-[#635bff]" : "text-slate-400"} />
                                            </button>
                                        </th>
                                        <th className="px-4 py-3">Jabatan</th>
                                        <th className="px-4 py-3">Awal PKWT</th>
                                        <th className="px-4 py-3">
                                            <button
                                                type="button"
                                                onClick={() => toggleSort("akhir_pkwt")}
                                                className="inline-flex items-center gap-1 hover:text-slate-900"
                                            >
                                                Akhir PKWT
                                                <ArrowUpDown size={12} className={sortBy === "akhir_pkwt" ? "text-[#635bff]" : "text-slate-400"} />
                                            </button>
                                        </th>
                                        <th className="px-4 py-3">
                                            <button
                                                type="button"
                                                onClick={() => toggleSort("sisa_masa_pkwt")}
                                                className="inline-flex items-center gap-1 hover:text-slate-900"
                                            >
                                                Sisa Masa PKWT
                                                <ArrowUpDown size={12} className={sortBy === "sisa_masa_pkwt" ? "text-[#635bff]" : "text-slate-400"} />
                                            </button>
                                        </th>
                                        <th className="px-4 py-3">Status PKWT</th>
                                        <th className="px-4 py-3">No. Ponsel</th>
                                        <th className="px-4 py-3 text-right">Aksi</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100">
                                    {paginatedEmployees.map((employee) => {
                                        const sisaHari = Number(employee.sisa_kontrak_kerja ?? 0);
                                        const sisaTone =
                                            !employee.akhir_pkwt
                                                ? "border-slate-200 bg-slate-50 text-slate-600"
                                                : sisaHari <= 0
                                                  ? "border-rose-200 bg-rose-50 text-rose-700"
                                                  : sisaHari <= 30
                                                    ? "border-amber-200 bg-amber-50 text-amber-800"
                                                    : "border-emerald-200 bg-emerald-50 text-emerald-700";

                                        return (
                                            <tr
                                                key={employee.id_key}
                                                onClick={(event) => openDetail(event, employee.id_key)}
                                                className="cursor-pointer transition hover:bg-[#f8f7ff]"
                                            >
                                                <td className="px-4 py-3">
                                                    <div className="flex items-center gap-3">
                                                        <div className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-[#f1efff] text-[11px] font-bold text-[#635bff]">
                                                            {getInitials(employee.nama_karyawan)}
                                                        </div>
                                                        <Link
                                                            href={`/daftar-karyawan/${employee.id_key}`}
                                                            className="font-bold text-slate-950 hover:text-[#635bff]"
                                                        >
                                                            {displayText(employee.nama_karyawan)}
                                                        </Link>
                                                    </div>
                                                </td>
                                                <td className="px-4 py-3 text-xs font-medium text-slate-600">
                                                    {displayText(employee.nip)}
                                                </td>
                                                <td className="px-4 py-3 text-xs font-semibold text-slate-700">
                                                    {displayText(employee.area)}
                                                </td>
                                                <td className="px-4 py-3 text-xs text-slate-700">
                                                    {displayText(employee.tanggal_bergabung)}
                                                </td>
                                                <td className="px-4 py-3 text-xs font-semibold text-slate-800">
                                                    {displayText(employee.jabatan)}
                                                </td>
                                                <td className="px-4 py-3 text-xs text-slate-700">
                                                    {displayText(employee.awal_pkwt)}
                                                </td>
                                                <td className="px-4 py-3 text-xs text-slate-700">
                                                    {displayText(employee.akhir_pkwt)}
                                                </td>
                                                <td className="px-4 py-3">
                                                    <span className={`inline-flex rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${sisaTone}`}>
                                                        {employee.sisa_masa_pkwt || `${sisaHari} Hari`}
                                                    </span>
                                                </td>
                                                <td className="px-4 py-3">
                                                    <PkwtBadge value={employee.status_pkwt} />
                                                </td>
                                                <td className="px-4 py-3 text-xs font-medium text-slate-700">
                                                    {displayText(employee.no_ponsel)}
                                                </td>
                                                <td className="px-4 py-3 text-right">
                                                    <div className="inline-flex items-center gap-1.5">
                                                        <Link
                                                            href={`/daftar-karyawan/${employee.id_key}`}
                                                            aria-label={`Lihat detail ${employee.nama_karyawan || "karyawan"}`}
                                                            title="Lihat detail"
                                                            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition hover:border-[#bdb8ff] hover:text-[#635bff]"
                                                        >
                                                            <Eye size={14} />
                                                        </Link>
                                                        {canManage && (
                                                            <Link
                                                                href={`/daftar-karyawan/${employee.id_key}/edit`}
                                                                aria-label={`Edit ${employee.nama_karyawan || "karyawan"}`}
                                                                title="Edit karyawan"
                                                                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition hover:border-[#bdb8ff] hover:text-[#635bff]"
                                                            >
                                                                <Edit3 size={14} />
                                                            </Link>
                                                        )}
                                                    </div>
                                                </td>
                                            </tr>
                                        );
                                    })}
                                    {!filteredEmployees.length && (
                                        <tr>
                                            <td colSpan={11} className="px-4 py-12 text-center text-sm font-medium text-slate-500">
                                                Tidak ada data karyawan yang sesuai filter.
                                            </td>
                                        </tr>
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </div>

                    <div className="divide-y divide-slate-100 md:hidden">
                        {paginatedEmployees.map((employee) => (
                            <div
                                key={employee.id_key}
                                onClick={(event) => openDetail(event, employee.id_key)}
                                className="cursor-pointer p-4 transition active:bg-[#f8f7ff]"
                            >
                                <div className="flex items-start justify-between gap-3">
                                    <div className="flex min-w-0 items-center gap-3">
                                        <div className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-[#f1efff] text-xs font-bold text-[#635bff]">
                                            {getInitials(employee.nama_karyawan)}
                                        </div>
                                        <div className="min-w-0">
                                            <p className="truncate font-bold text-slate-950">
                                                {displayText(employee.nama_karyawan)}
                                            </p>
                                            <p className="text-xs text-slate-500">
                                                NIP: {displayText(employee.nip)} · {displayText(employee.jabatan)}
                                            </p>
                                        </div>
                                    </div>
                                    <StatusPill value={employee.status} />
                                </div>

                                <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-600">
                                    <span>{displayText(employee.area)}</span>
                                    <PkwtBadge value={employee.status_pkwt} />
                                    <span className="font-semibold text-slate-700">
                                        Sisa: {employee.sisa_masa_pkwt || "0 Hari"}
                                    </span>
                                    {employee.no_ponsel && (
                                        <span className="inline-flex items-center gap-1">
                                            <Phone size={12} className="text-slate-400" />
                                            {employee.no_ponsel}
                                        </span>
                                    )}
                                </div>

                                <div className="mt-3 flex items-center justify-end gap-2">
                                    <Link
                                        href={`/daftar-karyawan/${employee.id_key}`}
                                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700"
                                    >
                                        <Eye size={13} />
                                        Detail
                                    </Link>
                                    {canManage && (
                                        <Link
                                            href={`/daftar-karyawan/${employee.id_key}/edit`}
                                            className="inline-flex items-center gap-1 rounded-lg bg-[#f1efff] px-3 py-1.5 text-xs font-semibold text-[#635bff]"
                                        >
                                            <Edit3 size={13} />
                                            Edit
                                        </Link>
                                    )}
                                </div>
                            </div>
                        ))}
                        {!filteredEmployees.length && (
                            <div className="px-4 py-10 text-center text-sm font-medium text-slate-500">
                                Tidak ada data karyawan yang sesuai filter.
                            </div>
                        )}
                    </div>

                    {filteredEmployees.length > 0 && (
                        <div className="flex flex-col gap-3 border-t border-slate-100 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
                            <p className="text-xs font-semibold text-slate-500">
                                Menampilkan {formatNumber((currentPage - 1) * TABLE_PAGE_SIZE + 1)}-
                                {formatNumber(Math.min(currentPage * TABLE_PAGE_SIZE, filteredEmployees.length))} dari{" "}
                                {formatNumber(filteredEmployees.length)} data
                            </p>
                            <div className="flex flex-wrap items-center gap-1">
                                <button
                                    type="button"
                                    disabled={currentPage === 1}
                                    onClick={() => setTablePage(currentPage - 1)}
                                    className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                                >
                                    Sebelumnya
                                </button>
                                {visiblePages.map((pageNumber, index) => (
                                    <React.Fragment key={pageNumber}>
                                        {index > 0 && pageNumber - visiblePages[index - 1] > 1 && (
                                            <span className="px-1 text-xs font-bold text-slate-400">...</span>
                                        )}
                                        <button
                                            type="button"
                                            onClick={() => setTablePage(pageNumber)}
                                            className={`h-8 min-w-8 rounded-lg border px-2 text-xs font-bold transition ${
                                                pageNumber === currentPage
                                                    ? "border-[#635bff] bg-[#635bff] text-white"
                                                    : "border-slate-200 text-slate-600 hover:bg-slate-50"
                                            }`}
                                        >
                                            {pageNumber}
                                        </button>
                                    </React.Fragment>
                                ))}
                                <button
                                    type="button"
                                    disabled={currentPage === totalPages}
                                    onClick={() => setTablePage(currentPage + 1)}
                                    className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                                >
                                    Berikutnya
                                </button>
                            </div>
                        </div>
                    )}
                </section>
            </div>
        </AdminLayout>
    );
}
