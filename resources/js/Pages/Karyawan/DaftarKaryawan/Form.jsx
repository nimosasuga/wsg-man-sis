import React from "react";
import { Head, Link, useForm } from "@inertiajs/react";
import { ArrowLeft, Save, Users } from "lucide-react";
import AdminLayout from "../../../Layouts/AdminLayout";

function Input({ label, error, hint, ...props }) {
    return (
        <label className="block">
            <span className="mb-1 block text-xs font-semibold text-slate-600">{label}</span>
            <input
                {...props}
                className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm font-medium text-slate-800 placeholder:text-slate-400 outline-none transition focus:border-[#a8a2ff] focus:ring-4 focus:ring-[#f1efff] disabled:bg-slate-100 disabled:text-slate-500"
            />
            {hint && !error ? <span className="mt-1 block text-[11px] text-slate-400">{hint}</span> : null}
            {error ? <span className="mt-1 block text-xs font-semibold text-rose-600">{error}</span> : null}
        </label>
    );
}

function TextArea({ label, error, ...props }) {
    return (
        <label className="block">
            <span className="mb-1 block text-xs font-semibold text-slate-600">{label}</span>
            <textarea
                {...props}
                rows={3}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-800 placeholder:text-slate-400 outline-none transition focus:border-[#a8a2ff] focus:ring-4 focus:ring-[#f1efff]"
            />
            {error ? <span className="mt-1 block text-xs font-semibold text-rose-600">{error}</span> : null}
        </label>
    );
}

function OptionSelect({ label, value, onChange, options = [], error }) {
    return (
        <label className="block">
            <span className="mb-1 block text-xs font-semibold text-slate-600">{label}</span>
            <select
                value={value}
                onChange={(event) => onChange(event.target.value)}
                className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm font-medium text-slate-800 outline-none transition focus:border-[#a8a2ff] focus:ring-4 focus:ring-[#f1efff]"
            >
                <option value="">Pilih / kosongkan</option>
                {options.map((option) => (
                    <option key={option} value={option}>
                        {option}
                    </option>
                ))}
            </select>
            {error ? <span className="mt-1 block text-xs font-semibold text-rose-600">{error}</span> : null}
        </label>
    );
}

export default function Form({ mode, employee, options = {} }) {
    const isEdit = mode === "edit";
    const backHref = isEdit ? `/daftar-karyawan/${employee.id_key}` : "/daftar-karyawan";

    const { data, setData, post, put, processing, errors } = useForm({
        id_key: employee.id_key || "",
        nama_karyawan: employee.nama_karyawan || "",
        nama_panggilan: employee.nama_panggilan || "",
        nip: employee.nip || "",
        divisi: employee.divisi || "",
        jabatan: employee.jabatan || "",
        level: employee.level || "",
        area: employee.area || "",
        agama: employee.agama || "",
        jenis_kelamin: employee.jenis_kelamin || "",
        tempat_lahir: employee.tempat_lahir || "",
        tanggal_lahir: employee.tanggal_lahir || "",
        umur: employee.umur || "",
        no_ponsel: employee.no_ponsel || "",
        no_ktp: employee.no_ktp || "",
        no_kartu_keluarga: employee.no_kartu_keluarga || "",
        alamat_sesuai_ktp: employee.alamat_sesuai_ktp || "",
        alamat_domisili: employee.alamat_domisili || "",
        status_pernikahan: employee.status_pernikahan || "",
        email: employee.email || "",
        tanggal_bergabung: employee.tanggal_bergabung || "",
        awal_pkwt: employee.awal_pkwt || "",
        status_pkwt: employee.status_pkwt || "",
        akhir_pkwt: employee.akhir_pkwt || "",
        masa_aktif: employee.masa_aktif || "",
        hari_aktif: employee.hari_aktif || "",
        jenis_sim: employee.jenis_sim || "",
        no_sim: employee.no_sim || "",
        masa_berlaku: employee.masa_berlaku || "",
        status: employee.status || "",
        nama_bank: employee.nama_bank || "",
        rekening: employee.rekening || "",
        nama_pemilik_rekening: employee.nama_pemilik_rekening || "",
        pendidikan: employee.pendidikan || "",
        nama_sekolah_universitas: employee.nama_sekolah_universitas || "",
        fakultas: employee.fakultas || "",
        jurusan: employee.jurusan || "",
        no_npwp: employee.no_npwp || "",
        bpjk_kes: employee.bpjk_kes || "",
        bpjs_tk: employee.bpjs_tk || "",
        ukuran_baju: employee.ukuran_baju || "",
        ukuran_sepatu: employee.ukuran_sepatu || "",
        keterangan: employee.keterangan || "",
    });

    const submit = (event) => {
        event.preventDefault();
        if (isEdit) {
            put(`/daftar-karyawan/${employee.id_key}`);
            return;
        }

        post("/daftar-karyawan");
    };

    return (
        <AdminLayout>
            <Head title={isEdit ? "Edit Karyawan" : "Tambah Karyawan"} />

            <form onSubmit={submit} className="space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <Link
                        href={backHref}
                        className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 shadow-sm transition hover:border-[#bdb8ff] hover:text-[#635bff]"
                    >
                        <ArrowLeft size={15} />
                        Kembali
                    </Link>
                    <button
                        type="submit"
                        disabled={processing}
                        className="inline-flex h-10 items-center gap-2 rounded-lg bg-[#635bff] px-4 text-xs font-semibold text-white shadow-sm transition hover:bg-[#554de8] disabled:cursor-not-allowed disabled:opacity-60"
                    >
                        <Save size={15} />
                        {processing ? "Menyimpan..." : "Simpan Data"}
                    </button>
                </div>

                <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
                    <div className="p-5 sm:p-6">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="inline-flex items-center gap-2 rounded-full bg-[#f1efff] px-3 py-1 text-xs font-bold text-[#635bff]">
                                <Users size={14} />
                                {isEdit ? "Edit Karyawan" : "Tambah Karyawan"}
                            </div>
                            {isEdit && <span className="text-xs text-slate-400">ID Sistem: {employee.id_key}</span>}
                        </div>
                        <h1 className="mt-3 text-2xl font-bold tracking-tight text-slate-950">
                            {isEdit ? data.nama_karyawan || "Perbarui Data Karyawan" : "Data Karyawan Baru"}
                        </h1>
                        <p className="mt-1.5 max-w-2xl text-sm text-slate-500">
                            Lengkapi data karyawan. Kolom yang belum tersedia dapat dikosongkan dan diperbarui kapan saja.
                        </p>
                    </div>
                    <div className="h-1 bg-gradient-to-r from-[#635bff] via-cyan-400 to-emerald-400" />
                </section>

                <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                    <h2 className="mb-4 text-sm font-bold text-slate-950">Identitas & Pekerjaan</h2>
                    <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
                        <Input
                            label="Nama Karyawan"
                            placeholder="Nama lengkap karyawan"
                            value={data.nama_karyawan}
                            onChange={(event) => setData("nama_karyawan", event.target.value)}
                            error={errors.nama_karyawan}
                        />
                        <Input
                            label="Nama Panggilan"
                            value={data.nama_panggilan}
                            onChange={(event) => setData("nama_panggilan", event.target.value)}
                            error={errors.nama_panggilan}
                        />
                        <Input
                            label="NIP"
                            value={data.nip}
                            onChange={(event) => setData("nip", event.target.value)}
                            error={errors.nip}
                        />
                        <OptionSelect
                            label="Status Karyawan"
                            value={data.status}
                            onChange={(value) => setData("status", value)}
                            options={options.status}
                            error={errors.status}
                        />
                        <OptionSelect
                            label="Divisi"
                            value={data.divisi}
                            onChange={(value) => setData("divisi", value)}
                            options={options.divisi}
                            error={errors.divisi}
                        />
                        <OptionSelect
                            label="Jabatan"
                            value={data.jabatan}
                            onChange={(value) => setData("jabatan", value)}
                            options={options.jabatan}
                            error={errors.jabatan}
                        />
                        <OptionSelect
                            label="Level"
                            value={data.level}
                            onChange={(value) => setData("level", value)}
                            options={options.level}
                            error={errors.level}
                        />
                        <div>
                            <Input
                                label="Area Kerja"
                                list="area-options"
                                placeholder="Pilih atau ketik area baru"
                                hint="Bisa pilih dari daftar atau ketik manual."
                                value={data.area}
                                onChange={(event) => setData("area", event.target.value)}
                                error={errors.area}
                            />
                            <datalist id="area-options">
                                {(options.area || []).map((option) => (
                                    <option key={option} value={option} />
                                ))}
                            </datalist>
                        </div>
                    </div>
                </section>

                <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                    <h2 className="mb-4 text-sm font-bold text-slate-950">Biodata & Kontak</h2>
                    <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
                        <OptionSelect
                            label="Agama"
                            value={data.agama}
                            onChange={(value) => setData("agama", value)}
                            options={options.agama}
                            error={errors.agama}
                        />
                        <OptionSelect
                            label="Jenis Kelamin"
                            value={data.jenis_kelamin}
                            onChange={(value) => setData("jenis_kelamin", value)}
                            options={options.jenis_kelamin}
                            error={errors.jenis_kelamin}
                        />
                        <Input
                            label="Tempat Lahir"
                            value={data.tempat_lahir}
                            onChange={(event) => setData("tempat_lahir", event.target.value)}
                            error={errors.tempat_lahir}
                        />
                        <Input
                            label="Tanggal Lahir"
                            placeholder="YYYY-MM-DD"
                            value={data.tanggal_lahir}
                            onChange={(event) => setData("tanggal_lahir", event.target.value)}
                            error={errors.tanggal_lahir}
                        />
                        <Input
                            label="Umur"
                            value={data.umur}
                            onChange={(event) => setData("umur", event.target.value)}
                            error={errors.umur}
                        />
                        <Input
                            label="No Ponsel"
                            placeholder="08xxxxxxxxxx"
                            value={data.no_ponsel}
                            onChange={(event) => setData("no_ponsel", event.target.value)}
                            error={errors.no_ponsel}
                        />
                        <Input
                            label="Email"
                            type="email"
                            placeholder="nama@domain.com"
                            value={data.email}
                            onChange={(event) => setData("email", event.target.value)}
                            error={errors.email}
                        />
                        <OptionSelect
                            label="Status Pernikahan"
                            value={data.status_pernikahan}
                            onChange={(value) => setData("status_pernikahan", value)}
                            options={options.status_pernikahan}
                            error={errors.status_pernikahan}
                        />
                        <div className="md:col-span-2">
                            <TextArea
                                label="Alamat KTP"
                                value={data.alamat_sesuai_ktp}
                                onChange={(event) => setData("alamat_sesuai_ktp", event.target.value)}
                                error={errors.alamat_sesuai_ktp}
                            />
                        </div>
                        <div className="md:col-span-2">
                            <TextArea
                                label="Alamat Domisili"
                                value={data.alamat_domisili}
                                onChange={(event) => setData("alamat_domisili", event.target.value)}
                                error={errors.alamat_domisili}
                            />
                        </div>
                    </div>
                </section>

                <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                    <h2 className="mb-4 text-sm font-bold text-slate-950">Kontrak, SIM & Rekening Bank</h2>
                    <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
                        <Input
                            label="Tanggal Bergabung"
                            placeholder="YYYY-MM-DD"
                            value={data.tanggal_bergabung}
                            onChange={(event) => setData("tanggal_bergabung", event.target.value)}
                            error={errors.tanggal_bergabung}
                        />
                        <OptionSelect
                            label="Jenis Kontrak (PKWT)"
                            value={data.status_pkwt}
                            onChange={(value) => setData("status_pkwt", value)}
                            options={options.status_pkwt}
                            error={errors.status_pkwt}
                        />
                        <Input
                            label="Awal PKWT"
                            placeholder="YYYY-MM-DD"
                            value={data.awal_pkwt}
                            onChange={(event) => setData("awal_pkwt", event.target.value)}
                            error={errors.awal_pkwt}
                        />
                        <Input
                            label="Akhir PKWT"
                            placeholder="YYYY-MM-DD"
                            value={data.akhir_pkwt}
                            onChange={(event) => setData("akhir_pkwt", event.target.value)}
                            error={errors.akhir_pkwt}
                        />
                        <Input
                            label="Masa Aktif"
                            value={data.masa_aktif}
                            onChange={(event) => setData("masa_aktif", event.target.value)}
                            error={errors.masa_aktif}
                        />
                        <Input
                            label="Hari Aktif"
                            value={data.hari_aktif}
                            onChange={(event) => setData("hari_aktif", event.target.value)}
                            error={errors.hari_aktif}
                        />
                        <OptionSelect
                            label="Jenis SIM"
                            value={data.jenis_sim}
                            onChange={(value) => setData("jenis_sim", value)}
                            options={options.jenis_sim}
                            error={errors.jenis_sim}
                        />
                        <Input
                            label="No SIM"
                            value={data.no_sim}
                            onChange={(event) => setData("no_sim", event.target.value)}
                            error={errors.no_sim}
                        />
                        <Input
                            label="Masa Berlaku SIM"
                            placeholder="YYYY-MM-DD"
                            value={data.masa_berlaku}
                            onChange={(event) => setData("masa_berlaku", event.target.value)}
                            error={errors.masa_berlaku}
                        />
                        <OptionSelect
                            label="Bank"
                            value={data.nama_bank}
                            onChange={(value) => setData("nama_bank", value)}
                            options={options.nama_bank}
                            error={errors.nama_bank}
                        />
                        <Input
                            label="No Rekening"
                            value={data.rekening}
                            onChange={(event) => setData("rekening", event.target.value)}
                            error={errors.rekening}
                        />
                        <Input
                            label="Nama Pemilik Rekening"
                            value={data.nama_pemilik_rekening}
                            onChange={(event) => setData("nama_pemilik_rekening", event.target.value)}
                            error={errors.nama_pemilik_rekening}
                        />
                    </div>
                </section>

                <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                    <h2 className="mb-4 text-sm font-bold text-slate-950">Dokumen, BPJS & Pendidikan</h2>
                    <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
                        <Input
                            label="No KTP"
                            value={data.no_ktp}
                            onChange={(event) => setData("no_ktp", event.target.value)}
                            error={errors.no_ktp}
                        />
                        <Input
                            label="No Kartu Keluarga"
                            value={data.no_kartu_keluarga}
                            onChange={(event) => setData("no_kartu_keluarga", event.target.value)}
                            error={errors.no_kartu_keluarga}
                        />
                        <Input
                            label="NPWP"
                            value={data.no_npwp}
                            onChange={(event) => setData("no_npwp", event.target.value)}
                            error={errors.no_npwp}
                        />
                        <Input
                            label="BPJS Kesehatan"
                            value={data.bpjk_kes}
                            onChange={(event) => setData("bpjk_kes", event.target.value)}
                            error={errors.bpjk_kes}
                        />
                        <Input
                            label="BPJS Ketenagakerjaan"
                            value={data.bpjs_tk}
                            onChange={(event) => setData("bpjs_tk", event.target.value)}
                            error={errors.bpjs_tk}
                        />
                        <OptionSelect
                            label="Pendidikan"
                            value={data.pendidikan}
                            onChange={(value) => setData("pendidikan", value)}
                            options={options.pendidikan}
                            error={errors.pendidikan}
                        />
                        <Input
                            label="Sekolah / Universitas"
                            value={data.nama_sekolah_universitas}
                            onChange={(event) => setData("nama_sekolah_universitas", event.target.value)}
                            error={errors.nama_sekolah_universitas}
                        />
                        <Input
                            label="Fakultas"
                            value={data.fakultas}
                            onChange={(event) => setData("fakultas", event.target.value)}
                            error={errors.fakultas}
                        />
                        <Input
                            label="Jurusan"
                            value={data.jurusan}
                            onChange={(event) => setData("jurusan", event.target.value)}
                            error={errors.jurusan}
                        />
                        <Input
                            label="Ukuran Baju"
                            value={data.ukuran_baju}
                            onChange={(event) => setData("ukuran_baju", event.target.value)}
                            error={errors.ukuran_baju}
                        />
                        <Input
                            label="Ukuran Sepatu"
                            value={data.ukuran_sepatu}
                            onChange={(event) => setData("ukuran_sepatu", event.target.value)}
                            error={errors.ukuran_sepatu}
                        />
                        <div className="md:col-span-2 xl:col-span-4">
                            <TextArea
                                label="Keterangan / Catatan"
                                value={data.keterangan}
                                onChange={(event) => setData("keterangan", event.target.value)}
                                error={errors.keterangan}
                            />
                        </div>
                    </div>
                </section>

                <div className="flex flex-wrap items-center justify-end gap-2.5 rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
                    <Link
                        href={backHref}
                        className="inline-flex h-10 items-center justify-center rounded-lg border border-slate-200 bg-white px-4 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
                    >
                        Batal
                    </Link>
                    <button
                        type="submit"
                        disabled={processing}
                        className="inline-flex h-10 items-center gap-2 rounded-lg bg-[#635bff] px-5 text-xs font-semibold text-white shadow-sm transition hover:bg-[#554de8] disabled:cursor-not-allowed disabled:opacity-60"
                    >
                        <Save size={15} />
                        {processing ? "Menyimpan..." : "Simpan Data"}
                    </button>
                </div>
            </form>
        </AdminLayout>
    );
}
