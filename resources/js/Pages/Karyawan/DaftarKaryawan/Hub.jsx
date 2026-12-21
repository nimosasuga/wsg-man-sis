import React, { useMemo, useState } from "react";
import { Head, Link, usePage } from "@inertiajs/react";
import {
    Archive,
    ArrowRight,
    CalendarCheck2,
    ChevronRight,
    CreditCard,
    Database,
    FileCheck2,
    IdCard,
    MapPin,
    Search,
    ShieldPlus,
    UserPlus,
    Users,
    X,
} from "lucide-react";
import AdminLayout from "../../../Layouts/AdminLayout";
import { StatusPill, displayText, formatNumber, getInitials } from "./employeeUi";

export default function Hub({ metrics = {}, quickSearch = [] }) {
    const canManage = (usePage().props.auth?.permissions || []).includes("employees.manage");
    const [query, setQuery] = useState("");

    const menuCards = useMemo(
        () => [
            {
                key: "tambah",
                title: "Tambah Karyawan",
                description: canManage ? "Input data karyawan baru ke sistem." : "Memerlukan akses kelola karyawan.",
                metric: canManage ? "Form Baru" : "Read-Only",
                href: canManage ? "/daftar-karyawan/create" : null,
                icon: UserPlus,
                iconBg: "bg-indigo-50 text-[#635bff]",
                badgeTone: canManage ? "bg-[#f1efff] text-[#635bff]" : "bg-slate-100 text-slate-500",
                keywords: "tambah baru create input pegawai karyawan",
            },
            {
                key: "database",
                title: "Database Karyawan",
                description: "Seluruh data aktif, arsip non-aktif, & export CSV.",
                metric: `${formatNumber(metrics.totalPegawai)} orang`,
                href: "/daftar-karyawan/database",
                icon: Database,
                iconBg: "bg-sky-50 text-sky-600",
                badgeTone: "bg-sky-50 text-sky-700",
                keywords: "database daftar tabel arsip csv pegawai karyawan",
            },
            {
                key: "absensi",
                title: "Absensi Karyawan",
                description: "Log kehadiran harian, luar kota, dan lembur.",
                metric: `${formatNumber(metrics.totalAbsensi)} log`,
                href: "/daftar-karyawan/absensi",
                icon: CalendarCheck2,
                iconBg: "bg-rose-50 text-rose-600",
                badgeTone: "bg-rose-50 text-rose-700",
                keywords: "absensi hadir masuk pulang izin sakit lembur overtime",
            },
            {
                key: "status",
                title: "Status Karyawan",
                description: "Pantau aktif, hampir expired, Tetap & PKWT.",
                metric: metrics.hampirExpired > 0
                    ? `${formatNumber(metrics.hampirExpired)} hampir exp.`
                    : `${formatNumber(metrics.aktif)} aktif`,
                href: "/daftar-karyawan/status",
                icon: FileCheck2,
                iconBg: metrics.hampirExpired > 0 ? "bg-amber-50 text-amber-600" : "bg-emerald-50 text-emerald-600",
                badgeTone: metrics.hampirExpired > 0 ? "bg-amber-50 text-amber-800" : "bg-emerald-50 text-emerald-700",
                keywords: "status pkwt tetap kontrak expired aktif masa",
            },
            {
                key: "jabatan-area",
                title: "Jabatan Area",
                description: "Distribusi posisi, divisi, dan area kerja.",
                metric: `${formatNumber(metrics.totalArea)} area`,
                href: "/daftar-karyawan/jabatan-area",
                icon: MapPin,
                iconBg: "bg-teal-50 text-teal-600",
                badgeTone: "bg-teal-50 text-teal-700",
                keywords: "jabatan divisi area lokasi level cabang posisi",
            },
            {
                key: "sim",
                title: "SIM Karyawan",
                description: "Jenis SIM, nomor SIM, dan masa berlaku.",
                metric: `${formatNumber(metrics.simTerisi)} terisi`,
                href: "/daftar-karyawan/sim",
                icon: IdCard,
                iconBg: "bg-orange-50 text-orange-600",
                badgeTone: "bg-orange-50 text-orange-700",
                keywords: "sim driver supir lisensi masa berlaku",
            },
            {
                key: "bpjs",
                title: "BPJS",
                description: "Kepesertaan BPJS Kesehatan, TK & NPWP.",
                metric: `${formatNumber(metrics.bpjsTerisi)} terisi`,
                href: "/daftar-karyawan/bpjs",
                icon: ShieldPlus,
                iconBg: "bg-emerald-50 text-emerald-600",
                badgeTone: "bg-emerald-50 text-emerald-700",
                keywords: "bpjs kesehatan ketenagakerjaan tk npwp jaminan",
            },
            {
                key: "payroll",
                title: "Payroll",
                description: "Data bank, nomor rekening & atas nama.",
                metric: `${formatNumber(metrics.rekeningTerisi)} rekening`,
                href: "/daftar-karyawan/payroll",
                icon: CreditCard,
                iconBg: "bg-violet-50 text-violet-600",
                badgeTone: "bg-violet-50 text-violet-700",
                keywords: "payroll gaji bank rekening transfer",
            },
            {
                key: "arsip",
                title: "Arsip Non-Aktif",
                description: "Data karyawan expired, resign, atau tidak aktif.",
                metric: `${formatNumber(metrics.nonAktif)} arsip`,
                href: "/daftar-karyawan/arsip",
                icon: Archive,
                iconBg: "bg-slate-100 text-slate-600",
                badgeTone: "bg-slate-100 text-slate-700",
                keywords: "arsip non aktif expired resign keluar lama",
            },
        ],
        [canManage, metrics],
    );

    const keyword = query.trim().toLowerCase();

    const filteredCards = useMemo(() => {
        if (!keyword) {
            return menuCards;
        }

        return menuCards.filter(
            (card) =>
                card.title.toLowerCase().includes(keyword) ||
                card.description.toLowerCase().includes(keyword) ||
                card.keywords.includes(keyword),
        );
    }, [menuCards, keyword]);

    const matchedEmployees = useMemo(() => {
        if (keyword.length < 2) {
            return [];
        }

        return quickSearch
            .filter((emp) =>
                [emp.nama_karyawan, emp.nip, emp.jabatan, emp.area]
                    .filter(Boolean)
                    .some((value) => String(value).toLowerCase().includes(keyword)),
            )
            .slice(0, 8);
    }, [quickSearch, keyword]);

    return (
        <AdminLayout>
            <Head title="Daftar Karyawan" />

            <div className="space-y-5">
                <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
                    <div className="flex flex-col gap-4 p-5 sm:p-6 lg:flex-row lg:items-center lg:justify-between">
                        <div>
                            <div className="inline-flex items-center gap-2 rounded-full bg-[#f1efff] px-3 py-1 text-xs font-bold text-[#635bff]">
                                <Users size={14} />
                                HR Manager
                            </div>
                            <h1 className="mt-3 text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl">
                                Data Karyawan
                            </h1>
                            <p className="mt-1.5 max-w-2xl text-sm text-slate-500">
                                Pilih menu kerja karyawan atau cari langsung nama dan NIP.
                            </p>
                        </div>

                        <div className="relative w-full lg:max-w-md">
                            <Search
                                size={17}
                                className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
                            />
                            <input
                                value={query}
                                onChange={(event) => setQuery(event.target.value)}
                                placeholder="Cari menu atau nama/NIP karyawan..."
                                className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50 pl-10 pr-9 text-sm font-medium text-slate-800 placeholder:text-slate-400 outline-none transition focus:border-[#a8a2ff] focus:bg-white focus:ring-4 focus:ring-[#f1efff]"
                            />
                            {query && (
                                <button
                                    type="button"
                                    onClick={() => setQuery("")}
                                    aria-label="Hapus pencarian"
                                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                                >
                                    <X size={16} />
                                </button>
                            )}
                        </div>
                    </div>
                    <div className="h-1 bg-gradient-to-r from-[#635bff] via-cyan-400 to-emerald-400" />
                </section>

                <section>
                    <div className="mb-3 flex flex-wrap items-center justify-between gap-2 px-0.5">
                        <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                            Menu Data Karyawan
                        </h2>
                        <span className="text-xs font-semibold text-slate-400">
                            {formatNumber(metrics.aktif)} aktif dari {formatNumber(metrics.totalPegawai)} total
                        </span>
                    </div>

                    <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
                        {filteredCards.map((card) => {
                            const Icon = card.icon;
                            const inner = (
                                <div className="flex h-full items-start gap-3.5">
                                    <div
                                        className={`grid h-12 w-12 shrink-0 place-items-center rounded-xl transition-transform group-hover:scale-105 ${card.iconBg}`}
                                    >
                                        <Icon size={24} />
                                    </div>
                                    <div className="flex min-w-0 flex-1 flex-col">
                                        <div className="flex items-start justify-between gap-2">
                                            <h3 className="text-sm font-bold uppercase tracking-wide text-slate-900 group-hover:text-[#635bff]">
                                                {card.title}
                                            </h3>
                                            {card.href && (
                                                <ChevronRight
                                                    size={16}
                                                    className="mt-0.5 shrink-0 text-slate-300 transition group-hover:translate-x-0.5 group-hover:text-[#635bff]"
                                                />
                                            )}
                                        </div>
                                        <p className="mt-1 text-xs leading-5 text-slate-500">
                                            {card.description}
                                        </p>
                                        <div className="mt-3 pt-1">
                                            <span
                                                className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-bold ${card.badgeTone}`}
                                            >
                                                {card.metric}
                                            </span>
                                        </div>
                                    </div>
                                </div>
                            );

                            if (!card.href) {
                                return (
                                    <div
                                        key={card.key}
                                        className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 opacity-75"
                                    >
                                        {inner}
                                    </div>
                                );
                            }

                            return (
                                <Link
                                    key={card.key}
                                    href={card.href}
                                    className="group rounded-xl border border-slate-200 bg-white p-4 shadow-sm transition hover:-translate-y-0.5 hover:border-[#bdb8ff] hover:shadow-md focus:outline-none focus:ring-4 focus:ring-[#f1efff]"
                                >
                                    {inner}
                                </Link>
                            );
                        })}
                    </div>

                    {!filteredCards.length && (
                        <div className="rounded-xl border border-dashed border-slate-200 bg-white px-4 py-8 text-center text-sm font-medium text-slate-500">
                            Tidak ada menu yang cocok dengan &ldquo;{query.trim()}&rdquo;.
                        </div>
                    )}
                </section>

                {matchedEmployees.length > 0 && (
                    <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
                        <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
                            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                                Hasil Cepat Karyawan ({matchedEmployees.length})
                            </h2>
                            <Link
                                href="/daftar-karyawan/database"
                                className="inline-flex items-center gap-1 text-xs font-semibold text-[#635bff] hover:underline"
                            >
                                Lihat semua
                                <ArrowRight size={13} />
                            </Link>
                        </div>
                        <div className="divide-y divide-slate-100">
                            {matchedEmployees.map((emp) => (
                                <Link
                                    key={emp.id_key}
                                    href={`/daftar-karyawan/${emp.id_key}`}
                                    className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 transition hover:bg-[#f8f7ff]"
                                >
                                    <div className="flex min-w-0 items-center gap-3">
                                        <div className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-[#f1efff] text-xs font-bold text-[#635bff]">
                                            {getInitials(emp.nama_karyawan)}
                                        </div>
                                        <div className="min-w-0">
                                            <p className="truncate text-sm font-bold text-slate-900">
                                                {displayText(emp.nama_karyawan)}
                                            </p>
                                            <p className="truncate text-xs text-slate-500">
                                                NIP: {displayText(emp.nip)} · {displayText(emp.jabatan)} · {displayText(emp.area)}
                                            </p>
                                        </div>
                                    </div>
                                    <StatusPill value={emp.status} />
                                </Link>
                            ))}
                        </div>
                    </section>
                )}
            </div>
        </AdminLayout>
    );
}
