import React, { useEffect, useMemo, useRef, useState } from "react";
import { Head, Link } from "@inertiajs/react";
import { ArrowLeft, CalendarDays, Clock3, ExternalLink, MapPin, Navigation, Radio, Route as RouteIcon, Truck, UserRound } from "lucide-react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import AdminLayout from "../../../Layouts/AdminLayout";

const MONTHS = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"];
const PAD = (number) => String(number).padStart(2, "0");
const RANGE_OPTIONS = [
    { key: "all", label: "Semua Waktu" },
    { key: "today", label: "Hari Ini" },
    { key: "week", label: "Minggu Ini" },
    { key: "month", label: "Bulan Ini" },
    { key: "custom", label: "Custom Date" },
];
const statusColor = {
    "Berjalan": "bg-blue-100 text-blue-800 ring-blue-200",
    "Proses Muat": "bg-amber-100 text-amber-800 ring-amber-200",
    "Kendala": "bg-rose-100 text-rose-800 ring-rose-200",
    "Selesai": "bg-slate-100 text-slate-800 ring-slate-200",
    "Tiba di Tujuan": "bg-emerald-100 text-emerald-800 ring-emerald-200",
};

function toDate(value) {
    if (!value) return null;
    const parsed = new Date(String(value).includes("T") ? String(value) : String(value).replace(" ", "T"));
    return Number.isNaN(parsed.getTime()) ? null : parsed;
}

function dateKey(value) {
    const date = toDate(value);
    return date ? `${date.getFullYear()}-${PAD(date.getMonth() + 1)}-${PAD(date.getDate())}` : "";
}

function dateKeyLocal(date) {
    return `${date.getFullYear()}-${PAD(date.getMonth() + 1)}-${PAD(date.getDate())}`;
}

function formatDateLong(value) {
    const date = toDate(value);
    return date ? `${date.getDate()} ${MONTHS[date.getMonth()]} ${date.getFullYear()}` : "-";
}

function relativeLabel(value) {
    const date = toDate(value);
    if (!date) return "-";
    const today = new Date();
    const todayKey = dateKeyLocal(today);
    const yesterdayKey = dateKeyLocal(new Date(today.getTime() - 86400000));
    const key = dateKeyLocal(date);
    if (key === todayKey) return `Hari ini, ${formatDateLong(date)}`;
    if (key === yesterdayKey) return `Kemarin, ${formatDateLong(date)}`;
    return formatDateLong(date);
}

function groupTimeline(history = []) {
    return history.reduce((groups, item) => {
        const current = groups[groups.length - 1];
        const key = dateKey(item.tanggal_jam);
        if (current && current.key === key) {
            current.items.push(item);
        } else {
            groups.push({ key, label: relativeLabel(item.tanggal_jam), items: [item] });
        }
        return groups;
    }, []);
}

function formatDuration(minutes) {
    const total = Math.max(0, Math.round(Number(minutes) || 0));
    const hours = Math.floor(total / 60);
    const rest = total % 60;
    return hours > 0 ? `${hours} Jam ${rest} Menit` : `${rest} Menit`;
}

function UnitProfileCard({ unit = {}, backUrl }) {
    const status = unit.status_label || "Berjalan";
    const mapsUrl = unit.latitude !== null && unit.longitude !== null ? `https://www.google.com/maps?q=${unit.latitude},${unit.longitude}` : null;

    return (
        <section className="rounded-[2rem] bg-slate-950 p-6 text-white shadow-[0_24px_70px_rgba(15,23,42,0.22)]">
            <div className="flex flex-wrap items-start justify-between gap-4">
                <Link href={backUrl} className="inline-flex h-10 items-center gap-2 rounded-xl border border-white/10 px-3 text-sm font-bold text-slate-200 transition hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"><ArrowLeft size={17} aria-hidden="true" /> Kembali</Link>
                {mapsUrl && <a href={mapsUrl} target="_blank" rel="noreferrer" className="inline-flex h-10 items-center gap-2 rounded-xl border border-white/10 px-3 text-sm font-bold text-slate-200 transition hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white">Buka di Google Maps <ExternalLink size={16} aria-hidden="true" /></a>}
            </div>
            <div className="mt-6 flex flex-col gap-5 sm:flex-row sm:items-center">
                <div className="grid h-16 w-16 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-blue-500 to-blue-700 text-2xl font-black text-white shadow-lg">{String(unit.nopol || "U").slice(0, 2).toUpperCase()}</div>
                <div className="min-w-0">
                    <p className="text-[11px] font-black uppercase tracking-[0.18em] text-blue-200">Unit Tracking</p>
                    <h1 className="mt-1 text-3xl font-black tracking-tight sm:text-4xl">{unit.nopol || "Nopol belum diisi"}</h1>
                    <div className="mt-3 flex flex-wrap items-center gap-3">
                        <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1.5 text-sm font-bold text-white"><UserRound size={14} aria-hidden="true" /> {unit.nama_driver || "Driver belum diisi"}</span>
                        <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-black ring-1 ${statusColor[status] || statusColor.Berjalan}`}><Radio size={14} className="animate-pulse" aria-hidden="true" /> {status}</span>
                    </div>
                </div>
            </div>
        </section>
    );
}

function UnitInfoCard({ unit = {} }) {
    const rows = [
        { label: "ID", value: unit.id },
        { label: "Nopol", value: unit.nopol },
        { label: "Nama Driver", value: unit.nama_driver },
        { label: "Waktu Update", value: toDate(unit.tanggal_jam)?.toLocaleString("id-ID", { day: "2-digit", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit" }) || unit.tanggal_jam || "-" },
        { label: "Koordinat", value: unit.location || "-" },
        { label: "Keterangan", value: unit.keterangan || "-" },
        { label: "Status Terkini", value: unit.status_label || "Berjalan" },
        { label: "Kendala", value: unit.issue && unit.issue !== "-" ? unit.issue : "-" },
    ];

    return (
        <section className="rounded-[2rem] bg-white p-6 shadow-[0_18px_45px_rgba(15,23,42,0.07)] ring-1 ring-slate-100">
            <div className="flex items-center gap-3">
                <div className="grid h-10 w-10 place-items-center rounded-2xl bg-blue-50 text-blue-700"><UserRound size={19} aria-hidden="true" /></div>
                <div><h2 className="text-sm font-black uppercase tracking-wide text-slate-950">Detail Info Unit</h2><p className="mt-1 text-xs font-semibold text-slate-500">User & informasi terakhir dari lapangan.</p></div>
            </div>
            <div className="mt-5 grid gap-3 sm:grid-cols-2">
                {rows.map(({ label, value }) => (
                    <div key={label} className="rounded-2xl bg-slate-50 px-4 py-3">
                        <p className="text-[11px] font-black uppercase tracking-wide text-slate-400">{label}</p>
                        <p className="mt-1 break-words text-sm font-bold leading-5 text-slate-900">{value || "-"}</p>
                    </div>
                ))}
            </div>
        </section>
    );
}

function LiveMapView({ unit = {}, path = [] }) {
    const mapElement = useRef(null);
    const latest = unit.latitude !== null && unit.longitude !== null ? [unit.latitude, unit.longitude] : null;

    useEffect(() => {
        if (!mapElement.current || !latest) return undefined;
        const map = L.map(mapElement.current).setView(latest, 15);
        L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
            attribution: "&copy; OpenStreetMap contributors",
            maxZoom: 19,
            className: "fleet-muted-map",
        }).addTo(map);

        if (path.length > 1) {
            L.polyline(path, { color: "#8ba3ff", weight: 3, opacity: 0.85 }).addTo(map);
        }

        path.slice(0, -1).forEach((point) => {
            L.circleMarker(point, { radius: 5, color: "#ffffff", weight: 2, fillColor: "#94a3b8", fillOpacity: 0.9 }).addTo(map);
        });
        L.circleMarker(latest, { radius: 11, color: "#ffffff", weight: 4, fillColor: "#2563eb", fillOpacity: 1 }).addTo(map)
            .bindTooltip(String(unit.nopol || "Unit"), { permanent: true, direction: "top", offset: [0, -12] });

        return () => map.remove();
    }, [latest, path, unit.nopol]);

    if (!latest) {
        return (
            <div className="grid min-h-72 place-items-center rounded-[2rem] bg-white p-8 text-center ring-1 ring-slate-100">
                <div>
                    <MapPin size={34} className="mx-auto text-slate-300" aria-hidden="true" />
                    <p className="mt-4 text-sm font-black text-slate-800">Koordinat belum valid</p>
                    <p className="mt-1 text-xs font-semibold text-slate-500">Lokasi tersimpan: {unit.location || "belum diisi"}</p>
                </div>
            </div>
        );
    }

    return <div ref={mapElement} className="z-0 h-[300px] min-h-[260px] w-full rounded-[2rem] bg-slate-100 ring-1 ring-slate-100 sm:h-[380px]" />;
}

function TripSummary({ summary = {} }) {
    const metrics = [
        { label: "Total Titik", value: `${Number(summary.stops) || 0} Titik`, icon: MapPin },
        { label: "Estimasi Jarak", value: `${Number(summary.distanceKm) || 0} Km`, icon: RouteIcon },
        { label: "Waktu Aktif", value: formatDuration(summary.activeMinutes), icon: Clock3 },
    ];

    return (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            {metrics.map(({ label, value, icon: Icon }) => (
                <div key={label} className="min-w-0 rounded-2xl bg-white p-4 shadow-[0_18px_45px_rgba(15,23,42,0.07)] ring-1 ring-slate-100">
                    <div className="flex items-center gap-2"><Icon size={15} className="text-blue-600" aria-hidden="true" /><p className="text-[11px] font-black uppercase tracking-[0.14em] text-slate-400">{label}</p></div>
                    <p className="mt-2 text-2xl font-black tracking-tight text-slate-950 tabular-nums">{value}</p>
                </div>
            ))}
        </div>
    );
}

function RangeFilter({ range, customStart, customEnd, onChange, onCustomRange }) {
    return (
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div className="inline-flex flex-wrap rounded-2xl bg-slate-100 p-1">
                {RANGE_OPTIONS.map(({ key, label }) => (
                    <button key={key} type="button" onClick={() => onChange(key)} className={`inline-flex h-10 items-center gap-2 rounded-xl px-3 text-sm font-black transition ${range === key ? "bg-slate-950 text-white" : "text-slate-500 hover:bg-white"}`} aria-pressed={range === key}>
                        {key === "custom" && <CalendarDays size={15} aria-hidden="true" />}{label}
                    </button>
                ))}
            </div>
            {range === "custom" && (
                <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                    <label className="flex items-center gap-2 rounded-2xl bg-white px-3 py-2 ring-1 ring-slate-200"><span className="text-xs font-black text-slate-400">Dari</span><input type="date" value={customStart} onChange={(event) => onCustomRange({ start: event.target.value })} className="border-0 bg-transparent text-sm font-black text-slate-900 outline-none focus:ring-0" /></label>
                    <label className="flex items-center gap-2 rounded-2xl bg-white px-3 py-2 ring-1 ring-slate-200"><span className="text-xs font-black text-slate-400">Sampai</span><input type="date" value={customEnd} onChange={(event) => onCustomRange({ end: event.target.value })} className="border-0 bg-transparent text-sm font-black text-slate-900 outline-none focus:ring-0" /></label>
                </div>
            )}
        </div>
    );
}

function TimelineSkeleton() {
    return (
        <div className="space-y-5">
            {Array.from({ length: 6 }, (_, index) => (
                <div key={index} className="flex gap-4 animate-pulse">
                    <span className="h-4 w-4 shrink-0 rounded-full bg-slate-200" />
                    <div className="min-w-0 flex-1 space-y-2">
                        <div className="h-4 w-24 rounded-full bg-slate-200" />
                        <div className="h-4 w-3/4 rounded-full bg-slate-100" />
                        <div className="h-3 w-1/2 rounded-full bg-slate-100" />
                    </div>
                </div>
            ))}
        </div>
    );
}

function HistoryTimeline({ groups = [], hasMore, loadingMore, loading, onLoadMore }) {
    if (!groups.length) {
        return loading ? <TimelineSkeleton /> : (
            <div className="grid min-h-64 place-items-center rounded-[2rem] bg-white p-8 text-center ring-1 ring-slate-100">
                <div><Navigation size={34} className="mx-auto text-slate-300" aria-hidden="true" /><p className="mt-4 text-sm font-black text-slate-800">Belum ada riwayat posisi</p><p className="mt-1 text-xs font-semibold text-slate-500">Tidak ada data pada rentang waktu yang dipilih.</p></div>
            </div>
        );
    }

    return (
        <div className="mt-6">
            {groups.map((group) => (
                <div key={group.key} className="relative mb-6 last:mb-0">
                    <div className="relative flex items-center justify-center">
                        <span className="rounded-full bg-blue-600 px-4 py-1.5 text-xs font-black text-white shadow-sm">{group.label}</span>
                    </div>
                    <div className="mt-5 space-y-0">
                        {group.items.map((item, itemIndex) => {
                            const time = formatTime(item.tanggal_jam);
                            const isLatest = groups[0] === group && itemIndex === 0;
                            return (
                                <div key={item.id || itemIndex} className="relative flex gap-4 pb-7 last:pb-0">
                                    <div className="flex flex-col items-center">
                                        <span className="grid h-4 w-4 shrink-0 place-items-center">
                                            <span className={`h-4 w-4 rounded-full ring-4 ${isLatest ? "animate-pulse bg-blue-600 ring-blue-100" : "bg-slate-300 ring-slate-100"}`} />
                                        </span>
                                        {!(groups.length === 1 && itemIndex === group.items.length - 1) && <span className="mt-1 w-px flex-1 bg-slate-200" />}
                                    </div>
                                    <div className="min-w-0 flex-1 pb-1">
                                        <p className="text-xl font-black tabular-nums">{time}</p>
                                        <p className={`mt-2 text-sm font-bold leading-6 ${isLatest ? "font-black text-slate-950" : "text-slate-800"}`}>{item.keterangan || "Update posisi tanpa keterangan."}</p>
                                        <p className="mt-1 flex items-center gap-1.5 text-xs font-semibold text-slate-500"><MapPin size={13} className="shrink-0" aria-hidden="true" /> {item.location || "Koordinat belum diisi"}</p>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </div>
            ))}

            {loadingMore && <TimelineSkeleton />}

            {hasMore && !loadingMore && (
                <button type="button" onClick={onLoadMore} className="mt-4 w-full rounded-2xl border border-slate-200 py-3 text-sm font-black text-slate-600 transition hover:bg-slate-50 hover:text-slate-950 disabled:cursor-not-allowed disabled:opacity-50" disabled={loading || loadingMore}>Muat Lebih Banyak</button>
            )}
        </div>
    );
}

function formatTime(value) {
    const date = toDate(value);
    if (!date) return "--:--";
    return `${PAD(date.getHours())}.${PAD(date.getMinutes())}`;
}

export default function PositionDetail({ unit = {}, history: initialHistory = [], path: initialPath = [], summary: initialSummary = {}, hasMore: initialHasMore = false, total = 0, range: initialRange = "all", customStart: initialCustomStart = "", customEnd: initialCustomEnd = "", backUrl = "/on-the-road" }) {
    const id = unit.id;
    const [range, setRange] = useState(initialRange);
    const [customStart, setCustomStart] = useState(initialCustomStart);
    const [customEnd, setCustomEnd] = useState(initialCustomEnd);
    const [history, setHistory] = useState(initialHistory);
    const [path, setPath] = useState(initialPath);
    const [summary, setSummary] = useState(initialSummary);
    const [unitLive, setUnitLive] = useState(unit);
    const [totalRows, setTotalRows] = useState(total);
    const [hasMore, setHasMore] = useState(initialHasMore);
    const [loading, setLoading] = useState(false);
    const [loadingMore, setLoadingMore] = useState(false);
    const historyRef = useRef(history);
    historyRef.current = history;
    const sentinelRef = useRef(null);

    const loadFeed = async (nextRange, nextStart, nextEnd, offset, append) => {
        const url = new URL(route("on-the-road.position.feed", { id }), window.location.origin);
        url.searchParams.set("range", nextRange);
        url.searchParams.set("offset", String(offset));
        if (nextRange === "custom") {
            url.searchParams.set("customStart", nextStart);
            url.searchParams.set("customEnd", nextEnd);
        }
        if (nextRange === "all") {
            url.searchParams.delete("customStart");
            url.searchParams.delete("customEnd");
        }

        if (append) {
            setLoadingMore(true);
        } else {
            setLoading(true);
        }

        try {
            const response = await fetch(url.toString());
            if (!response.ok) return;
            const data = await response.json();
            if (append) {
                const merged = [...historyRef.current, ...(data.items || [])];
                setHistory(merged);
            } else {
                setHistory(data.items || []);
                setPath(data.path || []);
            }
            if (data.unit) {
                setUnitLive({ ...data.unit, ...(data.items?.[0] || {}) });
            }
            setSummary(data.summary || {});
            setTotalRows(data.total || 0);
            setHasMore(Boolean(data.hasMore));
        } finally {
            setLoading(false);
            setLoadingMore(false);
        }
    };

    const changeRange = (nextRange) => {
        if (nextRange === "custom") {
            setRange(nextRange);
            return;
        }
        setRange(nextRange);
        setCustomStart("");
        setCustomEnd("");
        loadFeed(nextRange, "", "", 0, false);
    };

    const changeCustomRange = ({ start, end }) => {
        const nextStart = start ?? customStart;
        const nextEnd = end ?? customEnd;
        setCustomStart(nextStart);
        setCustomEnd(nextEnd);
        if (nextStart && nextEnd) {
            loadFeed("custom", nextStart, nextEnd, 0, false);
        }
    };

    const loadMore = () => {
        if (!hasMore || loading || loadingMore) return;
        loadFeed(range, customStart, customEnd, historyRef.current.length, true);
    };

    useEffect(() => {
        const element = sentinelRef.current;
        if (!element) return undefined;
        const observer = new IntersectionObserver((entries) => {
            if (entries[0]?.isIntersecting) {
                loadMore();
            }
        }, { rootMargin: "240px" });
        observer.observe(element);
        return () => observer.disconnect();
    }, [hasMore, loading, loadingMore, range]);

    const groups = useMemo(() => groupTimeline(history), [history]);

    return (
        <AdminLayout>
            <Head title={`Tracking ${unitLive.nopol || "Unit"}`} />
            <style>{`.fleet-muted-map{filter:grayscale(1) saturate(.25) contrast(.95) brightness(1.05)}`}</style>

            <div className="mx-auto w-full max-w-7xl space-y-6 bg-slate-50/60 p-4 font-sans text-slate-950 sm:p-6 lg:p-8">
                <UnitProfileCard unit={unitLive} backUrl={backUrl} />

                <div className="grid min-w-0 gap-6 lg:grid-cols-[40%_60%]">
                    <div className="min-w-0 space-y-6">
                        <section className="rounded-[2rem] bg-white p-6 shadow-[0_18px_45px_rgba(15,23,42,0.07)] ring-1 ring-slate-100">
                            <div className="flex items-center gap-3">
                                <div className="grid h-10 w-10 place-items-center rounded-2xl bg-blue-50 text-blue-700"><Truck size={19} aria-hidden="true" /></div>
                                <div><h2 className="text-sm font-black uppercase tracking-wide text-slate-950">Live Map View</h2><p className="mt-1 text-xs font-semibold text-slate-500">Koordinat terakhir + garis rute.</p></div>
                            </div>
                        </section>
                        <LiveMapView unit={unitLive} path={path} />
                        <UnitInfoCard unit={unitLive} />
                    </div>

                    <div className="min-w-0 space-y-6">
                        <TripSummary summary={summary} />

                        <section className="rounded-[2rem] bg-white p-6 shadow-[0_18px_45px_rgba(15,23,42,0.07)] ring-1 ring-slate-100 sm:p-7">
                            <div>
                                <p className="text-xs font-black uppercase tracking-[0.18em] text-blue-600">History Timeline</p>
                                <h2 className="mt-1 text-xl font-black tracking-tight text-slate-950">Riwayat Perjalanan Unit</h2>
                                <p className="mt-1 text-sm font-semibold text-slate-500">{totalRows ? `${totalRows} titik terindeks` : "Diurutkan dari yang terbaru."}</p>
                            </div>
                            <div className="mt-5">
                                <RangeFilter range={range} customStart={customStart} customEnd={customEnd} onChange={changeRange} onCustomRange={changeCustomRange} />
                            </div>
                            {loading ? <div className="mt-6"><TimelineSkeleton /></div> : <HistoryTimeline groups={groups} hasMore={hasMore} loadingMore={loadingMore} loading={loading} onLoadMore={loadMore} />}
                            <div ref={sentinelRef} className="h-px" />
                        </section>
                    </div>
                </div>
            </div>
        </AdminLayout>
    );
}