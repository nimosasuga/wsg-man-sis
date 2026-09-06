import React, { memo, useEffect, useMemo, useRef, useState } from "react";
import { Head, Link, router } from "@inertiajs/react";
import { AlertTriangle, ArrowRight, CalendarDays, Clock3, MapPin, Radar, Search, Truck } from "lucide-react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import AdminLayout from "../../../Layouts/AdminLayout";

const formatNumber = (value) => Number(value || 0).toLocaleString("id-ID");
const hours = Array.from({ length: 24 }, (_, index) => String(index).padStart(2, "0"));
const statusStyles = {
    loading: "bg-amber-400",
    transit: "bg-blue-500",
    issue: "bg-rose-500",
    done: "bg-slate-300",
    standby: "bg-slate-200",
};

export function DatePicker({ date, dateOptions = [], onChange }) {
    return (
        <label className="flex w-full items-center gap-3 rounded-2xl bg-white px-4 py-3 text-sm font-black text-slate-700 shadow-sm ring-1 ring-slate-200 sm:w-auto">
            <CalendarDays size={18} className="text-blue-600" aria-hidden="true" />
            <input
                type="date"
                value={date || ""}
                list="on-the-road-dates"
                onChange={(event) => onChange(event.target.value)}
                className="w-full border-0 bg-transparent p-0 text-sm font-black text-slate-950 outline-none focus:ring-0 sm:w-40"
                aria-label="Tanggal operasional"
            />
            <datalist id="on-the-road-dates">
                {dateOptions.map((item) => <option key={item} value={item} />)}
            </datalist>
        </label>
    );
}

function StatCard({ title, value, helper, icon: Icon, tone = "slate", pulse = false }) {
    const tones = {
        slate: "text-slate-700 bg-slate-100 ring-slate-200",
        blue: "text-blue-700 bg-blue-50 ring-blue-100",
        rose: "text-rose-700 bg-rose-50 ring-rose-100",
    };

    return (
        <section className="min-w-0 rounded-3xl bg-white p-5 shadow-[0_18px_45px_rgba(15,23,42,0.07)] ring-1 ring-slate-100">
            <div className="flex items-start justify-between gap-4">
                <div className="min-w-0">
                    <p className="text-xs font-black uppercase tracking-[0.18em] text-slate-400">{title}</p>
                    <p className="mt-3 text-3xl font-black tracking-tight text-slate-950 tabular-nums sm:text-4xl">{value}</p>
                </div>
                <div className={`relative grid h-12 w-12 shrink-0 place-items-center rounded-2xl ring-1 ${tones[tone]}`}>
                    {pulse && <span className="absolute inset-0 animate-ping rounded-2xl bg-blue-400/20" />}
                    <Icon size={22} aria-hidden="true" />
                </div>
            </div>
            <p className="mt-4 text-sm font-semibold leading-5 text-slate-500">{helper}</p>
        </section>
    );
}

function UnitCard({ item }) {
    return (
        <Link href={item.href} className="group block rounded-3xl bg-white p-5 shadow-[0_18px_45px_rgba(15,23,42,0.07)] ring-1 ring-slate-100 transition hover:-translate-y-0.5 hover:shadow-[0_22px_60px_rgba(37,99,235,0.14)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500">
            <div className="flex items-start justify-between gap-4">
                <div className="min-w-0">
                    <p className="text-xs font-black uppercase tracking-[0.18em] text-slate-400">{item.label}</p>
                    <h2 className="mt-3 text-3xl font-black tracking-tight text-slate-950">{formatNumber(item.count)}</h2>
                    <p className="mt-2 text-sm font-semibold text-slate-500">Unit aktif tanggal ini</p>
                    <p className="mt-3 inline-flex rounded-full bg-rose-50 px-3 py-1 text-xs font-black text-rose-700">{formatNumber(item.issueCount)} kendala</p>
                </div>
                <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-blue-50 text-blue-700 transition group-hover:bg-blue-600 group-hover:text-white"><ArrowRight size={18} aria-hidden="true" /></span>
            </div>
        </Link>
    );
}

function EmptyFleet() {
    return (
        <div className="grid min-h-72 place-items-center rounded-3xl bg-white p-8 text-center shadow-sm ring-1 ring-slate-100">
            <div>
                <Truck size={42} className="mx-auto text-slate-300" aria-hidden="true" />
                <h3 className="mt-4 text-lg font-black text-slate-950">Tidak ada unit berjalan</h3>
                <p className="mt-2 max-w-md text-sm font-semibold leading-6 text-slate-500">Tanggal ini belum memiliki armada aktif. Pilih tanggal lain atau cek unit standby.</p>
            </div>
        </div>
    );
}

function FleetTimeline({ rows = [] }) {
    if (!rows.length) return <EmptyFleet />;

    return (
        <section className="overflow-hidden rounded-3xl bg-white shadow-[0_18px_45px_rgba(15,23,42,0.07)] ring-1 ring-slate-100">
            <div className="flex flex-col gap-2 border-b border-slate-100 p-5 sm:flex-row sm:items-end sm:justify-between">
                <div>
                    <p className="text-xs font-black uppercase tracking-[0.18em] text-blue-600">Global Fleet Timeline</p>
                    <h2 className="mt-1 text-xl font-black tracking-tight text-slate-950">Horizontal 24-Hour Movement</h2>
                </div>
                <div className="flex flex-wrap gap-2 text-[11px] font-black text-slate-500">
                    <span className="rounded-full bg-amber-50 px-3 py-1 text-amber-700">Loading</span>
                    <span className="rounded-full bg-blue-50 px-3 py-1 text-blue-700">In Transit</span>
                    <span className="rounded-full bg-rose-50 px-3 py-1 text-rose-700">Issue</span>
                    <span className="rounded-full bg-slate-100 px-3 py-1 text-slate-600">Selesai</span>
                </div>
            </div>
            <div className="custom-scrollbar overflow-x-auto p-5">
                <div className="min-w-[980px]">
                    <div className="grid grid-cols-[220px_1fr] border-b border-slate-100 pb-3">
                        <div className="text-[11px] font-black uppercase tracking-widest text-slate-400">Armada</div>
                        <div className="grid grid-cols-24 text-center text-[10px] font-black text-slate-400">
                            {hours.map((hour) => <span key={hour}>{hour}</span>)}
                        </div>
                    </div>
                    <div className="divide-y divide-slate-100">
                        {rows.slice(0, 18).map((row, index) => {
                            const timeline = row.timeline || {};
                            const start = Number(timeline.start ?? 8);
                            const end = Math.max(start + 1, Number(timeline.end ?? 17));
                            const status = timeline.status || (row.issue && row.issue !== "-" ? "issue" : "transit");
                            return (
                                <div key={row.id_key || index} className="grid grid-cols-[220px_1fr] items-center py-4">
                                    <div className="flex min-w-0 items-center gap-3 pr-4">
                                        <div className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-slate-950 text-xs font-black text-white">{String(row.driver || row.nopol || "U").slice(0, 2).toUpperCase()}</div>
                                        <div className="min-w-0">
                                            <p className="truncate text-sm font-black text-slate-950">{row.nopol || "-"}</p>
                                            <p className="truncate text-xs font-semibold text-slate-500">{row.driver || "Driver belum diisi"}</p>
                                        </div>
                                    </div>
                                    <div className="relative h-10 rounded-2xl bg-slate-50 ring-1 ring-slate-100">
                                        <div className="absolute inset-y-0 left-0 right-0 grid grid-cols-24">
                                            {hours.map((hour) => <span key={hour} className="border-l border-white first:border-l-0" />)}
                                        </div>
                                        <div
                                            className={`group absolute top-2 h-6 rounded-full ${statusStyles[status] || statusStyles.transit} shadow-sm`}
                                            style={{ left: `${(start / 24) * 100}%`, width: `${((end - start) / 24) * 100}%` }}
                                            tabIndex={0}
                                            role="button"
                                            aria-label={`Timeline ${row.nopol || "unit"}`}
                                        >
                                            <div className="pointer-events-none absolute bottom-8 left-1/2 z-20 hidden w-72 -translate-x-1/2 rounded-2xl bg-slate-950 p-4 text-left text-xs text-white shadow-xl group-hover:block group-focus:block">
                                                <p className="font-black">{row.nopol || "-"} · {row.status_label || "In Transit"}</p>
                                                <p className="mt-2 text-slate-300">Rute: {row.rute || "-"}</p>
                                                <p className="text-slate-300">Lokasi terakhir: {row.area || "-"}</p>
                                                <p className="text-slate-300">ETA: {row.eta || "-"}</p>
                                                <p className="text-slate-300">Kargo: {row.tipe_unit || row.project || "-"}</p>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </div>
            </div>
        </section>
    );
}

const LatestPositionMap = memo(function LatestPositionMap({ positions = [] }) {
    const mapElement = useRef(null);
    const [searchQuery, setSearchQuery] = useState("");
    const filteredPositions = useMemo(() => {
        const query = searchQuery.trim().toLowerCase();
        if (!query) return positions;
        return positions.filter((item) => [item.nopol, item.nama_driver, item.tanggal_jam, item.location, item.keterangan].filter(Boolean).some((value) => String(value).toLowerCase().includes(query)));
    }, [positions, searchQuery]);
    const validPositions = filteredPositions.filter((item) => item.latitude !== null && item.longitude !== null);

    useEffect(() => {
        if (!mapElement.current || !validPositions.length) return undefined;
        const map = L.map(mapElement.current, { zoomControl: true });
        L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", { attribution: "&copy; OpenStreetMap contributors", maxZoom: 19, className: "fleet-muted-map" }).addTo(map);
        const bounds = [];
        validPositions.forEach((item) => {
            const point = [item.latitude, item.longitude];
            const detailUrl = `/on-the-road/position/${encodeURIComponent(item.id)}`;
            bounds.push(point);
            const marker = L.circleMarker(point, { radius: 9, color: "#ffffff", weight: 3, fillColor: "#2563eb", fillOpacity: 1 }).addTo(map);
            marker.bindTooltip(`<strong>${item.nopol || "Unit"}</strong><br>${item.nama_driver || "Driver belum diisi"}`, { direction: "top", offset: [0, -6] });
            marker.on("click", () => router.visit(detailUrl));
        });
        map.fitBounds(bounds, { padding: [32, 32], maxZoom: 14 });
        return () => map.remove();
    }, [validPositions]);

    return (
        <section className="overflow-hidden rounded-3xl bg-white shadow-[0_18px_45px_rgba(15,23,42,0.07)] ring-1 ring-slate-100">
            <div className="flex flex-col gap-3 border-b border-slate-100 p-5 lg:flex-row lg:items-end lg:justify-between">
                <div>
                    <p className="text-xs font-black uppercase tracking-[0.18em] text-blue-600">Map View</p>
                    <h2 className="mt-1 text-xl font-black tracking-tight text-slate-950">Live Position Feed</h2>
                    <p className="mt-1 text-sm font-semibold text-slate-500">Peta muted agar pin unit lebih kontras.</p>
                </div>
                <div className="relative w-full sm:w-80">
                    <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" aria-hidden="true" />
                    <input type="search" value={searchQuery} onChange={(event) => setSearchQuery(event.target.value)} placeholder="Cari nopol, driver, lokasi..." className="h-11 w-full rounded-2xl border-0 bg-slate-50 pl-9 pr-3 text-sm font-bold text-slate-700 outline-none ring-1 ring-slate-200 transition placeholder:text-slate-400 focus:ring-2 focus:ring-blue-500" />
                </div>
            </div>
            {filteredPositions.length ? (
                <div className="grid min-w-0 lg:grid-cols-[1.35fr_0.8fr]">
                    {validPositions.length ? <div ref={mapElement} className="z-0 h-[380px] min-h-[320px] w-full bg-slate-100 sm:h-[460px]" /> : <EmptyFleet />}
                    <div className="custom-scrollbar max-h-[460px] overflow-auto border-t border-slate-100 lg:border-l lg:border-t-0">
                        {filteredPositions.map((item) => <Link key={item.id} href={`/on-the-road/position/${encodeURIComponent(item.id)}`} className="group block border-b border-slate-100 p-4 transition last:border-b-0 hover:bg-blue-50/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-blue-500"><div className="flex items-start justify-between gap-3"><div className="min-w-0"><p className="truncate text-sm font-black text-slate-950">{item.nopol}</p><p className="mt-1 truncate text-xs font-semibold text-slate-500">{item.nama_driver || "Driver belum diisi"}</p></div><MapPin size={17} className={item.latitude !== null ? "shrink-0 text-blue-600" : "shrink-0 text-rose-500"} aria-hidden="true" /></div><p className="mt-2 text-xs font-bold text-slate-600">{item.tanggal_jam || "Waktu belum diisi"}</p><p className="mt-1 break-words text-xs font-semibold leading-5 text-slate-500">{item.keterangan || "Tidak ada keterangan."}</p></Link>)}
                    </div>
                </div>
            ) : <EmptyFleet />}
        </section>
    );
});

function Breakdown({ title, items = [] }) {
    return (
        <section className="rounded-3xl bg-white p-5 shadow-[0_18px_45px_rgba(15,23,42,0.07)] ring-1 ring-slate-100">
            <h2 className="text-base font-black text-slate-950">{title}</h2>
            <div className="mt-4 divide-y divide-slate-100">
                {items.length ? items.map((item) => <Link key={item.name} href={item.href} className="flex items-center justify-between gap-3 py-3 transition hover:bg-blue-50/60"><p className="truncate text-sm font-black text-slate-900">{item.name}</p><div className="flex items-center gap-2"><p className="text-sm font-black text-blue-600">{formatNumber(item.value)}</p><ArrowRight size={15} className="text-slate-300" aria-hidden="true" /></div></Link>) : <p className="py-4 text-sm font-semibold text-slate-500">Belum ada data.</p>}
            </div>
        </section>
    );
}

export default function Index({ date, dateOptions = [], summary = {}, cards = [], standbyHref, typeBreakdown = [], areaBreakdown = [], sampleRows = [], latestPositions = [] }) {
    const [view, setView] = useState("timeline");
    const changeDate = (value) => router.get("/on-the-road", { tanggal: value }, { preserveScroll: true });

    return (
        <AdminLayout>
            <Head title="On The Road" />
            <style>{`.grid-cols-24{grid-template-columns:repeat(24,minmax(0,1fr))}.fleet-muted-map{filter:grayscale(1) saturate(.25) contrast(.95) brightness(1.05)}`}</style>
            <div className="space-y-6 bg-slate-50/60 font-sans text-slate-950">
                <section className="rounded-[2rem] bg-slate-950 p-5 text-white shadow-[0_24px_70px_rgba(15,23,42,0.22)] sm:p-6">
                    <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
                        <div>
                            <div className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1.5 text-xs font-black uppercase tracking-[0.18em] text-blue-200"><Radar size={14} aria-hidden="true" /> Pure Fleet Command</div>
                            <h1 className="mt-4 text-3xl font-black tracking-tight sm:text-4xl">Operational Command Center</h1>
                            <p className="mt-2 max-w-3xl text-sm font-semibold leading-6 text-slate-300">Pantau armada berjalan, standby, delay, lokasi terakhir, timeline pergerakan 24 jam. Tanpa metrik finansial.</p>
                        </div>
                        <DatePicker date={date} dateOptions={dateOptions} onChange={changeDate} />
                    </div>
                </section>

                <div className="grid grid-cols-[repeat(auto-fit,minmax(220px,1fr))] gap-4">
                    <StatCard title="Total Armada" value={formatNumber(summary.totalUnit)} helper="Armada terdaftar" icon={Truck} tone="slate" />
                    <StatCard title="Unit Jalan" value={formatNumber(summary.runningCount)} helper="Aktif pada tanggal terpilih" icon={Radar} tone="blue" pulse />
                    <StatCard title="Unit Standby" value={formatNumber(summary.standbyCount)} helper="Belum muncul di data jalan" icon={Truck} tone="slate" />
                    <StatCard title="Kendala / Delay" value={formatNumber(summary.delayCount)} helper="Baris dengan indikasi kendala" icon={AlertTriangle} tone="rose" />
                </div>

                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div className="inline-flex rounded-2xl bg-white p-1 shadow-sm ring-1 ring-slate-200">
                        {[{ key: "map", label: "Map View", icon: MapPin }, { key: "timeline", label: "Timeline View", icon: Clock3 }].map(({ key, label, icon: Icon }) => <button key={key} type="button" onClick={() => setView(key)} className={`inline-flex h-10 items-center gap-2 rounded-xl px-4 text-sm font-black transition ${view === key ? "bg-slate-950 text-white" : "text-slate-500 hover:bg-slate-50"}`} aria-pressed={view === key}><Icon size={16} aria-hidden="true" />{label}</button>)}
                    </div>
                    <p className="text-sm font-bold text-slate-500">{formatNumber(sampleRows.length)} unit dalam cuplikan operasional</p>
                </div>

                {view === "map" ? <LatestPositionMap positions={latestPositions} /> : <FleetTimeline rows={sampleRows} />}

                <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-5">
                    {cards.map((item) => <UnitCard key={item.slug} item={item} />)}
                    <Link href={standbyHref} className="group block rounded-3xl bg-white p-5 shadow-[0_18px_45px_rgba(15,23,42,0.07)] ring-1 ring-slate-100 transition hover:-translate-y-0.5 hover:shadow-[0_22px_60px_rgba(15,23,42,0.12)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"><div className="flex items-start justify-between gap-4"><div><p className="text-xs font-black uppercase tracking-[0.18em] text-slate-400">Unit Standby</p><h2 className="mt-3 text-3xl font-black tracking-tight text-slate-950">{formatNumber(summary.standbyCount)}</h2><p className="mt-2 text-sm font-semibold text-slate-500">Unit siap jalan</p></div><span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-slate-100 text-slate-700 transition group-hover:bg-slate-950 group-hover:text-white"><ArrowRight size={18} aria-hidden="true" /></span></div></Link>
                </div>

                <div className="grid gap-5 xl:grid-cols-2">
                    <Breakdown title="Jenis Unit Yang Jalan Hari Ini" items={typeBreakdown} />
                    <Breakdown title="Area Unit Jalan" items={areaBreakdown} />
                </div>

                <section className="overflow-hidden rounded-3xl bg-white shadow-[0_18px_45px_rgba(15,23,42,0.07)] ring-1 ring-slate-100">
                    <div className="border-b border-slate-100 p-5">
                        <h2 className="text-base font-black text-slate-950">Cuplikan Unit Jalan</h2>
                        <p className="mt-1 text-sm font-semibold text-slate-500">Feed operasional pada tanggal terpilih.</p>
                    </div>
                    <div className="overflow-x-auto">
                        <table className="w-full min-w-[980px] text-left">
                            <thead className="bg-slate-50"><tr>{["Tanggal", "Project", "Nopol", "Tipe", "Area", "Driver", "Rute", "Status Saat Ini", "ETA", "Kendala"].map((head) => <th key={head} className="border-b border-slate-200 px-4 py-3 text-[11px] font-black uppercase tracking-wide text-slate-500">{head}</th>)}</tr></thead>
                            <tbody className="divide-y divide-slate-100">
                                {sampleRows.length ? sampleRows.map((row) => <tr key={row.id_key} className="hover:bg-blue-50/40"><td className="px-4 py-3 text-xs font-bold text-slate-700">{row.tanggal_normalized || row.tanggal}</td><td className="px-4 py-3 text-xs font-semibold text-slate-600">{row.project || "-"}</td><td className="px-4 py-3 text-xs font-black text-slate-950">{row.nopol || "-"}</td><td className="px-4 py-3 text-xs font-semibold text-slate-600">{row.tipe_unit || "-"}</td><td className="px-4 py-3 text-xs font-semibold text-slate-600">{row.area || "-"}</td><td className="px-4 py-3 text-xs font-semibold text-slate-600">{row.driver || "-"}</td><td className="px-4 py-3 text-xs font-semibold text-slate-600">{row.rute || "-"}</td><td className="px-4 py-3 text-xs font-black text-blue-700">{row.status_label || "In Transit"}</td><td className="px-4 py-3 text-xs font-semibold text-slate-600">{row.eta || "-"}</td><td className="px-4 py-3 text-xs font-semibold text-rose-600">{row.issue || "-"}</td></tr>) : <tr><td colSpan={10} className="px-4 py-10"><EmptyFleet /></td></tr>}
                            </tbody>
                        </table>
                    </div>
                </section>
            </div>
        </AdminLayout>
    );
}
