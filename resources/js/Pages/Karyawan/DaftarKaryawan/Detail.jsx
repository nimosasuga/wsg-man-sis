import React from "react";
import { Head, Link, router, usePage } from "@inertiajs/react";
import {
    ArrowLeft,
    BriefcaseBusiness,
    CalendarClock,
    CreditCard,
    Edit3,
    GraduationCap,
    IdCard,
    Mail,
    MapPin,
    Phone,
    ShieldCheck,
    Trash2,
} from "lucide-react";
import AdminLayout from "../../../Layouts/AdminLayout";
import { PkwtBadge, StatusPill, displayText, getInitials } from "./employeeUi";

function InfoCard({ title, icon: Icon, children }) {
    return (
        <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="mb-4 flex items-center gap-2.5 border-b border-slate-100 pb-3">
                <div className="grid h-8 w-8 place-items-center rounded-lg bg-[#f1efff] text-[#635bff]">
                    <Icon size={17} />
                </div>
                <h2 className="text-sm font-bold text-slate-950">{title}</h2>
            </div>
            <div className="grid gap-x-4 gap-y-3 sm:grid-cols-2">{children}</div>
        </section>
    );
}

function Field({ label, children, wide = false }) {
    return (
        <div className={wide ? "sm:col-span-2" : ""}>
            <p className="text-xs font-medium text-slate-400">{label}</p>
            <div className="mt-0.5 break-words text-sm font-semibold leading-6 text-slate-800">
                {children || "-"}
            </div>
        </div>
    );
}

export default function Detail({ employee }) {
    const canManage = (usePage().props.auth?.permissions || []).includes("employees.manage");
    const destroy = () => {
        if (window.confirm("Hapus data karyawan ini? Aksi ini tidak bisa dibatalkan.")) {
            router.delete(`/daftar-karyawan/${employee.id_key}`);
        }
    };

    return (
        <AdminLayout>
            <Head title={`Detail Karyawan - ${employee.nama_karyawan || "Profil"}`} />

            <div className="space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <Link
                        href="/daftar-karyawan"
                        className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 shadow-sm transition hover:border-[#bdb8ff] hover:text-[#635bff]"
                    >
                        <ArrowLeft size={15} />
                        Kembali ke Daftar Karyawan
                    </Link>
                    {canManage && (
                        <div className="flex flex-wrap gap-2">
                            <Link
                                href={`/daftar-karyawan/${employee.id_key}/edit`}
                                className="inline-flex items-center gap-2 rounded-lg bg-[#635bff] px-3.5 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-[#554de8]"
                            >
                                <Edit3 size={15} />
                                Edit Data
                            </Link>
                            <button
                                type="button"
                                onClick={destroy}
                                className="inline-flex items-center gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-semibold text-rose-700 transition hover:bg-rose-600 hover:text-white"
                            >
                                <Trash2 size={15} />
                                Hapus
                            </button>
                        </div>
                    )}
                </div>

                <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
                    <div className="flex flex-col gap-4 p-5 sm:p-6 lg:flex-row lg:items-center lg:justify-between">
                        <div className="flex min-w-0 items-center gap-4">
                            <div className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-[#f1efff] text-lg font-bold text-[#635bff]">
                                {getInitials(employee.nama_karyawan)}
                            </div>
                            <div className="min-w-0">
                                <h1 className="break-words text-2xl font-bold tracking-tight text-slate-950">
                                    {displayText(employee.nama_karyawan)}
                                </h1>
                                <p className="mt-1 text-sm text-slate-500">
                                    NIP {displayText(employee.nip)} · {displayText(employee.jabatan)} · {displayText(employee.divisi)} ·{" "}
                                    {displayText(employee.area)}
                                </p>
                            </div>
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                            <StatusPill value={employee.status} />
                            <PkwtBadge value={employee.status_pkwt} />
                        </div>
                    </div>
                    <div className="h-1 bg-gradient-to-r from-[#635bff] via-cyan-400 to-emerald-400" />
                </section>

                <div className="grid gap-4 xl:grid-cols-2">
                    <InfoCard title="Identitas Pribadi" icon={IdCard}>
                        <Field label="NIP">{displayText(employee.nip)}</Field>
                        <Field label="Nama Panggilan">{displayText(employee.nama_panggilan)}</Field>
                        <Field label="Jenis Kelamin">{displayText(employee.jenis_kelamin)}</Field>
                        <Field label="Agama">{displayText(employee.agama)}</Field>
                        <Field label="Status Pernikahan">{displayText(employee.status_pernikahan)}</Field>
                        <Field label="Tempat Lahir">{displayText(employee.tempat_lahir)}</Field>
                        <Field label="Tanggal Lahir / Umur">
                            {`${displayText(employee.tanggal_lahir)} / ${displayText(employee.umur)}`}
                        </Field>
                        <Field label="No KTP">{displayText(employee.no_ktp)}</Field>
                        <Field label="No Kartu Keluarga">{displayText(employee.no_kartu_keluarga)}</Field>
                    </InfoCard>

                    <InfoCard title="Pekerjaan & Kontrak" icon={BriefcaseBusiness}>
                        <Field label="Divisi">{displayText(employee.divisi)}</Field>
                        <Field label="Jabatan">{displayText(employee.jabatan)}</Field>
                        <Field label="Level">{displayText(employee.level)}</Field>
                        <Field label="Area Kerja">{displayText(employee.area)}</Field>
                        <Field label="Tanggal Bergabung">{displayText(employee.tanggal_bergabung)}</Field>
                        <Field label="Jenis Kontrak (PKWT)">{displayText(employee.status_pkwt)}</Field>
                        <Field label="Awal PKWT">{displayText(employee.awal_pkwt)}</Field>
                        <Field label="Akhir PKWT">{displayText(employee.akhir_pkwt)}</Field>
                        <Field label="Masa Aktif">{displayText(employee.masa_aktif)}</Field>
                        <Field label="Hari Aktif">{displayText(employee.hari_aktif)}</Field>
                    </InfoCard>

                    <InfoCard title="Kontak & Alamat" icon={Phone}>
                        <Field label="No Ponsel">
                            {employee.no_ponsel ? (
                                <a
                                    href={`tel:${employee.no_ponsel}`}
                                    className="inline-flex items-center gap-1.5 text-[#635bff] hover:underline"
                                >
                                    <Phone size={14} />
                                    {employee.no_ponsel}
                                </a>
                            ) : (
                                "-"
                            )}
                        </Field>
                        <Field label="Email">
                            {employee.email ? (
                                <a
                                    href={`mailto:${employee.email}`}
                                    className="inline-flex items-center gap-1.5 text-[#635bff] hover:underline"
                                >
                                    <Mail size={14} />
                                    {employee.email}
                                </a>
                            ) : (
                                "-"
                            )}
                        </Field>
                        <Field label="Alamat KTP" wide>
                            <span className="inline-flex items-start gap-1.5">
                                <MapPin size={14} className="mt-1 shrink-0 text-slate-400" />
                                {displayText(employee.alamat_sesuai_ktp)}
                            </span>
                        </Field>
                        <Field label="Alamat Domisili" wide>
                            {displayText(employee.alamat_domisili)}
                        </Field>
                    </InfoCard>

                    <InfoCard title="SIM & Kelengkapan" icon={ShieldCheck}>
                        <Field label="Jenis SIM">{displayText(employee.jenis_sim)}</Field>
                        <Field label="No SIM">{displayText(employee.no_sim)}</Field>
                        <Field label="Masa Berlaku SIM">
                            <span className="inline-flex items-center gap-1.5">
                                <CalendarClock size={14} className="text-slate-400" />
                                {displayText(employee.masa_berlaku)}
                            </span>
                        </Field>
                        <Field label="Ukuran Baju / Sepatu">
                            {`${displayText(employee.ukuran_baju)} / ${displayText(employee.ukuran_sepatu)}`}
                        </Field>
                    </InfoCard>

                    <InfoCard title="Payroll, Pajak & BPJS" icon={CreditCard}>
                        <Field label="Nama Bank">{displayText(employee.nama_bank)}</Field>
                        <Field label="No Rekening">{displayText(employee.rekening)}</Field>
                        <Field label="Atas Nama Rekening">{displayText(employee.nama_pemilik_rekening)}</Field>
                        <Field label="NPWP">{displayText(employee.no_npwp)}</Field>
                        <Field label="BPJS Kesehatan">{displayText(employee.bpjk_kes)}</Field>
                        <Field label="BPJS Ketenagakerjaan">{displayText(employee.bpjs_tk)}</Field>
                    </InfoCard>

                    <InfoCard title="Pendidikan & Catatan" icon={GraduationCap}>
                        <Field label="Pendidikan Terakhir">{displayText(employee.pendidikan)}</Field>
                        <Field label="Sekolah / Universitas">{displayText(employee.nama_sekolah_universitas)}</Field>
                        <Field label="Fakultas">{displayText(employee.fakultas)}</Field>
                        <Field label="Jurusan">{displayText(employee.jurusan)}</Field>
                        <Field label="Catatan" wide>
                            {displayText(employee.keterangan)}
                        </Field>
                    </InfoCard>
                </div>

                <p className="text-right text-xs text-slate-400">ID Sistem: {employee.id_key}</p>
            </div>
        </AdminLayout>
    );
}
