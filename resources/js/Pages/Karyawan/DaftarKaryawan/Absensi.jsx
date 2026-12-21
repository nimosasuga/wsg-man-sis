import React, { useEffect, useRef, useState } from "react";
import { Head, Link, router } from "@inertiajs/react";
import {
    ArrowLeft,
    CalendarCheck2,
    ChevronRight,
    Clock,
    ExternalLink,
    Home,
    Mail,
    MapPin,
    RotateCcw,
    Search,
    Timer,
    UserCheck,
    X,
} from "lucide-react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import AdminLayout from "../../../Layouts/AdminLayout";
import { displayText, formatNumber } from "./employeeUi";

const SHORT_MONTHS = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];

const ABSEN_TONE = {
    MASUK: "border-emerald-200 bg-emerald-50 text-emerald-700",
    "BERANGKAT LUAR KOTA": "border-sky-200 bg-sky-50 text-sky-700",
    "PULANG DARI LUAR KOTA": "border-indigo-200 bg-indigo-50 text-indigo-700",
    IZIN: "border-amber-200 bg-amber-50 text-amber-800",
    SAKIT: "border-rose-200 bg-rose-50 text-rose-700",
};

const formatBulanLabel = (raw) => String(raw || "").replace(/^[A-L]\./, "");

const formatTime = (value) => {
    if (!value) {
        return "-";
    }
    const text = String(value);
    const match = text.match(/(\d{2}:\d{2})/);

    return match ? match[1] : text;
};

const formatDuration = (value) => {
    if (!value) {
        return "-";
    }

    return String(value).trim().replace(/\.\d+$/, "") || "-";
};

const formatDateTimeId = (value) => {
    if (!value) {
        return "-";
    }
    const match = String(value).match(/^(\d{4})-(\d{2})-(\d{2})[T ](\d{2}):(\d{2})/);
    if (!match) {
        return String(value);
    }
    const [, year, month, day, hour, minute] = match;
    const monthLabel = SHORT_MONTHS[Number(month) - 1] || month;

    return `${Number(day)} ${monthLabel} ${year} ${hour}.${minute}`;
};

const formatOvt = (value) => {
    const text = String(value ?? "").trim();
    if (!text) {
        return "-";
    }
    if (/jam/i.test(text)) {
        return text.toUpperCase();
    }

    return `${text} JAM`;
};

const formatRupiah = (value) => {
    const num = Number(String(value ?? 0).replace(/[^\d.-]/g, ""));
    if (!Number.isFinite(num)) {
        return "Rp0";
    }

    return `Rp${Math.round(num).toLocaleString("id-ID")}`;
};

const parseCoords = (value) => {
    const match = String(value ?? "").match(/(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)/);
    if (!match) {
        return null;
    }
    const lat = Number(match[1]);
    const lng = Number(match[2]);
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
        return null;
    }
    if (Math.abs(lat) < 0.00001 && Math.abs(lng) < 0.00001) {
        return null;
    }
    if (Math.abs(lat) > 90 || Math.abs(lng) > 180) {
        return null;
    }

    return { lat, lng };
};

function AbsenStatusPill({ value }) {
    const label = String(value || "").trim().toUpperCase() || "LAINNYA";

    return (
        <span
            className={`inline-flex rounded-full border px-2.5 py-0.5 text-[11px] font-bold tracking-wide ${
                ABSEN_TONE[label] || "border-slate-200 bg-slate-100 text-slate-600"
            }`}
        >
            {label}
        </span>
    );
}

function SummaryCard({ title, value, icon: Icon, tone }) {
    return (
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
            <div className="flex items-start justify-between gap-3">
                <div>
                    <p className="text-xs font-semibold text-slate-500">{title}</p>
                    <p className="mt-1.5 text-2xl font-bold tracking-tight text-slate-950">
                        {formatNumber(value)}
                    </p>
                </div>
                <div className={`grid h-10 w-10 shrink-0 place-items-center rounded-lg ${tone}`}>
                    <Icon size={19} />
                </div>
            </div>
        </div>
    );
}

function CoordMapBox({ value, label }) {
    const coords = parseCoords(value);
    const mapContainerRef = useRef(null);

    useEffect(() => {
        if (!coords || !mapContainerRef.current) {
            return undefined;
        }

        const map = L.map(mapContainerRef.current, {
            center: [coords.lat, coords.lng],
            zoom: 15,
            zoomControl: false,
            attributionControl: false,
            dragging: false,
            scrollWheelZoom: false,
            doubleClickZoom: false,
        });

        L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
            maxZoom: 19,
        }).addTo(map);

        L.circleMarker([coords.lat, coords.lng], {
            radius: 8,
            color: "#ffffff",
            weight: 2,
            fillColor: "#dc2626",
            fillOpacity: 1,
        }).addTo(map);

        const resizeTimer = window.setTimeout(() => map.invalidateSize(), 180);

        return () => {
            window.clearTimeout(resizeTimer);
            map.remove();
        };
    }, [coords?.lat, coords?.lng]);

    if (!coords) {
        return (
            <div className="flex h-32 w-full flex-col items-center justify-center rounded-lg bg-[#90dff2]/80 text-slate-600">
                <MapPin size={22} className="fill-slate-600 text-slate-600" />
                <span className="mt-1 text-[11px] font-medium text-slate-700">
                    Koordinat belum terekam
                </span>
            </div>
        );
    }

    const googleMapsUrl = `https://www.google.com/maps?q=${coords.lat},${coords.lng}`;

    return (
        <div className="space-y-1.5">
            <div
                ref={mapContainerRef}
                aria-label={label}
                className="h-36 w-full overflow-hidden rounded-lg border border-slate-200 bg-slate-100"
            />
            <div className="flex items-center justify-between gap-2 text-[11px] text-slate-500">
                <span className="font-mono">{coords.lat.toFixed(5)}, {coords.lng.toFixed(5)}</span>
                <a
                    href={googleMapsUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 font-semibold text-[#635bff] hover:underline"
                >
                    Google Maps
                    <ExternalLink size={11} />
                </a>
            </div>
        </div>
    );
}

function DetailRow({ label, children, alignTop = false }) {
    return (
        <div className={`grid grid-cols-[120px_minmax(0,1fr)] gap-3 py-3 sm:grid-cols-[140px_minmax(0,1fr)] ${alignTop ? "items-start" : "items-center"}`}>
            <span className="text-xs font-medium text-slate-500">{label}</span>
            <div className="min-w-0 text-sm font-medium text-slate-900">{children}</div>
        </div>
    );
}

function AbsensiDetailDrawer({ record, onClose }) {
    useEffect(() => {
        if (!record) {
            return undefined;
        }
        const onKeyDown = (event) => {
            if (event.key === "Escape") {
                onClose();
            }
        };
        window.addEventListener("keydown", onKeyDown);

        return () => window.removeEventListener("keydown", onKeyDown);
    }, [record, onClose]);

    if (!record) {
        return null;
    }

    const isApproved = record.approval_ovt !== null && record.approval_ovt !== undefined && String(record.approval_ovt).trim() !== "";
    const approvalLabel = isApproved ? `APPROVED (${Number(record.approval_ovt)} JAM)` : "BELUM APPROVAL";

    return (
        <div className="fixed inset-0 z-50 flex justify-end" role="dialog" aria-modal="true" aria-label="Detail Absensi Karyawan">
            <div className="fixed inset-0 bg-slate-950/40 backdrop-blur-[1px]" onClick={onClose} />

            <aside className="relative z-10 flex h-full w-full max-w-lg flex-col bg-white shadow-2xl">
                <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
                    <div>
                        <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                            Detail Absensi
                        </p>
                        <h2 className="mt-0.5 text-base font-bold text-slate-950">
                            {displayText(record.nama)}
                        </h2>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        aria-label="Tutup detail"
                        className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-500 transition hover:bg-slate-100 hover:text-slate-900"
                    >
                        <X size={18} />
                    </button>
                </div>

                <div className="flex-1 divide-y divide-slate-100 overflow-y-auto px-5 py-2">
                    <DetailRow label="Area">
                        <span className="inline-flex items-center gap-1.5 font-bold text-slate-950">
                            <Home size={15} className="fill-rose-600 text-rose-600" />
                            {displayText(record.area)}
                        </span>
                    </DetailRow>

                    <DetailRow label="Project">
                        {displayText(record.project)}
                    </DetailRow>

                    <DetailRow label="Nama">
                        <div className="flex items-center justify-between gap-2">
                            <span className="truncate font-semibold text-slate-900">
                                {displayText(record.nama)}
                            </span>
                            {record.employee_id_key && (
                                <Link
                                    href={`/daftar-karyawan/${record.employee_id_key}`}
                                    aria-label={`Buka profil ${record.nama}`}
                                    title="Buka profil karyawan"
                                    className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-slate-300 text-slate-500 transition hover:border-[#635bff] hover:bg-[#f1efff] hover:text-[#635bff]"
                                >
                                    <ChevronRight size={15} />
                                </Link>
                            )}
                        </div>
                    </DetailRow>

                    <DetailRow label="Jabatan">
                        {displayText(record.jabatan)}
                    </DetailRow>

                    <DetailRow label="Email">
                        {record.email ? (
                            <div className="flex items-center justify-between gap-2">
                                <span className="truncate">{record.email}</span>
                                <a
                                    href={`mailto:${record.email}`}
                                    aria-label={`Kirim email ke ${record.email}`}
                                    className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-slate-500 transition hover:bg-slate-100 hover:text-[#635bff]"
                                >
                                    <Mail size={15} />
                                </a>
                            </div>
                        ) : (
                            "-"
                        )}
                    </DetailRow>

                    <DetailRow label="Status">
                        <AbsenStatusPill value={record.status} />
                    </DetailRow>

                    <DetailRow label="Waktu Masuk">
                        {formatDateTimeId(record.waktu_masuk)}
                    </DetailRow>

                    <DetailRow label="Waktu Pulang">
                        {formatDateTimeId(record.waktu_pulang)}
                    </DetailRow>

                    <DetailRow label="Total Jam">
                        <span className="font-semibold">{formatDuration(record.total_waktu_kerja)}</span>
                    </DetailRow>

                    <DetailRow label="OVT">
                        {formatOvt(record.jam_overtime)}
                    </DetailRow>

                    <DetailRow label="Total OVT">
                        {formatRupiah(record.total_ovt)}
                    </DetailRow>

                    <DetailRow label="Status Approval">
                        <span
                            className={`inline-flex rounded-full border px-2.5 py-0.5 text-[11px] font-bold tracking-wide ${
                                isApproved
                                    ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                                    : "border-slate-200 bg-slate-100 text-slate-700"
                            }`}
                        >
                            {approvalLabel}
                        </span>
                    </DetailRow>

                    {record.keterangan && (
                        <DetailRow label="Keterangan" alignTop>
                            <p className="text-slate-700">{record.keterangan}</p>
                        </DetailRow>
                    )}

                    <DetailRow label="Maps Masuk" alignTop>
                        <CoordMapBox value={record.maps_masuk} label="Peta lokasi masuk" />
                    </DetailRow>

                    <DetailRow label="Maps Pulang" alignTop>
                        <CoordMapBox value={record.maps_pulang} label="Peta lokasi pulang" />
                    </DetailRow>
                </div>

                <div className="flex items-center justify-between border-t border-slate-200 bg-slate-50 px-5 py-3">
                    <span className="text-xs text-slate-400">ID Log: {record.id_key}</span>
                    <button
                        type="button"
                        onClick={onClose}
                        className="rounded-lg border border-slate-200 bg-white px-4 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-100"
                    >
                        Tutup
                    </button>
                </div>
            </aside>
        </div>
    );
}

export default function Absensi({ records = { data: [], links: [] }, summary = {}, filters = {}, options = {} }) {
    const [search, setSearch] = useState(filters.search || "");
    const [bulan, setBulan] = useState(filters.bulan || "all");
    const [area, setArea] = useState(filters.area || "all");
    const [status, setStatus] = useState(filters.status || "all");
    const [selectedRecord, setSelectedRecord] = useState(null);

    const applyFilters = (next = {}) => {
        const params = {
            search: next.search ?? search,
            bulan: next.bulan ?? bulan,
            area: next.area ?? area,
            status: next.status ?? status,
        };

        const cleaned = {};
        if (params.search && params.search.trim()) cleaned.search = params.search.trim();
        if (params.bulan && params.bulan !== "all") cleaned.bulan = params.bulan;
        if (params.area && params.area !== "all") cleaned.area = params.area;
        if (params.status && params.status !== "all") cleaned.status = params.status;

        router.get("/daftar-karyawan/absensi", cleaned, {
            preserveState: true,
            replace: true,
        });
    };

    const resetFilters = () => {
        setSearch("");
        setBulan("all");
        setArea("all");
        setStatus("all");
        router.get("/daftar-karyawan/absensi", {}, { preserveState: true, replace: true });
    };

    const rows = records.data || [];
    const hasFilter = search.trim() || bulan !== "all" || area !== "all" || status !== "all";

    return (
        <AdminLayout>
            <Head title="Absensi Karyawan" />

            <div className="space-y-5">
                <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
                    <div className="flex flex-col gap-4 p-5 sm:p-6 lg:flex-row lg:items-center lg:justify-between">
                        <div>
                            <div className="inline-flex items-center gap-2 rounded-full bg-rose-50 px-3 py-1 text-xs font-bold text-rose-600">
                                <CalendarCheck2 size={14} />
                                Log Absensi
                            </div>
                            <h1 className="mt-3 text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl">
                                Absensi Karyawan
                            </h1>
                            <p className="mt-1.5 max-w-2xl text-sm text-slate-500">
                                Riwayat kehadiran harian, dinas luar kota, dan lembur karyawan. Klik baris untuk melihat detail.
                            </p>
                        </div>
                        <Link
                            href="/daftar-karyawan"
                            className="inline-flex h-10 w-fit items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 text-xs font-semibold text-slate-700 shadow-sm transition hover:border-[#bdb8ff] hover:text-[#635bff]"
                        >
                            <ArrowLeft size={15} />
                            Menu Karyawan
                        </Link>
                    </div>
                    <div className="h-1 bg-gradient-to-r from-rose-500 via-amber-400 to-[#635bff]" />
                </section>

                <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                    <SummaryCard title="Total Log" value={summary.total} icon={CalendarCheck2} tone="bg-slate-100 text-slate-600" />
                    <SummaryCard title="Status Masuk" value={summary.masuk} icon={UserCheck} tone="bg-emerald-50 text-emerald-600" />
                    <SummaryCard title="Luar Kota" value={summary.luarKota} icon={MapPin} tone="bg-sky-50 text-sky-600" />
                    <SummaryCard title="Ada Overtime" value={summary.lembur} icon={Timer} tone="bg-amber-50 text-amber-600" />
                </div>

                <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
                    <form
                        onSubmit={(event) => {
                            event.preventDefault();
                            applyFilters();
                        }}
                        className="border-b border-slate-100 bg-slate-50/60 p-4"
                    >
                        <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-6">
                            <div className="lg:col-span-2">
                                <span className="mb-1 block text-xs font-semibold text-slate-500">Pencarian</span>
                                <div className="relative">
                                    <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                                    <input
                                        value={search}
                                        onChange={(event) => setSearch(event.target.value)}
                                        placeholder="Cari nama, area, atau nomor SI..."
                                        className="h-10 w-full rounded-lg border border-slate-200 bg-white pl-9 pr-8 text-sm font-medium text-slate-700 placeholder:text-slate-400 outline-none transition focus:border-[#a8a2ff] focus:ring-4 focus:ring-[#f1efff]"
                                    />
                                    {search && (
                                        <button
                                            type="button"
                                            onClick={() => {
                                                setSearch("");
                                                applyFilters({ search: "" });
                                            }}
                                            aria-label="Hapus pencarian"
                                            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                                        >
                                            <X size={15} />
                                        </button>
                                    )}
                                </div>
                            </div>

                            <label className="block">
                                <span className="mb-1 block text-xs font-semibold text-slate-500">Bulan</span>
                                <select
                                    value={bulan}
                                    onChange={(event) => {
                                        setBulan(event.target.value);
                                        applyFilters({ bulan: event.target.value });
                                    }}
                                    className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm font-medium text-slate-700 outline-none transition focus:border-[#a8a2ff] focus:ring-4 focus:ring-[#f1efff]"
                                >
                                    <option value="all">Semua</option>
                                    {(options.bulan || []).map((opt) => (
                                        <option key={opt} value={opt}>
                                            {formatBulanLabel(opt)}
                                        </option>
                                    ))}
                                </select>
                            </label>

                            <label className="block">
                                <span className="mb-1 block text-xs font-semibold text-slate-500">Area</span>
                                <select
                                    value={area}
                                    onChange={(event) => {
                                        setArea(event.target.value);
                                        applyFilters({ area: event.target.value });
                                    }}
                                    className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm font-medium text-slate-700 outline-none transition focus:border-[#a8a2ff] focus:ring-4 focus:ring-[#f1efff]"
                                >
                                    <option value="all">Semua</option>
                                    {(options.area || []).map((opt) => (
                                        <option key={opt} value={opt}>
                                            {opt}
                                        </option>
                                    ))}
                                </select>
                            </label>

                            <label className="block">
                                <span className="mb-1 block text-xs font-semibold text-slate-500">Status</span>
                                <select
                                    value={status}
                                    onChange={(event) => {
                                        setStatus(event.target.value);
                                        applyFilters({ status: event.target.value });
                                    }}
                                    className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm font-medium text-slate-700 outline-none transition focus:border-[#a8a2ff] focus:ring-4 focus:ring-[#f1efff]"
                                >
                                    <option value="all">Semua</option>
                                    {(options.status || []).map((opt) => (
                                        <option key={opt} value={opt}>
                                            {opt}
                                        </option>
                                    ))}
                                </select>
                            </label>

                            <div className="flex items-end gap-2">
                                <button
                                    type="submit"
                                    className="h-10 flex-1 rounded-lg bg-[#635bff] px-4 text-xs font-semibold text-white transition hover:bg-[#554de8]"
                                >
                                    Cari
                                </button>
                                {hasFilter && (
                                    <button
                                        type="button"
                                        onClick={resetFilters}
                                        aria-label="Reset filter"
                                        title="Reset filter"
                                        className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition hover:bg-slate-100"
                                    >
                                        <RotateCcw size={15} />
                                    </button>
                                )}
                            </div>
                        </div>
                    </form>

                    <div className="hidden md:block">
                        <div className="table-scroll max-h-[64vh] overflow-auto">
                            <table className="w-full text-left text-sm">
                                <thead className="sticky top-0 z-20 bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-500 shadow-[0_1px_0_rgba(226,232,240,1)]">
                                    <tr>
                                        <th className="px-4 py-3">Tanggal</th>
                                        <th className="px-4 py-3">Nama & Area</th>
                                        <th className="px-4 py-3">Masuk / Pulang</th>
                                        <th className="px-4 py-3">Total Jam</th>
                                        <th className="px-4 py-3">Overtime</th>
                                        <th className="px-4 py-3">Status</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100">
                                    {rows.map((row) => (
                                        <tr
                                            key={row.id_key}
                                            tabIndex={0}
                                            onClick={() => setSelectedRecord(row)}
                                            onKeyDown={(event) => {
                                                if (event.key === "Enter" || event.key === " ") {
                                                    event.preventDefault();
                                                    setSelectedRecord(row);
                                                }
                                            }}
                                            className="cursor-pointer transition hover:bg-[#f8f7ff] focus:bg-[#f8f7ff] focus:outline-none"
                                        >
                                            <td className="px-4 py-3 text-xs">
                                                <p className="font-bold text-slate-900">{displayText(row.tanggal)}</p>
                                                <p className="mt-0.5 text-slate-500">{formatBulanLabel(row.bulan) || "-"}</p>
                                            </td>
                                            <td className="px-4 py-3">
                                                <p className="font-bold text-slate-900">{displayText(row.nama)}</p>
                                                <p className="mt-0.5 text-xs text-slate-500">
                                                    {displayText(row.area)}
                                                    {row.nomer_si ? ` · SI: ${row.nomer_si}` : ""}
                                                </p>
                                            </td>
                                            <td className="px-4 py-3 text-xs text-slate-700">
                                                <div className="flex items-center gap-1.5">
                                                    <Clock size={13} className="text-emerald-500" />
                                                    <span>Masuk: <b>{formatTime(row.waktu_masuk)}</b></span>
                                                </div>
                                                <div className="mt-0.5 flex items-center gap-1.5">
                                                    <Clock size={13} className="text-rose-400" />
                                                    <span>Pulang: <b>{formatTime(row.waktu_pulang)}</b></span>
                                                </div>
                                            </td>
                                            <td className="px-4 py-3 text-xs font-semibold text-slate-700">
                                                {formatDuration(row.total_waktu_kerja)}
                                            </td>
                                            <td className="px-4 py-3 text-xs text-slate-700">
                                                <p className="font-semibold">{displayText(row.jam_overtime)}</p>
                                                {row.lembur && <p className="mt-0.5 text-slate-500">{row.lembur}</p>}
                                            </td>
                                            <td className="px-4 py-3">
                                                <AbsenStatusPill value={row.status} />
                                                {row.keterangan && (
                                                    <p className="mt-1 max-w-[200px] truncate text-[11px] text-slate-500" title={row.keterangan}>
                                                        {row.keterangan}
                                                    </p>
                                                )}
                                            </td>
                                        </tr>
                                    ))}
                                    {!rows.length && (
                                        <tr>
                                            <td colSpan={6} className="px-4 py-12 text-center text-sm font-medium text-slate-500">
                                                Tidak ada log absensi yang sesuai filter.
                                            </td>
                                        </tr>
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </div>

                    <div className="divide-y divide-slate-100 md:hidden">
                        {rows.map((row) => (
                            <div
                                key={row.id_key}
                                role="button"
                                tabIndex={0}
                                onClick={() => setSelectedRecord(row)}
                                onKeyDown={(event) => {
                                    if (event.key === "Enter" || event.key === " ") {
                                        event.preventDefault();
                                        setSelectedRecord(row);
                                    }
                                }}
                                className="cursor-pointer p-4 transition active:bg-[#f8f7ff]"
                            >
                                <div className="flex items-start justify-between gap-2">
                                    <div className="min-w-0">
                                        <p className="truncate font-bold text-slate-900">{displayText(row.nama)}</p>
                                        <p className="text-xs text-slate-500">
                                            {displayText(row.tanggal)} · {displayText(row.area)}
                                        </p>
                                    </div>
                                    <AbsenStatusPill value={row.status} />
                                </div>
                                <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-600">
                                    <span>Masuk: <b>{formatTime(row.waktu_masuk)}</b></span>
                                    <span>Pulang: <b>{formatTime(row.waktu_pulang)}</b></span>
                                    <span>Jam: <b>{formatDuration(row.total_waktu_kerja)}</b></span>
                                </div>
                            </div>
                        ))}
                        {!rows.length && (
                            <div className="px-4 py-10 text-center text-sm font-medium text-slate-500">
                                Tidak ada log absensi yang sesuai filter.
                            </div>
                        )}
                    </div>

                    {records.total > 0 && (
                        <div className="flex flex-col gap-3 border-t border-slate-100 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
                            <p className="text-xs font-semibold text-slate-500">
                                Menampilkan {formatNumber(records.from)}-{formatNumber(records.to)} dari{" "}
                                {formatNumber(records.total)} log
                            </p>
                            <div className="flex flex-wrap items-center gap-1">
                                {(records.links || []).map((link, index) => {
                                    const label = String(link.label || "")
                                        .replace(/&laquo;\s*Previous/i, "Sebelumnya")
                                        .replace(/Next\s*&raquo;/i, "Berikutnya")
                                        .replace(/&laquo;|&raquo;/g, "")
                                        .trim();

                                    if (!link.url) {
                                        return (
                                            <span
                                                key={`${label}-${index}`}
                                                className="rounded-lg border border-slate-100 px-2.5 py-1.5 text-xs font-semibold text-slate-300"
                                            >
                                                {label}
                                            </span>
                                        );
                                    }

                                    return (
                                        <Link
                                            key={`${label}-${index}`}
                                            href={link.url}
                                            preserveState
                                            className={`rounded-lg border px-2.5 py-1.5 text-xs font-bold transition ${
                                                link.active
                                                    ? "border-[#635bff] bg-[#635bff] text-white"
                                                    : "border-slate-200 text-slate-600 hover:bg-slate-50"
                                            }`}
                                        >
                                            {label}
                                        </Link>
                                    );
                                })}
                            </div>
                        </div>
                    )}
                </section>
            </div>

            <AbsensiDetailDrawer record={selectedRecord} onClose={() => setSelectedRecord(null)} />
        </AdminLayout>
    );
}
