import React from "react";
import { Head, Link, router } from "@inertiajs/react";
import { AlertTriangle, ArrowLeft, Clock3, Route, Truck } from "lucide-react";
import AdminLayout from "../../../Layouts/AdminLayout";
import { DatePicker } from "./Index";

const formatNumber = (value) => Number(value || 0).toLocaleString("id-ID");

function StatCard({ title, value, helper, icon: Icon, tone = "blue" }) {
    const tones = {
        blue: "bg-blue-50 text-blue-700 ring-blue-100",
        rose: "bg-rose-50 text-rose-700 ring-rose-100",
        slate: "bg-slate-100 text-slate-700 ring-slate-200",
    };

    return (
        <div className="min-w-0 rounded-3xl bg-white p-5 shadow-[0_18px_45px_rgba(15,23,42,0.07)] ring-1 ring-slate-100">
            <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                    <p className="text-[11px] font-black uppercase tracking-[0.18em] text-slate-400">{title}</p>
                    <p className="mt-3 text-3xl font-black tracking-tight text-slate-950 tabular-nums">{value}</p>
                </div>
                <div className={`grid h-11 w-11 shrink-0 place-items-center rounded-2xl ring-1 ${tones[tone]}`}><Icon size={20} aria-hidden="true" /></div>
            </div>
            <p className="mt-4 text-sm font-semibold leading-5 text-slate-500">{helper}</p>
        </div>
    );
}

function EmptyRows() {
    return (
        <div className="grid min-h-60 place-items-center p-8 text-center">
            <div>
                <Truck size={38} className="mx-auto text-slate-300" aria-hidden="true" />
                <p className="mt-4 text-sm font-black text-slate-800">Tidak ada data operasional</p>
                <p className="mt-1 text-xs font-semibold text-slate-500">Pilih tanggal lain atau cek unit standby.</p>
            </div>
        </div>
    );
}

export default function Table({ category, title, date, dateOptions = [], rows = [], summary = {}, tablePath, backHref }) {
    const isStandby = category === "standby";
    const changeDate = (value) => router.get(tablePath || `/on-the-road/${category}`, { tanggal: value }, { preserveScroll: true });
    const visitRow = (row) => {
        const href = row.detail_href || `/on-the-road/${category}/${row.id_key}`;
        if (!href || href.endsWith("/undefined") || href.endsWith("/null")) return;
        router.visit(href);
    };

    return (
        <AdminLayout>
            <Head title={`On The Road - ${title}`} />

            <div className="space-y-6 bg-slate-50/60 font-sans text-slate-950">
                <section className="rounded-[2rem] bg-slate-950 p-5 text-white shadow-[0_24px_70px_rgba(15,23,42,0.22)] sm:p-6">
                    <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
                        <div className="flex min-w-0 items-center gap-3">
                            <Link href={backHref || `/on-the-road?tanggal=${encodeURIComponent(date)}`} className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-white/10 text-white transition hover:bg-white/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"><ArrowLeft size={19} aria-hidden="true" /></Link>
                            <div className="min-w-0">
                                <p className="text-[11px] font-black uppercase tracking-[0.18em] text-blue-200">On The Road</p>
                                <h1 className="truncate text-2xl font-black uppercase tracking-tight text-white sm:text-3xl">{title}</h1>
                            </div>
                        </div>
                        <DatePicker date={date} dateOptions={dateOptions} onChange={changeDate} />
                    </div>
                </section>

                <div className="grid grid-cols-[repeat(auto-fit,minmax(220px,1fr))] gap-4">
                    <StatCard title="Unit" value={formatNumber(summary.count)} helper={isStandby ? "Unit standby" : "Unit berjalan"} icon={Truck} tone="blue" />
                    <StatCard title="Kendala / Delay" value={formatNumber(summary.delayCount)} helper="Indikasi kendala dari keterangan" icon={AlertTriangle} tone="rose" />
                    <StatCard title="Status" value={isStandby ? "Standby" : "Aktif"} helper="Kondisi operasional kategori" icon={Route} tone="slate" />
                    <StatCard title="ETA" value={isStandby ? "-" : "18:00"} helper="Estimasi fallback operasional" icon={Clock3} tone="slate" />
                </div>

                <section className="overflow-hidden rounded-3xl bg-white shadow-[0_18px_45px_rgba(15,23,42,0.07)] ring-1 ring-slate-100">
                    <div className="border-b border-slate-100 p-5">
                        <h2 className="text-sm font-black uppercase tracking-wide text-slate-950">Tabel {title}</h2>
                        <p className="mt-1 text-xs font-semibold text-slate-500">Row bisa diklik untuk membuka detail.</p>
                    </div>
                    <div className="custom-scrollbar max-h-[720px] overflow-auto">
                        <table className="w-full border-collapse text-left whitespace-nowrap">
                            <thead className="sticky top-0 z-10 bg-slate-50">
                                <tr>
                                    {(isStandby
                                        ? ["Nopol", "Tipe", "Area", "Driver", "Project", "Status STNK", "Status Pajak", "Status KIR"]
                                        : ["Tanggal", "Project", "Nopol", "Tipe", "Area", "Driver", "Helper", "Rute", "Status Saat Ini", "ETA", "Kendala"]
                                    ).map((head) => <th key={head} className="border-b border-slate-200 px-4 py-3 text-[11px] font-black uppercase tracking-wide text-slate-500">{head}</th>)}
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                                {rows.length ? rows.map((row, index) => (
                                    <tr
                                        key={row.id_key || row.nopol || index}
                                        onClick={() => visitRow(row)}
                                        onKeyDown={(event) => {
                                            if (!["Enter", " "].includes(event.key)) return;
                                            event.preventDefault();
                                            visitRow(row);
                                        }}
                                        role="button"
                                        tabIndex={0}
                                        className="cursor-pointer hover:bg-blue-50/40 focus:bg-blue-50/60 focus:outline-none"
                                    >
                                        {isStandby ? (
                                            <>
                                                <td className="px-4 py-3 text-xs font-black text-slate-950">{row.nopol || "-"}</td>
                                                <td className="px-4 py-3 text-xs font-semibold text-slate-600">{row.tipe || "-"}</td>
                                                <td className="px-4 py-3 text-xs font-semibold text-slate-600">{row.area || "-"}</td>
                                                <td className="px-4 py-3 text-xs font-semibold text-slate-600">{row.driver || "-"}</td>
                                                <td className="px-4 py-3 text-xs font-semibold text-slate-600">{row.project || "-"}</td>
                                                <td className="px-4 py-3 text-xs font-semibold text-slate-600">{row.status_stnk || "-"}</td>
                                                <td className="px-4 py-3 text-xs font-semibold text-slate-600">{row.status_pajak || "-"}</td>
                                                <td className="px-4 py-3 text-xs font-semibold text-slate-600">{row.status_kir || "-"}</td>
                                            </>
                                        ) : (
                                            <>
                                                <td className="px-4 py-3 text-xs font-bold text-slate-700">{row.tanggal_normalized || row.tanggal || "-"}</td>
                                                <td className="px-4 py-3 text-xs font-semibold text-slate-600">{row.project || "-"}</td>
                                                <td className="px-4 py-3 text-xs font-black text-slate-950">{row.nopol || "-"}</td>
                                                <td className="px-4 py-3 text-xs font-semibold text-slate-600">{row.tipe_unit || "-"}</td>
                                                <td className="px-4 py-3 text-xs font-semibold text-slate-600">{row.area || "-"}</td>
                                                <td className="px-4 py-3 text-xs font-semibold text-slate-600">{row.driver || "-"}</td>
                                                <td className="px-4 py-3 text-xs font-semibold text-slate-600">{row.helper || "-"}</td>
                                                <td className="px-4 py-3 text-xs font-semibold text-slate-600">{row.rute || "-"}</td>
                                                <td className="px-4 py-3 text-xs font-black text-blue-700">{row.status_label || "In Transit"}</td>
                                                <td className="px-4 py-3 text-xs font-semibold text-slate-600">{row.eta || "-"}</td>
                                                <td className="px-4 py-3 text-xs font-semibold text-rose-600">{row.issue || "-"}</td>
                                            </>
                                        )}
                                    </tr>
                                )) : <tr><td colSpan={isStandby ? 8 : 11}><EmptyRows /></td></tr>}
                            </tbody>
                        </table>
                    </div>
                </section>
            </div>
        </AdminLayout>
    );
}
