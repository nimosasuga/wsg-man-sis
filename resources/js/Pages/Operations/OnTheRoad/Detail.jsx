import React from "react";
import { Head, Link } from "@inertiajs/react";
import { ArrowLeft, MapPin, Truck } from "lucide-react";
import AdminLayout from "../../../Layouts/AdminLayout";

export default function Detail({ record = {}, isStandby = false, backUrl = "/on-the-road" }) {
    return (
        <AdminLayout>
            <Head title={`On The Road - ${record.nopol || ""}`} />

            <div className="space-y-5 bg-slate-50/60 font-sans text-slate-950">
                <section className="rounded-[2rem] bg-slate-950 p-5 text-white shadow-[0_24px_70px_rgba(15,23,42,0.22)] sm:p-6">
                    <div className="flex min-w-0 items-center gap-3">
                        <Link href={backUrl} className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-white/10 text-white transition hover:bg-white/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"><ArrowLeft size={19} aria-hidden="true" /></Link>
                        <div className="min-w-0">
                            <p className="text-[11px] font-black uppercase tracking-[0.18em] text-blue-200">On The Road</p>
                            <h1 className="truncate text-2xl font-black uppercase tracking-tight text-white sm:text-3xl">{isStandby ? "Detail Unit Standby" : "Detail Unit Jalan"}</h1>
                        </div>
                    </div>
                </section>

                <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
                    <div className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-100">
                        <div className="flex items-center gap-2 text-xs font-black uppercase tracking-wide text-slate-400"><Truck size={16} aria-hidden="true" /> Unit</div>
                        <p className="mt-3 text-2xl font-black text-slate-950">{record.nopol || "-"}</p>
                        <p className="mt-2 text-sm font-semibold text-slate-500">{isStandby ? record.tipe : record.tipe_unit || "-"}</p>
                    </div>
                    <div className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-100">
                        <div className="flex items-center gap-2 text-xs font-black uppercase tracking-wide text-slate-400"><MapPin size={16} aria-hidden="true" /> Lokasi</div>
                        <p className="mt-3 text-2xl font-black text-slate-950">{record.area || "-"}</p>
                        <p className="mt-2 text-sm font-semibold text-slate-500">{isStandby ? record.region || "-" : "-"}</p>
                    </div>
                    <div className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-100">
                        <div className="flex items-center gap-2 text-xs font-black uppercase tracking-wide text-slate-400"><Truck size={16} aria-hidden="true" /> Driver</div>
                        <p className="mt-3 text-2xl font-black text-slate-950">{record.driver || "-"}</p>
                        <p className="mt-2 text-sm font-semibold text-slate-500">{record.nama_driver || "-"}</p>
                    </div>
                    <div className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-100">
                        <div className="flex items-center gap-2 text-xs font-black uppercase tracking-wide text-slate-400"><Truck size={16} aria-hidden="true" /> Status</div>
                        <p className="mt-3 text-2xl font-black text-slate-950">{record.status_label || record.status || "-"}</p>
                        <p className="mt-2 text-sm font-semibold text-slate-500">{isStandby ? "Unit standby" : "Operasional aktif"}</p>
                    </div>
                </section>

                {isStandby ? (
                    <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
                        <InfoItem label="Region" value={record.region} />
                        <InfoItem label="Area" value={record.area} />
                        <InfoItem label="Driver" value={record.driver} />
                        <InfoItem label="Project" value={record.project} />
                        <InfoItem label="Pabrikan" value={record.pabrikan} />
                        <InfoItem label="Model" value={record.model} />
                        <InfoItem label="Status STNK" value={record.status_stnk} />
                        <InfoItem label="Status Pajak" value={record.status_pajak} />
                        <InfoItem label="Status KIR" value={record.status_kir} />
                        <InfoItem label="GPS" value={record.gps} />
                        <InfoItem label="Tahun" value={record.tahun} />
                        <InfoItem label="Status" value={record.status} />
                    </section>
                ) : (
                    <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
                        <InfoItem label="Tanggal" value={record.tanggal_normalized || record.tanggal} />
                        <InfoItem label="Project" value={record.project} />
                        <InfoItem label="Area" value={record.area} />
                        <InfoItem label="Driver" value={record.driver} />
                        <InfoItem label="Helper" value={record.helper} />
                        <InfoItem label="Rute" value={record.rute} />
                        <InfoItem label="Status" value={record.status} />
                        <InfoItem label="Total KM" value={record.total_km} />
                    </section>
                )}
            </div>
        </AdminLayout>
    );
}

function InfoItem({ label, value }) {
    return (
        <div className="rounded-xl border border-slate-100 bg-white p-4 shadow-sm">
            <p className="text-[11px] font-black uppercase tracking-wide text-slate-400">{label}</p>
            <p className="mt-2 text-base font-black text-slate-950">{value || "-"}</p>
        </div>
    );
}
