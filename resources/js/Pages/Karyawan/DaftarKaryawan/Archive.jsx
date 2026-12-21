import React, { useEffect, useMemo, useState } from "react";
import { Head, Link, router } from "@inertiajs/react";
import { ArrowLeft, CalendarClock, Eye, Mail, Phone, RotateCcw, Search, Users, X } from "lucide-react";
import AdminLayout from "../../../Layouts/AdminLayout";
import {
    PkwtBadge,
    SelectFilter,
    StatusPill,
    displayText,
    formatNumber,
    getInitials,
} from "./employeeUi";

const TABLE_PAGE_SIZE = 50;

export default function Archive({ employees = [], filters = {} }) {
    const [search, setSearch] = useState("");
    const [divisi, setDivisi] = useState("all");
    const [jabatan, setJabatan] = useState("all");
    const [area, setArea] = useState("all");
    const [status, setStatus] = useState("all");
    const [tablePage, setTablePage] = useState(1);

    const filteredEmployees = useMemo(() => {
        const keyword = search.trim().toLowerCase();

        return employees.filter((employee) => {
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

            return (
                matchKeyword &&
                (divisi === "all" || employee.divisi === divisi) &&
                (jabatan === "all" || employee.jabatan === jabatan) &&
                (area === "all" || employee.area === area) &&
                (status === "all" || employee.status === status)
            );
        });
    }, [employees, search, divisi, jabatan, area, status]);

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
    }, [search, divisi, jabatan, area, status]);

    const resetFilters = () => {
        setSearch("");
        setDivisi("all");
        setJabatan("all");
        setArea("all");
        setStatus("all");
    };

    const activeFilterChips = [
        search.trim() ? { key: "search", label: `Cari: "${search.trim()}"`, clear: () => setSearch("") } : null,
        divisi !== "all" ? { key: "divisi", label: `Divisi: ${divisi}`, clear: () => setDivisi("all") } : null,
        jabatan !== "all" ? { key: "jabatan", label: `Jabatan: ${jabatan}`, clear: () => setJabatan("all") } : null,
        area !== "all" ? { key: "area", label: `Area: ${area}`, clear: () => setArea("all") } : null,
        status !== "all" ? { key: "status", label: `Status: ${status}`, clear: () => setStatus("all") } : null,
    ].filter(Boolean);

    const openDetail = (event, idKey) => {
        if (event.target.closest("a, button")) {
            return;
        }
        router.visit(`/daftar-karyawan/${idKey}`);
    };

    return (
        <AdminLayout>
            <Head title="Arsip Karyawan Non Aktif" />

            <div className="space-y-5">
                <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
                    <div className="flex flex-col gap-4 p-5 sm:p-6 lg:flex-row lg:items-center lg:justify-between">
                        <div>
                            <div className="inline-flex items-center gap-2 rounded-full bg-rose-50 px-3 py-1 text-xs font-bold text-rose-600">
                                <Users size={14} />
                                Arsip HR
                            </div>
                            <h1 className="mt-3 text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl">
                                Karyawan Expired / Non-Aktif
                            </h1>
                            <p className="mt-1.5 max-w-2xl text-sm text-slate-500">
                                Data karyawan yang sudah expired, resign, atau tidak aktif.
                            </p>
                        </div>
                        <Link
                            href="/daftar-karyawan"
                            className="inline-flex h-10 w-fit items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-4 text-xs font-semibold text-slate-700 shadow-sm transition hover:border-[#bdb8ff] hover:text-[#635bff]"
                        >
                            <ArrowLeft size={15} />
                            Kembali ke Daftar Karyawan
                        </Link>
                    </div>
                    <div className="h-1 bg-gradient-to-r from-rose-500 via-amber-400 to-[#635bff]" />
                </section>

                <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
                    <div className="flex flex-col gap-2 border-b border-slate-100 p-4 sm:flex-row sm:items-center sm:justify-between">
                        <h2 className="text-sm font-bold text-slate-950">Data Arsip Karyawan</h2>
                        <p className="text-xs font-semibold text-slate-500">
                            Menampilkan <span className="text-slate-900">{formatNumber(filteredEmployees.length)}</span> dari{" "}
                            {formatNumber(employees.length)} arsip
                        </p>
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
                            <SelectFilter label="Status" value={status} options={filters.status} onChange={setStatus} />
                        </div>

                        {activeFilterChips.length > 0 && (
                            <div className="mt-3 flex flex-wrap items-center gap-2">
                                {activeFilterChips.map((chip) => (
                                    <button
                                        key={chip.key}
                                        type="button"
                                        onClick={chip.clear}
                                        className="inline-flex items-center gap-1.5 rounded-full border border-rose-200 bg-rose-50 px-2.5 py-1 text-xs font-semibold text-rose-700 transition hover:bg-rose-100"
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
                            <table className="w-full text-left text-sm">
                                <thead className="sticky top-0 z-20 bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-500 shadow-[0_1px_0_rgba(226,232,240,1)]">
                                    <tr>
                                        <th className="px-4 py-3">Karyawan</th>
                                        <th className="px-4 py-3">Posisi & Area</th>
                                        <th className="px-4 py-3">Status & Kontrak</th>
                                        <th className="px-4 py-3">Kontak</th>
                                        <th className="px-4 py-3">Bergabung</th>
                                        <th className="px-4 py-3 text-right">Aksi</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100">
                                    {paginatedEmployees.map((employee) => (
                                        <tr
                                            key={employee.id_key}
                                            onClick={(event) => openDetail(event, employee.id_key)}
                                            className="cursor-pointer transition hover:bg-rose-50/40"
                                        >
                                            <td className="px-4 py-3">
                                                <div className="flex items-center gap-3">
                                                    <div className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-slate-100 text-xs font-bold text-slate-600">
                                                        {getInitials(employee.nama_karyawan)}
                                                    </div>
                                                    <div className="min-w-0">
                                                        <Link
                                                            href={`/daftar-karyawan/${employee.id_key}`}
                                                            className="block truncate font-bold text-slate-950 hover:text-[#635bff]"
                                                        >
                                                            {displayText(employee.nama_karyawan)}
                                                        </Link>
                                                        <p className="mt-0.5 text-xs text-slate-500">
                                                            NIP: {displayText(employee.nip)}
                                                            {employee.nama_panggilan ? ` · ${employee.nama_panggilan}` : ""}
                                                        </p>
                                                    </div>
                                                </div>
                                            </td>
                                            <td className="px-4 py-3">
                                                <p className="font-semibold text-slate-800">{displayText(employee.jabatan)}</p>
                                                <p className="mt-0.5 text-xs text-slate-500">
                                                    {displayText(employee.divisi)} · {displayText(employee.area)}
                                                </p>
                                            </td>
                                            <td className="px-4 py-3">
                                                <div className="flex flex-wrap items-center gap-1.5">
                                                    <StatusPill value={employee.status} />
                                                    <PkwtBadge value={employee.status_pkwt} />
                                                </div>
                                                {employee.akhir_pkwt && (
                                                    <p className="mt-1 text-xs text-slate-500">Akhir PKWT: {employee.akhir_pkwt}</p>
                                                )}
                                            </td>
                                            <td className="px-4 py-3">
                                                <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-700">
                                                    <Phone size={13} className="shrink-0 text-slate-400" />
                                                    <span>{displayText(employee.no_ponsel)}</span>
                                                </div>
                                                {employee.email && (
                                                    <div className="mt-1 flex items-center gap-1.5 text-xs text-slate-500">
                                                        <Mail size={13} className="shrink-0 text-slate-400" />
                                                        <span className="max-w-[180px] truncate">{employee.email}</span>
                                                    </div>
                                                )}
                                            </td>
                                            <td className="px-4 py-3">
                                                <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-700">
                                                    <CalendarClock size={14} className="shrink-0 text-slate-400" />
                                                    <span>{displayText(employee.tanggal_bergabung)}</span>
                                                </div>
                                            </td>
                                            <td className="px-4 py-3 text-right">
                                                <Link
                                                    href={`/daftar-karyawan/${employee.id_key}`}
                                                    aria-label={`Lihat detail ${employee.nama_karyawan || "karyawan"}`}
                                                    title="Lihat detail"
                                                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition hover:border-[#bdb8ff] hover:text-[#635bff]"
                                                >
                                                    <Eye size={14} />
                                                </Link>
                                            </td>
                                        </tr>
                                    ))}
                                    {!filteredEmployees.length && (
                                        <tr>
                                            <td colSpan={6} className="px-4 py-12 text-center text-sm font-medium text-slate-500">
                                                Tidak ada data arsip yang cocok.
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
                                className="cursor-pointer p-4"
                            >
                                <div className="flex items-start justify-between gap-3">
                                    <div className="min-w-0">
                                        <p className="truncate font-bold text-slate-950">{displayText(employee.nama_karyawan)}</p>
                                        <p className="text-xs text-slate-500">
                                            NIP: {displayText(employee.nip)} · {displayText(employee.jabatan)}
                                        </p>
                                    </div>
                                    <StatusPill value={employee.status} />
                                </div>
                                <p className="mt-2 text-xs text-slate-600">
                                    {displayText(employee.divisi)} · {displayText(employee.area)}
                                </p>
                            </div>
                        ))}
                        {!filteredEmployees.length && (
                            <div className="px-4 py-10 text-center text-sm font-medium text-slate-500">
                                Tidak ada data arsip yang cocok.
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
