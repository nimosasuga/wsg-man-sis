import React, { useEffect, useMemo, useRef, useState } from "react";
import { Head, Link, router } from "@inertiajs/react";
import {
    ArrowLeft,
    Calendar,
    CalendarCheck2,
    ChevronLeft,
    ChevronRight,
    Clock,
    Download,
    ExternalLink,
    FileSpreadsheet,
    Home,
    Loader2,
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
const SHORT_DAYS = ["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"];
const FULL_DAYS = ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"];

const formatDateShortId = (value) => {
    const match = String(value || "").match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (!match) {
        return { dayShort: "-", dayFull: "-", dateLabel: displayText(value) };
    }
    const year = Number(match[1]);
    const month = Number(match[2]);
    const day = Number(match[3]);
    const dt = new Date(year, month - 1, day);
    const dayIndex = dt.getDay();

    return {
        dayShort: SHORT_DAYS[dayIndex] || "-",
        dayFull: FULL_DAYS[dayIndex] || "-",
        dateLabel: `${day} ${SHORT_MONTHS[month - 1] || month} ${year}`,
    };
};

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
        <div className="fixed inset-0 z-[60] flex justify-end" role="dialog" aria-modal="true" aria-label="Detail Absensi Karyawan">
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

const EXPORT_RANGES = [
    { key: "today", label: "Hari Ini", desc: "Data absensi hari berjalan" },
    { key: "week", label: "Per Minggu", desc: "7 hari terakhir" },
    { key: "month", label: "Per Bulan", desc: "30 hari terakhir" },
    { key: "3months", label: "Per 3 Bulan", desc: "90 hari terakhir" },
    { key: "6months", label: "Per 6 Bulan", desc: "180 hari terakhir" },
    { key: "1year", label: "1 Tahun", desc: "365 hari terakhir" },
    { key: "all", label: "Semuanya", desc: "Seluruh riwayat absensi" },
];

function ExportAbsensiModal({ open, onClose, pageFilters }) {
    const [lang, setLang] = useState("id");
    const [range, setRange] = useState("month");

    useEffect(() => {
        if (!open) {
            return undefined;
        }
        const onKeyDown = (event) => {
            if (event.key === "Escape") {
                onClose();
            }
        };
        window.addEventListener("keydown", onKeyDown);

        return () => window.removeEventListener("keydown", onKeyDown);
    }, [open, onClose]);

    if (!open) {
        return null;
    }

    const activeFilterLabels = [];
    if (pageFilters.search?.trim()) activeFilterLabels.push(`Cari: "${pageFilters.search.trim()}"`);
    if (pageFilters.area && pageFilters.area !== "all") activeFilterLabels.push(`Area: ${pageFilters.area}`);
    if (pageFilters.status && pageFilters.status !== "all") activeFilterLabels.push(`Status: ${pageFilters.status}`);

    const handleDownload = () => {
        const params = new URLSearchParams({ lang, range });
        if (pageFilters.search?.trim()) params.set("search", pageFilters.search.trim());
        if (pageFilters.area && pageFilters.area !== "all") params.set("area", pageFilters.area);
        if (pageFilters.status && pageFilters.status !== "all") params.set("status", pageFilters.status);

        window.location.href = `/daftar-karyawan/absensi/export.xlsx?${params.toString()}`;
        onClose();
    };

    return (
        <div
            className="fixed inset-0 z-50 flex items-center justify-center p-4"
            role="dialog"
            aria-modal="true"
            aria-label="Export Absensi ke Excel"
        >
            <div
                className="fixed inset-0 bg-slate-950/50 backdrop-blur-md transition-opacity"
                onClick={onClose}
            />

            <div className="relative z-10 w-full max-w-lg overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-2xl">
                <div className="flex items-start justify-between gap-3 border-b border-slate-200 bg-gradient-to-r from-emerald-50/80 via-white to-slate-50 px-5 py-4">
                    <div>
                        <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100/80 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700">
                            <FileSpreadsheet size={12} />
                            Export Excel (.xlsx)
                        </div>
                        <h2 className="mt-1.5 text-lg font-bold tracking-tight text-slate-950">
                            Download Laporan Absensi
                        </h2>
                        <p className="mt-0.5 text-xs text-slate-500">
                            Pilih bahasa kolom dan rentang waktu. File sudah terformat rapi & siap cetak.
                        </p>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        aria-label="Tutup popup export"
                        className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-500 transition hover:bg-slate-100 hover:text-slate-900"
                    >
                        <X size={18} />
                    </button>
                </div>

                <div className="space-y-5 p-5">
                    <div>
                        <p className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-500">
                            Versi Bahasa Excel
                        </p>
                        <div className="grid grid-cols-2 gap-2.5">
                            {[
                                { value: "id", title: "Bahasa Indonesia", sub: "Header & label ID" },
                                { value: "en", title: "English Version", sub: "EN headers & labels" },
                            ].map((item) => {
                                const active = lang === item.value;

                                return (
                                    <button
                                        key={item.value}
                                        type="button"
                                        onClick={() => setLang(item.value)}
                                        className={`rounded-xl border p-3 text-left transition ${
                                            active
                                                ? "border-emerald-500 bg-emerald-50 ring-2 ring-emerald-500/20"
                                                : "border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50"
                                        }`}
                                    >
                                        <p className={`text-sm font-bold ${active ? "text-emerald-800" : "text-slate-900"}`}>
                                            {item.title}
                                        </p>
                                        <p className={`mt-0.5 text-[11px] ${active ? "text-emerald-600" : "text-slate-500"}`}>
                                            {item.sub}
                                        </p>
                                    </button>
                                );
                            })}
                        </div>
                    </div>

                    <div>
                        <p className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-500">
                            Rentang Waktu
                        </p>
                        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                            {EXPORT_RANGES.map((item) => {
                                const active = range === item.key;

                                return (
                                    <button
                                        key={item.key}
                                        type="button"
                                        onClick={() => setRange(item.key)}
                                        className={`rounded-xl border px-3 py-2.5 text-left transition ${
                                            active
                                                ? "border-[#635bff] bg-[#f4f3ff] ring-2 ring-[#635bff]/20"
                                                : "border-slate-200 bg-slate-50/70 hover:border-[#bdb8ff] hover:bg-white"
                                        }`}
                                    >
                                        <p className={`text-xs font-bold ${active ? "text-[#635bff]" : "text-slate-900"}`}>
                                            {item.label}
                                        </p>
                                        <p className="mt-0.5 text-[10px] text-slate-500">{item.desc}</p>
                                    </button>
                                );
                            })}
                        </div>
                    </div>

                    {activeFilterLabels.length > 0 && (
                        <div className="rounded-lg border border-amber-200 bg-amber-50/80 px-3 py-2 text-[11px] font-medium text-amber-800">
                            Mengikuti filter aktif halaman: <b>{activeFilterLabels.join(" · ")}</b>
                        </div>
                    )}
                </div>

                <div className="flex items-center justify-end gap-2 border-t border-slate-200 bg-slate-50 px-5 py-3">
                    <button
                        type="button"
                        onClick={onClose}
                        className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-100"
                    >
                        Batal
                    </button>
                    <button
                        type="button"
                        onClick={handleDownload}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-emerald-700"
                    >
                        <Download size={14} />
                        Download Excel ({lang.toUpperCase()})
                    </button>
                </div>
            </div>
        </div>
    );
}

function DailyAbsensiModal({
    tanggal,
    loading,
    error,
    payload,
    activeStatus,
    onStatusChange,
    onRetry,
    onSelectRecord,
    onClose,
    isDetailOpen,
    pageArea,
    pageSearch,
}) {
    const [keyword, setKeyword] = useState("");
    const [exportLang, setExportLang] = useState("id");

    useEffect(() => {
        setKeyword("");
    }, [tanggal]);

    useEffect(() => {
        if (!tanggal) {
            return undefined;
        }
        const onKeyDown = (event) => {
            if (event.key === "Escape" && !isDetailOpen) {
                onClose();
            }
        };
        window.addEventListener("keydown", onKeyDown);

        return () => window.removeEventListener("keydown", onKeyDown);
    }, [tanggal, isDetailOpen, onClose]);

    const records = payload?.records || [];
    const statusCounts = payload?.statusCounts || {};
    const statusTabs = useMemo(() => {
        const keys = Object.keys(statusCounts);
        if (activeStatus !== "all" && !keys.includes(activeStatus)) {
            keys.push(activeStatus);
        }

        return keys;
    }, [statusCounts, activeStatus]);

    const filteredRows = useMemo(() => {
        const needle = keyword.trim().toLowerCase();

        return records.filter((row) => {
            const rowStatus = String(row.status || "").trim().toUpperCase() || "LAINNYA";
            if (activeStatus !== "all" && rowStatus !== activeStatus) {
                return false;
            }
            if (!needle) {
                return true;
            }

            return (
                String(row.nama || "").toLowerCase().includes(needle) ||
                String(row.area || "").toLowerCase().includes(needle) ||
                String(row.jabatan || "").toLowerCase().includes(needle) ||
                String(row.nomer_si || "").toLowerCase().includes(needle) ||
                String(row.keterangan || "").toLowerCase().includes(needle)
            );
        });
    }, [records, activeStatus, keyword]);

    if (!tanggal) {
        return null;
    }

    const formatted = formatDateShortId(tanggal);

    const handleExportDaily = () => {
        const params = new URLSearchParams({
            tanggal,
            lang: exportLang,
        });
        const effectiveSearch = keyword.trim() || pageSearch?.trim() || "";
        if (effectiveSearch) params.set("search", effectiveSearch);
        if (pageArea && pageArea !== "all") params.set("area", pageArea);
        if (activeStatus && activeStatus !== "all") params.set("status", activeStatus);

        window.location.href = `/daftar-karyawan/absensi/export.xlsx?${params.toString()}`;
    };

    return (
        <div
            className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6"
            role="dialog"
            aria-modal="true"
            aria-label={`Absensi Harian ${formatted.dateLabel}`}
        >
            <div
                className="fixed inset-0 bg-slate-950/50 backdrop-blur-md transition-opacity"
                onClick={onClose}
            />

            <div className="relative z-10 flex max-h-[88vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-2xl">
                <div className="flex items-start justify-between gap-4 border-b border-slate-200 bg-gradient-to-r from-slate-50 via-white to-[#f7f6ff] px-5 py-4">
                    <div className="min-w-0 flex-1">
                        <div className="inline-flex items-center gap-1.5 rounded-full bg-[#f1efff] px-2.5 py-0.5 text-[11px] font-bold text-[#635bff]">
                            <Calendar size={12} />
                            Filter Perhari
                        </div>
                        <div className="mt-1.5 flex flex-wrap items-center gap-2.5">
                            <h2 className="text-lg font-bold tracking-tight text-slate-950 sm:text-xl">
                                {formatted.dayFull}, {formatted.dateLabel}
                            </h2>
                            <div className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50/70 p-0.5">
                                <button
                                    type="button"
                                    onClick={() => setExportLang("id")}
                                    className={`rounded-md px-1.5 py-0.5 text-[10px] font-bold transition ${
                                        exportLang === "id"
                                            ? "bg-white text-emerald-700 shadow-sm"
                                            : "text-emerald-700/70 hover:text-emerald-800"
                                    }`}
                                >
                                    ID
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setExportLang("en")}
                                    className={`rounded-md px-1.5 py-0.5 text-[10px] font-bold transition ${
                                        exportLang === "en"
                                            ? "bg-white text-emerald-700 shadow-sm"
                                            : "text-emerald-700/70 hover:text-emerald-800"
                                    }`}
                                >
                                    EN
                                </button>
                                <button
                                    type="button"
                                    disabled={loading || filteredRows.length === 0}
                                    onClick={handleExportDaily}
                                    className="ml-0.5 inline-flex items-center gap-1 rounded-md bg-emerald-600 px-2.5 py-1 text-[11px] font-bold text-white transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
                                >
                                    <FileSpreadsheet size={13} />
                                    Export Excel
                                </button>
                            </div>
                        </div>
                        <p className="mt-0.5 text-xs text-slate-500">
                            {loading
                                ? "Memuat data absensi harian..."
                                : `${formatNumber(payload?.total ?? 0)} log tercatat. Klik baris untuk buka detail & peta.`}
                        </p>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        aria-label="Tutup popup absensi harian"
                        className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-500 transition hover:bg-slate-100 hover:text-slate-900"
                    >
                        <X size={18} />
                    </button>
                </div>

                <div className="flex flex-col gap-3 border-b border-slate-100 bg-slate-50/70 px-5 py-3 lg:flex-row lg:items-center lg:justify-between">
                    <div className="flex flex-wrap items-center gap-1.5">
                        <button
                            type="button"
                            onClick={() => onStatusChange("all")}
                            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-bold transition ${
                                activeStatus === "all"
                                    ? "border-[#635bff] bg-[#635bff] text-white shadow-sm"
                                    : "border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:bg-slate-100"
                            }`}
                        >
                            <span>SEMUA</span>
                            <span
                                className={`rounded-full px-1.5 py-0.2 text-[10px] ${
                                    activeStatus === "all" ? "bg-white/20 text-white" : "bg-slate-100 text-slate-600"
                                }`}
                            >
                                {formatNumber(records.length)}
                            </span>
                        </button>

                        {statusTabs.map((statusKey) => {
                            const isActive = activeStatus === statusKey;
                            const count = statusCounts[statusKey] || 0;

                            return (
                                <button
                                    key={statusKey}
                                    type="button"
                                    onClick={() => onStatusChange(statusKey)}
                                    className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-bold transition ${
                                        isActive
                                            ? "border-slate-900 bg-slate-900 text-white shadow-sm"
                                            : `${ABSEN_TONE[statusKey] || "border-slate-200 bg-white text-slate-600"} hover:brightness-95`
                                    }`}
                                >
                                    <span>{statusKey}</span>
                                    <span
                                        className={`rounded-full px-1.5 py-0.2 text-[10px] ${
                                            isActive ? "bg-white/20 text-white" : "bg-white/80 text-slate-700"
                                        }`}
                                    >
                                        {formatNumber(count)}
                                    </span>
                                </button>
                            );
                        })}
                    </div>

                    <div className="relative w-full lg:w-64">
                        <Search size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                        <input
                            value={keyword}
                            onChange={(event) => setKeyword(event.target.value)}
                            placeholder="Filter nama / area..."
                            className="h-9 w-full rounded-lg border border-slate-200 bg-white pl-8 pr-7 text-xs font-medium text-slate-700 placeholder:text-slate-400 outline-none transition focus:border-[#a8a2ff] focus:ring-2 focus:ring-[#f1efff]"
                        />
                        {keyword && (
                            <button
                                type="button"
                                onClick={() => setKeyword("")}
                                aria-label="Hapus pencarian popup"
                                className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                            >
                                <X size={13} />
                            </button>
                        )}
                    </div>
                </div>

                <div className="min-h-0 flex-1 overflow-auto">
                    {loading ? (
                        <div className="flex flex-col items-center justify-center gap-2 py-16 text-slate-500">
                            <Loader2 size={24} className="animate-spin text-[#635bff]" />
                            <p className="text-xs font-semibold">Mengambil data absensi {formatted.dateLabel}...</p>
                        </div>
                    ) : error ? (
                        <div className="flex flex-col items-center justify-center gap-3 px-4 py-14 text-center">
                            <p className="text-sm font-semibold text-rose-600">{error}</p>
                            <button
                                type="button"
                                onClick={onRetry}
                                className="rounded-lg bg-[#635bff] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#554de8]"
                            >
                                Coba Lagi
                            </button>
                        </div>
                    ) : (
                        <>
                            <div className="hidden md:block">
                                <table className="w-full text-left text-sm">
                                    <thead className="sticky top-0 z-10 bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-500 shadow-[0_1px_0_rgba(226,232,240,1)]">
                                        <tr>
                                            <th className="w-12 px-4 py-3 text-center">#</th>
                                            <th className="px-4 py-3">Nama & Area</th>
                                            <th className="px-4 py-3">Masuk / Pulang</th>
                                            <th className="px-4 py-3">Total Jam</th>
                                            <th className="px-4 py-3">Overtime</th>
                                            <th className="px-4 py-3">Status</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-100">
                                        {filteredRows.map((row, index) => (
                                            <tr
                                                key={row.id_key}
                                                tabIndex={0}
                                                onClick={() => onSelectRecord(row)}
                                                onKeyDown={(event) => {
                                                    if (event.key === "Enter" || event.key === " ") {
                                                        event.preventDefault();
                                                        onSelectRecord(row);
                                                    }
                                                }}
                                                className="cursor-pointer transition hover:bg-[#f8f7ff] focus:bg-[#f8f7ff] focus:outline-none"
                                            >
                                                <td className="px-4 py-3 text-center text-xs font-semibold text-slate-400">
                                                    {index + 1}
                                                </td>
                                                <td className="px-4 py-3">
                                                    <p className="font-bold text-slate-900">{displayText(row.nama)}</p>
                                                    <p className="mt-0.5 text-xs text-slate-500">
                                                        {displayText(row.area)}
                                                        {row.jabatan ? ` · ${row.jabatan}` : ""}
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
                                        {!filteredRows.length && (
                                            <tr>
                                                <td colSpan={6} className="px-4 py-12 text-center text-sm font-medium text-slate-500">
                                                    Tidak ada data absensi pada tanggal ini untuk filter status/pencarian tersebut.
                                                </td>
                                            </tr>
                                        )}
                                    </tbody>
                                </table>
                            </div>

                            <div className="divide-y divide-slate-100 md:hidden">
                                {filteredRows.map((row) => (
                                    <div
                                        key={row.id_key}
                                        role="button"
                                        tabIndex={0}
                                        onClick={() => onSelectRecord(row)}
                                        onKeyDown={(event) => {
                                            if (event.key === "Enter" || event.key === " ") {
                                                event.preventDefault();
                                                onSelectRecord(row);
                                            }
                                        }}
                                        className="cursor-pointer p-4 transition active:bg-[#f8f7ff]"
                                    >
                                        <div className="flex items-start justify-between gap-2">
                                            <div className="min-w-0">
                                                <p className="truncate font-bold text-slate-900">{displayText(row.nama)}</p>
                                                <p className="text-xs text-slate-500">
                                                    {displayText(row.area)}
                                                    {row.jabatan ? ` · ${row.jabatan}` : ""}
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
                                {!filteredRows.length && (
                                    <div className="px-4 py-10 text-center text-sm font-medium text-slate-500">
                                        Tidak ada data absensi pada tanggal ini untuk filter status/pencarian tersebut.
                                    </div>
                                )}
                            </div>
                        </>
                    )}
                </div>

                <div className="flex items-center justify-between border-t border-slate-200 bg-slate-50 px-5 py-3">
                    <span className="text-xs font-medium text-slate-500">
                        Menampilkan <b>{formatNumber(filteredRows.length)}</b> dari <b>{formatNumber(records.length)}</b> log
                    </span>
                    <button
                        type="button"
                        onClick={onClose}
                        className="rounded-lg border border-slate-200 bg-white px-4 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-100"
                    >
                        Tutup
                    </button>
                </div>
            </div>
        </div>
    );
}

export default function Absensi({
    records = { data: [], links: [] },
    dailySummaries = [],
    dailyWeek = {},
    summary = {},
    filters = {},
    options = {},
}) {
    const [search, setSearch] = useState(filters.search || "");
    const [bulan, setBulan] = useState(filters.bulan || "all");
    const [area, setArea] = useState(filters.area || "all");
    const [status, setStatus] = useState(filters.status || "all");
    const [selectedRecord, setSelectedRecord] = useState(null);
    const [exportModalOpen, setExportModalOpen] = useState(false);
    const [dailyModalDate, setDailyModalDate] = useState(null);
    const [dailyStatus, setDailyStatus] = useState("all");
    const [dailyLoading, setDailyLoading] = useState(false);
    const [dailyError, setDailyError] = useState("");
    const [dailyPayload, setDailyPayload] = useState(null);
    const dailyAbortRef = useRef(null);

    const openDailyModal = async (tanggal, initialStatus = null) => {
        if (!tanggal) {
            return;
        }

        if (dailyAbortRef.current) {
            dailyAbortRef.current.abort();
        }
        const controller = new AbortController();
        dailyAbortRef.current = controller;

        const nextStatus =
            initialStatus !== null
                ? initialStatus
                : status && status !== "all"
                    ? String(status).trim().toUpperCase()
                    : "all";

        setDailyModalDate(tanggal);
        setDailyStatus(nextStatus);
        setDailyLoading(true);
        setDailyError("");
        setDailyPayload(null);

        const params = new URLSearchParams({ tanggal });
        if (search.trim()) params.set("search", search.trim());
        if (area && area !== "all") params.set("area", area);

        try {
            const response = await fetch(`/daftar-karyawan/absensi/harian?${params.toString()}`, {
                headers: { Accept: "application/json", "X-Requested-With": "XMLHttpRequest" },
                signal: controller.signal,
            });
            if (!response.ok) {
                throw new Error(`Gagal memuat data (${response.status})`);
            }
            const data = await response.json();
            setDailyPayload(data);
        } catch (err) {
            if (err.name !== "AbortError") {
                setDailyError(err.message || "Gagal memuat data absensi harian.");
            }
        } finally {
            if (dailyAbortRef.current === controller) {
                setDailyLoading(false);
            }
        }
    };

    const closeDailyModal = () => {
        if (dailyAbortRef.current) {
            dailyAbortRef.current.abort();
        }
        setDailyModalDate(null);
        setDailyError("");
    };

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

    const changeWeek = (nextOffset) => {
        const cleaned = {};
        if (search && search.trim()) cleaned.search = search.trim();
        if (bulan && bulan !== "all") cleaned.bulan = bulan;
        if (area && area !== "all") cleaned.area = area;
        if (status && status !== "all") cleaned.status = status;
        if (nextOffset > 0) cleaned.week = nextOffset;

        router.get("/daftar-karyawan/absensi", cleaned, {
            preserveState: true,
            preserveScroll: true,
            replace: true,
        });
    };

    const weekRangeLabel = dailyWeek.start && dailyWeek.end
        ? `${formatDateShortId(dailyWeek.start).dateLabel} – ${formatDateShortId(dailyWeek.end).dateLabel}`
        : "";
    const currentWeekOffset = Number(dailyWeek.offset || 0);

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
                        <div className="flex flex-wrap items-center gap-2">
                            <button
                                type="button"
                                onClick={() => setExportModalOpen(true)}
                                className="inline-flex h-10 w-fit items-center gap-2 rounded-lg bg-emerald-600 px-4 text-xs font-bold text-white shadow-sm transition hover:bg-emerald-700"
                            >
                                <FileSpreadsheet size={15} />
                                Export Excel
                            </button>
                            <Link
                                href="/daftar-karyawan"
                                className="inline-flex h-10 w-fit items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 text-xs font-semibold text-slate-700 shadow-sm transition hover:border-[#bdb8ff] hover:text-[#635bff]"
                            >
                                <ArrowLeft size={15} />
                                Menu Karyawan
                            </Link>
                        </div>
                    </div>
                    <div className="h-1 bg-gradient-to-r from-rose-500 via-amber-400 to-[#635bff]" />
                </section>

                <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                    <SummaryCard title="Total Log" value={summary.total} icon={CalendarCheck2} tone="bg-slate-100 text-slate-600" />
                    <SummaryCard title="Status Masuk" value={summary.masuk} icon={UserCheck} tone="bg-emerald-50 text-emerald-600" />
                    <SummaryCard title="Luar Kota" value={summary.luarKota} icon={MapPin} tone="bg-sky-50 text-sky-600" />
                    <SummaryCard title="Ada Overtime" value={summary.lembur} icon={Timer} tone="bg-amber-50 text-amber-600" />
                </div>

                <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                        <div>
                            <div className="flex items-center gap-2">
                                <Calendar size={16} className="text-[#635bff]" />
                                <h2 className="text-sm font-bold text-slate-900">Filter Absensi Perhari</h2>
                            </div>
                            <p className="mt-0.5 text-xs text-slate-500">
                                {currentWeekOffset === 0
                                    ? "Minggu berjalan (termasuk hari ini). Klik kartu untuk lihat detail & status harian."
                                    : `${currentWeekOffset} minggu sebelumnya. Klik kartu untuk lihat detail & status harian.`}
                            </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-1.5">
                            {currentWeekOffset > 0 && (
                                <button
                                    type="button"
                                    onClick={() => changeWeek(0)}
                                    className="inline-flex h-8 items-center rounded-lg border border-[#bdb8ff] bg-[#f4f3ff] px-2.5 text-[11px] font-bold text-[#635bff] transition hover:bg-[#eae8ff]"
                                >
                                    Hari Ini
                                </button>
                            )}
                            <button
                                type="button"
                                disabled={!dailyWeek.hasPrev}
                                onClick={() => changeWeek(currentWeekOffset + 1)}
                                aria-label="Minggu sebelumnya"
                                className="inline-flex h-8 items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 text-[11px] font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                            >
                                <ChevronLeft size={14} />
                                <span className="hidden sm:inline">Sebelumnya</span>
                            </button>
                            {weekRangeLabel && (
                                <span className="px-2 text-[11px] font-bold text-slate-700">
                                    {weekRangeLabel}
                                </span>
                            )}
                            <button
                                type="button"
                                disabled={!dailyWeek.hasNext}
                                onClick={() => changeWeek(Math.max(0, currentWeekOffset - 1))}
                                aria-label="Minggu berikutnya"
                                className="inline-flex h-8 items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 text-[11px] font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                            >
                                <span className="hidden sm:inline">Berikutnya</span>
                                <ChevronRight size={14} />
                            </button>
                        </div>
                    </div>

                    {dailySummaries.length > 0 ? (
                        <div className="mt-3.5 grid grid-cols-2 gap-2.5 sm:grid-cols-4 lg:grid-cols-7">
                            {dailySummaries.map((day) => {
                                const { dayShort, dateLabel } = formatDateShortId(day.tanggal);
                                const isSelected = dailyModalDate === day.tanggal;
                                const isToday = Boolean(day.isToday);

                                return (
                                    <button
                                        key={day.tanggal}
                                        type="button"
                                        onClick={() => openDailyModal(day.tanggal)}
                                        className={`group flex flex-col justify-between rounded-xl border p-3 text-left transition ${
                                            isSelected
                                                ? "border-[#635bff] bg-[#f4f3ff] ring-2 ring-[#635bff]/20"
                                                : isToday
                                                    ? "border-[#635bff]/60 bg-[#f8f7ff] hover:border-[#635bff] hover:shadow-sm"
                                                    : "border-slate-200 bg-slate-50/70 hover:border-[#bdb8ff] hover:bg-white hover:shadow-sm"
                                        }`}
                                    >
                                        <div className="flex items-center justify-between gap-1.5">
                                            <span
                                                className={`inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[10px] font-bold uppercase ${
                                                    isSelected || isToday
                                                        ? "bg-[#635bff] text-white"
                                                        : "bg-white text-slate-500 ring-1 ring-slate-200 group-hover:text-[#635bff]"
                                                }`}
                                            >
                                                {isToday && (
                                                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-300" />
                                                )}
                                                {isToday ? "HARI INI" : dayShort}
                                            </span>
                                            <span className="text-[11px] font-bold text-slate-700">
                                                {formatNumber(day.total)} log
                                            </span>
                                        </div>

                                        <p className="mt-2 text-xs font-bold text-slate-900">{dateLabel}</p>

                                        <div className="mt-2 flex flex-wrap items-center gap-1 text-[10px] font-semibold">
                                            {day.total === 0 ? (
                                                <span className="text-slate-400">Belum ada log</span>
                                            ) : (
                                                <>
                                                    {day.masuk > 0 && (
                                                        <span className="rounded bg-emerald-50 px-1.5 py-0.5 text-emerald-700">
                                                            M {day.masuk}
                                                        </span>
                                                    )}
                                                    {day.luarKota > 0 && (
                                                        <span className="rounded bg-sky-50 px-1.5 py-0.5 text-sky-700">
                                                            LK {day.luarKota}
                                                        </span>
                                                    )}
                                                    {day.izinSakit > 0 && (
                                                        <span className="rounded bg-amber-50 px-1.5 py-0.5 text-amber-800">
                                                            I/S {day.izinSakit}
                                                        </span>
                                                    )}
                                                </>
                                            )}
                                        </div>
                                    </button>
                                );
                            })}
                        </div>
                    ) : (
                        <p className="mt-3 text-xs text-slate-400">
                            Belum ada ringkasan harian untuk filter saat ini.
                        </p>
                    )}
                </section>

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

            <ExportAbsensiModal
                open={exportModalOpen}
                onClose={() => setExportModalOpen(false)}
                pageFilters={{ search, area, status }}
            />

            <DailyAbsensiModal
                tanggal={dailyModalDate}
                loading={dailyLoading}
                error={dailyError}
                payload={dailyPayload}
                activeStatus={dailyStatus}
                onStatusChange={setDailyStatus}
                onRetry={() => openDailyModal(dailyModalDate, dailyStatus)}
                onSelectRecord={setSelectedRecord}
                onClose={closeDailyModal}
                isDetailOpen={Boolean(selectedRecord)}
                pageArea={area}
                pageSearch={search}
            />

            <AbsensiDetailDrawer record={selectedRecord} onClose={() => setSelectedRecord(null)} />
        </AdminLayout>
    );
}
