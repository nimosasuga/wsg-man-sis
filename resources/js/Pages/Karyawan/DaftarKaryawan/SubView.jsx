import React, { useEffect, useMemo, useState } from "react";
import { Head, Link, router } from "@inertiajs/react";
import {
    AlertCircle,
    ArrowLeft,
    BadgeCheck,
    CheckCircle2,
    CreditCard,
    Eye,
    FileCheck2,
    IdCard,
    MapPin,
    RotateCcw,
    Search,
    ShieldAlert,
    ShieldPlus,
    UserCheck,
    X,
} from "lucide-react";
import AdminLayout from "../../../Layouts/AdminLayout";
import {
    PkwtBadge,
    SelectFilter,
    StatusPill,
    displayText,
    formatNumber,
    getInitials,
    isInactiveEmployee,
    normalizeStatus,
} from "./employeeUi";

const TABLE_PAGE_SIZE = 50;

const SECTION_META = {
    status: {
        title: "Status Karyawan",
        subtitle: "Monitoring status kerja, PKWT, dan masa aktif kontrak.",
        icon: FileCheck2,
        tone: "bg-emerald-50 text-emerald-600",
    },
    "jabatan-area": {
        title: "Jabatan & Area",
        subtitle: "Sebaran karyawan berdasarkan jabatan, divisi, level, dan area kerja.",
        icon: MapPin,
        tone: "bg-teal-50 text-teal-600",
    },
    sim: {
        title: "SIM Karyawan",
        subtitle: "Data jenis SIM, nomor SIM, dan masa berlaku dokumen berkendara.",
        icon: IdCard,
        tone: "bg-orange-50 text-orange-600",
    },
    bpjs: {
        title: "BPJS & NPWP",
        subtitle: "Kelengkapan BPJS Kesehatan, BPJS Ketenagakerjaan, dan NPWP.",
        icon: ShieldPlus,
        tone: "bg-emerald-50 text-emerald-600",
    },
    payroll: {
        title: "Payroll & Rekening",
        subtitle: "Data bank, nomor rekening, dan atas nama pemilik rekening.",
        icon: CreditCard,
        tone: "bg-violet-50 text-violet-600",
    },
};

function MetricCard({ title, value, helper, icon: Icon, tone, active, onClick }) {
    const Wrapper = onClick ? "button" : "div";

    return (
        <Wrapper
            type={onClick ? "button" : undefined}
            onClick={onClick}
            aria-pressed={onClick ? active : undefined}
            className={`w-full rounded-xl border bg-white p-4 text-left shadow-sm transition ${
                onClick ? "hover:-translate-y-0.5 hover:shadow" : ""
            } ${active ? "border-[#635bff] ring-2 ring-[#635bff]/20" : "border-slate-200"}`}
        >
            <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                    <p className="text-xs font-semibold text-slate-500">{title}</p>
                    <p className="mt-1.5 text-2xl font-bold tracking-tight text-slate-950">
                        {formatNumber(value)}
                    </p>
                    <p className="mt-1 text-xs text-slate-500">{helper}</p>
                </div>
                <div className={`grid h-10 w-10 shrink-0 place-items-center rounded-lg ${tone}`}>
                    <Icon size={19} />
                </div>
            </div>
        </Wrapper>
    );
}

const isFilled = (value) => String(value ?? "").trim() !== "";

const formatShortDate = (value) => {
    const text = String(value ?? "").trim();
    if (!text || text.startsWith("0000-00-00")) {
        return "-";
    }
    const iso = text.match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (iso) {
        return `${Number(iso[3])}/${Number(iso[2])}/${iso[1]}`;
    }
    const us = text.match(/^(\d{1,2})[-\/](\d{1,2})[-\/](\d{4})/);
    if (us) {
        const first = Number(us[1]);
        const second = Number(us[2]);
        const [month, day] = first > 12 && second <= 12 ? [second, first] : [first, second];

        return `${day}/${month}/${us[3]}`;
    }

    return text;
};

export default function SubView({ section = "status", employees = [], filters = {} }) {
    const meta = SECTION_META[section] || SECTION_META.status;
    const HeaderIcon = meta.icon;

    const [search, setSearch] = useState("");
    const [area, setArea] = useState("all");
    const [divisi, setDivisi] = useState("all");
    const [jabatan, setJabatan] = useState("all");
    const [jenisSim, setJenisSim] = useState("all");
    const [quickFilter, setQuickFilter] = useState("all");
    const [tablePage, setTablePage] = useState(1);

    const activePool = useMemo(
        () => (section === "status" || section === "sim" ? employees : employees.filter((e) => !isInactiveEmployee(e))),
        [employees, section],
    );

    const stats = useMemo(() => {
        if (section === "status") {
            return {
                aktif: employees.filter((e) => normalizeStatus(e.status_kontrak) === "AKTIF").length,
                hampirExpired: employees.filter((e) => normalizeStatus(e.status_kontrak) === "HAMPIR EXPIRED").length,
                expired: employees.filter((e) => normalizeStatus(e.status_kontrak) === "EXPIRED").length,
                tetap: employees.filter((e) => normalizeStatus(e.status_kontrak) === "TETAP").length,
            };
        }
        if (section === "sim") {
            const statusMatches = (e) => quickFilter === "all" || normalizeStatus(e.status_sim) === quickFilter;
            const jenisCounts = new Map();
            employees.filter(statusMatches).forEach((e) => {
                const label = e.jenis_sim_label || (String(e.jenis_sim || "").trim() || "NONE");
                jenisCounts.set(label, (jenisCounts.get(label) || 0) + 1);
            });

            return {
                aktif: employees.filter((e) => normalizeStatus(e.status_sim) === "AKTIF").length,
                hampirExpired: employees.filter((e) => normalizeStatus(e.status_sim) === "HAMPIR EXPIRED").length,
                expired: employees.filter((e) => normalizeStatus(e.status_sim) === "EXPIRED").length,
                jenisOptions: [...new Set(employees.map((e) => e.jenis_sim_label || "NONE"))].sort((a, b) => a.localeCompare(b)),
                jenisBreakdown: [...jenisCounts.entries()].sort((a, b) => b[1] - a[1]),
            };
        }
        if (section === "bpjs") {
            const kes = activePool.filter((e) => isFilled(e.bpjk_kes)).length;
            const tk = activePool.filter((e) => isFilled(e.bpjs_tk)).length;
            const incomplete = activePool.filter((e) => !isFilled(e.bpjk_kes) || !isFilled(e.bpjs_tk)).length;
            return { kes, tk, incomplete };
        }
        if (section === "payroll") {
            const filled = activePool.filter((e) => isFilled(e.rekening)).length;
            const banks = new Set(activePool.map((e) => String(e.nama_bank || "").trim()).filter(Boolean)).size;
            return { filled, missing: activePool.length - filled, banks };
        }
        // jabatan-area
        const areaCounts = new Map();
        const jabatanCounts = new Map();
        activePool.forEach((e) => {
            const a = String(e.area || "").trim() || "BELUM DIISI";
            const j = String(e.jabatan || "").trim() || "BELUM DIISI";
            areaCounts.set(a, (areaCounts.get(a) || 0) + 1);
            jabatanCounts.set(j, (jabatanCounts.get(j) || 0) + 1);
        });
        return {
            topAreas: [...areaCounts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 12),
            topJabatan: [...jabatanCounts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 10),
        };
    }, [section, employees, activePool]);

    const filteredEmployees = useMemo(() => {
        const keyword = search.trim().toLowerCase();

        return activePool.filter((emp) => {
            const matchKeyword =
                !keyword ||
                [
                    emp.nama_karyawan,
                    emp.nama_panggilan,
                    emp.nip,
                    emp.divisi,
                    emp.jabatan,
                    emp.area,
                    emp.status,
                    emp.status_pkwt,
                    emp.jenis_sim,
                    emp.no_sim,
                    emp.bpjk_kes,
                    emp.bpjs_tk,
                    emp.no_npwp,
                    emp.nama_bank,
                    emp.rekening,
                    emp.nama_pemilik_rekening,
                ]
                    .filter(Boolean)
                    .some((value) => String(value).toLowerCase().includes(keyword));

            let matchQuick = true;
            if (section === "status") {
                if (quickFilter !== "all") {
                    matchQuick = normalizeStatus(emp.status_kontrak) === quickFilter;
                }
            } else if (section === "sim") {
                if (quickFilter !== "all") {
                    matchQuick = normalizeStatus(emp.status_sim) === quickFilter;
                }
                if (matchQuick && jenisSim !== "all") {
                    matchQuick = (emp.jenis_sim_label || "NONE") === jenisSim;
                }
            } else if (section === "bpjs") {
                if (quickFilter === "kes") matchQuick = isFilled(emp.bpjk_kes);
                if (quickFilter === "tk") matchQuick = isFilled(emp.bpjs_tk);
                if (quickFilter === "incomplete") matchQuick = !isFilled(emp.bpjk_kes) || !isFilled(emp.bpjs_tk);
            } else if (section === "payroll") {
                const hasRek = isFilled(emp.rekening);
                if (quickFilter === "filled") matchQuick = hasRek;
                if (quickFilter === "missing") matchQuick = !hasRek;
            }

            return (
                matchKeyword &&
                matchQuick &&
                (area === "all" || (emp.area || "BELUM DIISI") === area) &&
                (divisi === "all" || emp.divisi === divisi) &&
                (jabatan === "all" || (emp.jabatan || "BELUM DIISI") === jabatan)
            );
        });
    }, [activePool, search, area, divisi, jabatan, jenisSim, quickFilter, section]);

    const totalPages = Math.max(1, Math.ceil(filteredEmployees.length / TABLE_PAGE_SIZE));
    const currentPage = Math.min(tablePage, totalPages);
    const paginated = useMemo(
        () => filteredEmployees.slice((currentPage - 1) * TABLE_PAGE_SIZE, currentPage * TABLE_PAGE_SIZE),
        [filteredEmployees, currentPage],
    );
    const visiblePages = useMemo(
        () =>
            [...new Set([1, currentPage - 1, currentPage, currentPage + 1, totalPages])].filter(
                (n) => n >= 1 && n <= totalPages,
            ),
        [currentPage, totalPages],
    );

    useEffect(() => {
        setTablePage(1);
    }, [search, area, divisi, jabatan, jenisSim, quickFilter, section]);

    const toggleQuick = (key) => setQuickFilter((prev) => (prev === key ? "all" : key));

    const resetAll = () => {
        setSearch("");
        setArea("all");
        setDivisi("all");
        setJabatan("all");
        setJenisSim("all");
        setQuickFilter("all");
    };

    const hasActiveFilter = search.trim() || area !== "all" || divisi !== "all" || jabatan !== "all" || jenisSim !== "all" || quickFilter !== "all";

    const openDetail = (event, idKey) => {
        if (event.target.closest("a, button")) {
            return;
        }
        router.visit(`/daftar-karyawan/${idKey}`);
    };

    const renderSectionColumnsHeader = () => {
        if (section === "status") {
            return (
                <>
                    <th className="px-4 py-3">Divisi</th>
                    <th className="px-4 py-3">Jabatan</th>
                    <th className="px-4 py-3">Tanggal Bergabung</th>
                    <th className="px-4 py-3">Lama Bergabung</th>
                    <th className="px-4 py-3">Awal PKWT</th>
                    <th className="px-4 py-3">Akhir PKWT</th>
                    <th className="px-4 py-3">Sisa Masa PKWT</th>
                    <th className="px-4 py-3">Status Kontrak Pegawai</th>
                </>
            );
        }
        if (section === "jabatan-area") {
            return (
                <>
                    <th className="px-4 py-3">Jabatan & Level</th>
                    <th className="px-4 py-3">Divisi</th>
                    <th className="px-4 py-3">Area</th>
                    <th className="px-4 py-3">Status</th>
                </>
            );
        }
        if (section === "sim") {
            return (
                <>
                    <th className="px-4 py-3">Jabatan & Area</th>
                    <th className="px-4 py-3">Jenis & No SIM</th>
                    <th className="px-4 py-3">Masa Berlaku</th>
                    <th className="px-4 py-3">Sisa Masa SIM</th>
                    <th className="px-4 py-3">Status SIM</th>
                </>
            );
        }
        if (section === "bpjs") {
            return (
                <>
                    <th className="px-4 py-3">Area</th>
                    <th className="px-4 py-3">BPJS Kesehatan</th>
                    <th className="px-4 py-3">BPJS TK</th>
                    <th className="px-4 py-3">NPWP</th>
                </>
            );
        }
        return (
            <>
                <th className="px-4 py-3">Area</th>
                <th className="px-4 py-3">Bank</th>
                <th className="px-4 py-3">No Rekening</th>
                <th className="px-4 py-3">Atas Nama</th>
            </>
        );
    };

    const renderSectionCells = (emp) => {
        if (section === "status") {
            const sisa = Number(emp.sisa_hari ?? 0);
            const isTetap = normalizeStatus(emp.status_kontrak) === "TETAP";
            const sisaTone = isTetap
                ? "text-slate-600"
                : sisa <= 0
                  ? "text-rose-600"
                  : sisa <= 30
                    ? "text-amber-700"
                    : "text-emerald-700";

            return (
                <>
                    <td className="px-4 py-3 text-xs font-semibold text-slate-700">
                        {displayText(emp.divisi)}
                    </td>
                    <td className="px-4 py-3 text-xs font-semibold text-slate-800">
                        {displayText(emp.jabatan)}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-700">
                        {formatShortDate(emp.tanggal_bergabung)}
                    </td>
                    <td className="px-4 py-3 text-xs font-medium text-slate-700">
                        {displayText(emp.lama_bergabung)}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-700">
                        {formatShortDate(emp.awal_pkwt)}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-700">
                        {formatShortDate(emp.akhir_pkwt)}
                    </td>
                    <td className={`px-4 py-3 text-xs font-bold ${sisaTone}`}>
                        {emp.sisa_masa_pkwt || `${sisa} Hari`}
                    </td>
                    <td className="px-4 py-3">
                        <StatusPill value={emp.status_kontrak} />
                    </td>
                </>
            );
        }
        if (section === "jabatan-area") {
            return (
                <>
                    <td className="px-4 py-3">
                        <p className="font-semibold text-slate-800">{displayText(emp.jabatan)}</p>
                        {emp.level && <p className="mt-0.5 text-xs text-slate-500">Level: {emp.level}</p>}
                    </td>
                    <td className="px-4 py-3 text-xs font-semibold text-slate-700">{displayText(emp.divisi)}</td>
                    <td className="px-4 py-3 text-xs font-semibold text-slate-700">{displayText(emp.area)}</td>
                    <td className="px-4 py-3"><StatusPill value={emp.status} /></td>
                </>
            );
        }
        if (section === "sim") {
            const sisa = Number(emp.sisa_sim_hari ?? 0);
            const sisaTone = sisa <= 0 ? "text-rose-600" : sisa <= 30 ? "text-amber-700" : "text-emerald-700";

            return (
                <>
                    <td className="px-4 py-3 text-xs">
                        <p className="font-semibold text-slate-800">{displayText(emp.jabatan)}</p>
                        <p className="mt-0.5 text-slate-500">{displayText(emp.area)}</p>
                    </td>
                    <td className="px-4 py-3 text-xs">
                        <p className="font-bold text-slate-800">{displayText(emp.jenis_sim_label, "NONE")}</p>
                        <p className="mt-0.5 font-mono text-slate-500">{displayText(emp.no_sim)}</p>
                    </td>
                    <td className="px-4 py-3 text-xs font-semibold text-slate-700">{formatShortDate(emp.masa_berlaku)}</td>
                    <td className={`px-4 py-3 text-xs font-bold ${sisaTone}`}>{sisa} HARI</td>
                    <td className="px-4 py-3">
                        <StatusPill value={emp.status_sim} />
                    </td>
                </>
            );
        }
        if (section === "bpjs") {
            return (
                <>
                    <td className="px-4 py-3 text-xs font-semibold text-slate-700">{displayText(emp.area)}</td>
                    <td className="px-4 py-3 font-mono text-xs text-slate-700">
                        {isFilled(emp.bpjk_kes) ? emp.bpjk_kes : <span className="font-sans text-rose-500">Kosong</span>}
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-slate-700">
                        {isFilled(emp.bpjs_tk) ? emp.bpjs_tk : <span className="font-sans text-rose-500">Kosong</span>}
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-slate-600">{displayText(emp.no_npwp)}</td>
                </>
            );
        }
        return (
            <>
                <td className="px-4 py-3 text-xs font-semibold text-slate-700">{displayText(emp.area)}</td>
                <td className="px-4 py-3 text-xs font-bold text-slate-800">{displayText(emp.nama_bank, "Belum diisi")}</td>
                <td className="px-4 py-3 font-mono text-xs text-slate-700">
                    {isFilled(emp.rekening) ? emp.rekening : <span className="font-sans text-rose-500">Kosong</span>}
                </td>
                <td className="px-4 py-3 text-xs text-slate-700">{displayText(emp.nama_pemilik_rekening)}</td>
            </>
        );
    };

    const renderMobileDetails = (emp) => {
        if (section === "status") {
            return (
                <div className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-600">
                    <span>{displayText(emp.divisi)} · {displayText(emp.jabatan)}</span>
                    <span>Sisa: <b>{Number(emp.sisa_hari ?? 0)} Hari</b></span>
                    <span>Lama: <b>{displayText(emp.lama_bergabung)}</b></span>
                </div>
            );
        }
        if (section === "jabatan-area") {
            return (
                <p className="mt-2 text-xs text-slate-600">
                    {displayText(emp.jabatan)} · {displayText(emp.divisi)} · {displayText(emp.area)}
                </p>
            );
        }
        if (section === "sim") {
            return (
                <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-600">
                    <span>SIM: <b>{displayText(emp.jenis_sim_label, "NONE")}</b></span>
                    <span>Exp: <b>{formatShortDate(emp.masa_berlaku)}</b></span>
                    <span>Sisa: <b>{Number(emp.sisa_sim_hari ?? 0)} HARI</b></span>
                </div>
            );
        }
        if (section === "bpjs") {
            return (
                <div className="mt-2 grid grid-cols-2 gap-1 text-xs text-slate-600">
                    <span>Kes: <b>{displayText(emp.bpjk_kes, "Kosong")}</b></span>
                    <span>TK: <b>{displayText(emp.bpjs_tk, "Kosong")}</b></span>
                </div>
            );
        }
        return (
            <p className="mt-2 text-xs text-slate-600">
                <b>{displayText(emp.nama_bank, "Belum diisi")}</b> · {displayText(emp.rekening, "Kosong")} ({displayText(emp.nama_pemilik_rekening)})
            </p>
        );
    };

    const colCount = section === "status" ? 10 : section === "sim" ? 7 : 6;

    return (
        <AdminLayout>
            <Head title={meta.title} />

            <div className="space-y-5">
                <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
                    <div className="flex flex-col gap-4 p-5 sm:p-6 lg:flex-row lg:items-center lg:justify-between">
                        <div>
                            <div className="inline-flex items-center gap-2 rounded-full bg-[#f1efff] px-3 py-1 text-xs font-bold text-[#635bff]">
                                <HeaderIcon size={14} />
                                {meta.title}
                            </div>
                            <h1 className="mt-3 text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl">
                                {meta.title}
                            </h1>
                            <p className="mt-1.5 max-w-2xl text-sm text-slate-500">{meta.subtitle}</p>
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                            <Link
                                href="/daftar-karyawan"
                                className="inline-flex h-10 items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 text-xs font-semibold text-slate-700 shadow-sm transition hover:border-[#bdb8ff] hover:text-[#635bff]"
                            >
                                <ArrowLeft size={15} />
                                Menu Karyawan
                            </Link>
                            <Link
                                href="/daftar-karyawan/database"
                                className="inline-flex h-10 items-center gap-2 rounded-lg bg-[#f1efff] px-4 text-xs font-semibold text-[#635bff] transition hover:bg-[#e5e1ff]"
                            >
                                Database Lengkap
                            </Link>
                        </div>
                    </div>
                    <div className="h-1 bg-gradient-to-r from-[#635bff] via-cyan-400 to-emerald-400" />
                </section>

                {section === "status" && (
                    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                        <MetricCard title="Aktif" value={stats.aktif} helper="Sisa kontrak > 30 hari" icon={UserCheck} tone="bg-emerald-50 text-emerald-600" active={quickFilter === "AKTIF"} onClick={() => toggleQuick("AKTIF")} />
                        <MetricCard title="Hampir Expired" value={stats.hampirExpired} helper="Sisa kontrak 1–30 hari" icon={ShieldAlert} tone="bg-amber-50 text-amber-600" active={quickFilter === "HAMPIR EXPIRED"} onClick={() => toggleQuick("HAMPIR EXPIRED")} />
                        <MetricCard title="Expired" value={stats.expired} helper="Sisa kontrak ≤ 0 hari" icon={AlertCircle} tone="bg-rose-50 text-rose-600" active={quickFilter === "EXPIRED"} onClick={() => toggleQuick("EXPIRED")} />
                        <MetricCard title="Tetap" value={stats.tetap} helper="Awal & akhir PKWT kosong" icon={BadgeCheck} tone="bg-sky-50 text-sky-600" active={quickFilter === "TETAP"} onClick={() => toggleQuick("TETAP")} />
                    </div>
                )}

                {section === "sim" && (
                    <div className="space-y-3">
                        <div className="grid gap-3 sm:grid-cols-3">
                            <MetricCard title="SIM Aktif" value={stats.aktif} helper="Sisa masa berlaku > 30 hari" icon={CheckCircle2} tone="bg-emerald-50 text-emerald-600" active={quickFilter === "AKTIF"} onClick={() => toggleQuick("AKTIF")} />
                            <MetricCard title="Hampir Expired" value={stats.hampirExpired} helper="Sisa masa berlaku 1–30 hari" icon={ShieldAlert} tone="bg-amber-50 text-amber-600" active={quickFilter === "HAMPIR EXPIRED"} onClick={() => toggleQuick("HAMPIR EXPIRED")} />
                            <MetricCard title="SIM Expired" value={stats.expired} helper="Sisa ≤ 0 hari / belum ada SIM" icon={AlertCircle} tone="bg-rose-50 text-rose-600" active={quickFilter === "EXPIRED"} onClick={() => toggleQuick("EXPIRED")} />
                        </div>
                        <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
                            <h2 className="mb-2.5 text-xs font-bold uppercase tracking-wider text-slate-500">
                                Filter Jenis SIM (klik untuk saring)
                            </h2>
                            <div className="flex flex-wrap gap-2">
                                {stats.jenisBreakdown.map(([label, count]) => (
                                    <button
                                        key={label}
                                        type="button"
                                        onClick={() => setJenisSim((prev) => (prev === label ? "all" : label))}
                                        className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition ${
                                            jenisSim === label
                                                ? "border-[#635bff] bg-[#635bff] text-white"
                                                : "border-slate-200 bg-slate-50 text-slate-700 hover:border-[#bdb8ff]"
                                        }`}
                                    >
                                        <span>{label}</span>
                                        <span className={jenisSim === label ? "text-white/80" : "text-slate-400"}>{count}</span>
                                    </button>
                                ))}
                            </div>
                        </section>
                    </div>
                )}

                {section === "bpjs" && (
                    <div className="grid gap-3 sm:grid-cols-3">
                        <MetricCard title="BPJS Kesehatan" value={stats.kes} helper="Nomor tercatat" icon={ShieldPlus} tone="bg-emerald-50 text-emerald-600" active={quickFilter === "kes"} onClick={() => toggleQuick("kes")} />
                        <MetricCard title="BPJS Ketenagakerjaan" value={stats.tk} helper="Nomor tercatat" icon={CheckCircle2} tone="bg-sky-50 text-sky-600" active={quickFilter === "tk"} onClick={() => toggleQuick("tk")} />
                        <MetricCard title="Belum Lengkap" value={stats.incomplete} helper="Salah satu atau keduanya kosong" icon={AlertCircle} tone="bg-rose-50 text-rose-600" active={quickFilter === "incomplete"} onClick={() => toggleQuick("incomplete")} />
                    </div>
                )}

                {section === "payroll" && (
                    <div className="grid gap-3 sm:grid-cols-3">
                        <MetricCard title="Rekening Terisi" value={stats.filled} helper="Siap untuk payroll" icon={CheckCircle2} tone="bg-emerald-50 text-emerald-600" active={quickFilter === "filled"} onClick={() => toggleQuick("filled")} />
                        <MetricCard title="Belum Ada Rekening" value={stats.missing} helper="Klik untuk tindak lanjut" icon={AlertCircle} tone="bg-rose-50 text-rose-600" active={quickFilter === "missing"} onClick={() => toggleQuick("missing")} />
                        <MetricCard title="Jumlah Bank" value={stats.banks} helper="Variasi bank terdaftar" icon={CreditCard} tone="bg-violet-50 text-violet-600" />
                    </div>
                )}

                {section === "jabatan-area" && (
                    <div className="grid gap-4 lg:grid-cols-2">
                        <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
                            <h2 className="mb-3 text-xs font-bold uppercase tracking-wider text-slate-500">
                                Rekap per Area (klik untuk filter)
                            </h2>
                            <div className="flex flex-wrap gap-2">
                                {stats.topAreas.map(([label, count]) => (
                                    <button
                                        key={label}
                                        type="button"
                                        onClick={() => setArea((prev) => (prev === label ? "all" : label))}
                                        className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition ${
                                            area === label
                                                ? "border-[#635bff] bg-[#635bff] text-white"
                                                : "border-slate-200 bg-slate-50 text-slate-700 hover:border-[#bdb8ff]"
                                        }`}
                                    >
                                        <span>{label}</span>
                                        <span className={area === label ? "text-white/80" : "text-slate-400"}>{count}</span>
                                    </button>
                                ))}
                            </div>
                        </section>
                        <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
                            <h2 className="mb-3 text-xs font-bold uppercase tracking-wider text-slate-500">
                                Rekap per Jabatan (klik untuk filter)
                            </h2>
                            <div className="flex flex-wrap gap-2">
                                {stats.topJabatan.map(([label, count]) => (
                                    <button
                                        key={label}
                                        type="button"
                                        onClick={() => setJabatan((prev) => (prev === label ? "all" : label))}
                                        className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition ${
                                            jabatan === label
                                                ? "border-teal-600 bg-teal-600 text-white"
                                                : "border-slate-200 bg-slate-50 text-slate-700 hover:border-teal-300"
                                        }`}
                                    >
                                        <span>{label}</span>
                                        <span className={jabatan === label ? "text-white/80" : "text-slate-400"}>{count}</span>
                                    </button>
                                ))}
                            </div>
                        </section>
                    </div>
                )}

                <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
                    <div className="border-b border-slate-100 bg-slate-50/60 p-4">
                        <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-5">
                            <div className="lg:col-span-2">
                                <span className="mb-1 block text-xs font-semibold text-slate-500">Pencarian</span>
                                <div className="relative">
                                    <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                                    <input
                                        value={search}
                                        onChange={(event) => setSearch(event.target.value)}
                                        placeholder="Cari nama, NIP, nomor, area..."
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
                            {section === "sim" && (
                                <>
                                    <SelectFilter
                                        label="Status SIM"
                                        value={quickFilter}
                                        options={["AKTIF", "HAMPIR EXPIRED", "EXPIRED"]}
                                        onChange={setQuickFilter}
                                    />
                                    <SelectFilter
                                        label="Jenis SIM"
                                        value={jenisSim}
                                        options={stats.jenisOptions || []}
                                        onChange={setJenisSim}
                                    />
                                </>
                            )}
                        </div>

                        <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                            <p className="text-xs font-semibold text-slate-500">
                                Menampilkan <span className="text-slate-900">{formatNumber(filteredEmployees.length)}</span> dari{" "}
                                {formatNumber(activePool.length)} karyawan
                                {section !== "status" ? " aktif" : ""}
                            </p>
                            {hasActiveFilter && (
                                <button
                                    type="button"
                                    onClick={resetAll}
                                    className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-600 transition hover:bg-slate-100"
                                >
                                    <RotateCcw size={12} />
                                    Reset Filter
                                </button>
                            )}
                        </div>
                    </div>

                    <div className="hidden md:block">
                        <div className="table-scroll max-h-[64vh] overflow-auto">
                            <table className="w-full whitespace-nowrap text-left text-sm">
                                <thead className="sticky top-0 z-20 bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-500 shadow-[0_1px_0_rgba(226,232,240,1)]">
                                    <tr>
                                        <th className="px-4 py-3">
                                            {section === "status" ? "Nama Karyawan" : "Karyawan"}
                                        </th>
                                        {renderSectionColumnsHeader()}
                                        <th className="px-4 py-3 text-right">Detail</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100">
                                    {paginated.map((emp) => (
                                        <tr
                                            key={emp.id_key}
                                            onClick={(event) => openDetail(event, emp.id_key)}
                                            className="cursor-pointer transition hover:bg-[#f8f7ff]"
                                        >
                                            <td className="px-4 py-3">
                                                <div className="flex items-center gap-3">
                                                    <div className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-[#f1efff] text-xs font-bold text-[#635bff]">
                                                        {getInitials(emp.nama_karyawan)}
                                                    </div>
                                                    <div className="min-w-0">
                                                        <Link
                                                            href={`/daftar-karyawan/${emp.id_key}`}
                                                            className="block truncate font-bold text-slate-950 hover:text-[#635bff]"
                                                        >
                                                            {displayText(emp.nama_karyawan)}
                                                        </Link>
                                                        <p className="mt-0.5 text-xs text-slate-500">
                                                            NIP: {displayText(emp.nip)}
                                                        </p>
                                                    </div>
                                                </div>
                                            </td>
                                            {renderSectionCells(emp)}
                                            <td className="px-4 py-3 text-right">
                                                <Link
                                                    href={`/daftar-karyawan/${emp.id_key}`}
                                                    aria-label={`Lihat detail ${emp.nama_karyawan || "karyawan"}`}
                                                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition hover:border-[#bdb8ff] hover:text-[#635bff]"
                                                >
                                                    <Eye size={14} />
                                                </Link>
                                            </td>
                                        </tr>
                                    ))}
                                    {!filteredEmployees.length && (
                                        <tr>
                                            <td colSpan={colCount} className="px-4 py-12 text-center text-sm font-medium text-slate-500">
                                                Tidak ada data yang cocok dengan filter.
                                            </td>
                                        </tr>
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </div>

                    <div className="divide-y divide-slate-100 md:hidden">
                        {paginated.map((emp) => (
                            <div
                                key={emp.id_key}
                                onClick={(event) => openDetail(event, emp.id_key)}
                                className="cursor-pointer p-4 transition active:bg-[#f8f7ff]"
                            >
                                <div className="flex items-start justify-between gap-3">
                                    <div className="min-w-0">
                                        <p className="truncate font-bold text-slate-950">{displayText(emp.nama_karyawan)}</p>
                                        <p className="text-xs text-slate-500">NIP: {displayText(emp.nip)}</p>
                                    </div>
                                    <StatusPill value={section === "status" ? emp.status_kontrak : section === "sim" ? emp.status_sim : emp.status} />
                                </div>
                                {renderMobileDetails(emp)}
                            </div>
                        ))}
                        {!filteredEmployees.length && (
                            <div className="px-4 py-10 text-center text-sm font-medium text-slate-500">
                                Tidak ada data yang cocok dengan filter.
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
