import React from "react";

export const INACTIVE_STATUSES = [
    "EXPIRED",
    "NON AKTIF",
    "NON-AKTIF",
    "TIDAK AKTIF",
    "INACTIVE",
    "RESIGN",
    "KELUAR",
];

export const formatNumber = (value) => Number(value || 0).toLocaleString("id-ID");

export const normalizeStatus = (value) => String(value || "").trim().toUpperCase();

export const isInactiveEmployee = (employee) => INACTIVE_STATUSES.includes(normalizeStatus(employee?.status));

export const displayText = (value, fallback = "-") => {
    const text = String(value ?? "").trim();

    return text || fallback;
};

export const getInitials = (name) => {
    const parts = String(name || "")
        .trim()
        .split(/\s+/)
        .filter(Boolean);

    if (!parts.length) {
        return "?";
    }

    if (parts.length === 1) {
        return parts[0].slice(0, 2).toUpperCase();
    }

    return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
};

const STATUS_TONE = {
    AKTIF: "border-emerald-200 bg-emerald-50 text-emerald-700",
    "HAMPIR EXPIRED": "border-amber-200 bg-amber-50 text-amber-800",
    EXPIRED: "border-rose-200 bg-rose-50 text-rose-700",
    TETAP: "border-sky-200 bg-sky-50 text-sky-700",
    "NON AKTIF": "border-slate-200 bg-slate-100 text-slate-700",
    "NON-AKTIF": "border-slate-200 bg-slate-100 text-slate-700",
    "TIDAK AKTIF": "border-slate-200 bg-slate-100 text-slate-700",
    RESIGN: "border-slate-200 bg-slate-100 text-slate-700",
    KELUAR: "border-slate-200 bg-slate-100 text-slate-700",
};

const PKWT_TONE = {
    TETAP: "border-cyan-200 bg-cyan-50 text-cyan-800",
    PKWT: "border-indigo-200 bg-indigo-50 text-indigo-700",
};

export function StatusPill({ value }) {
    const normalized = normalizeStatus(value);
    const label = normalized || "Belum Diisi";

    return (
        <span
            className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-bold tracking-wide ${
                STATUS_TONE[normalized] || "border-slate-200 bg-slate-100 text-slate-600"
            }`}
        >
            {label}
        </span>
    );
}

export function PkwtBadge({ value }) {
    const normalized = normalizeStatus(value);
    if (!normalized) {
        return null;
    }

    return (
        <span
            className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-semibold ${
                PKWT_TONE[normalized] || "border-slate-200 bg-slate-50 text-slate-600"
            }`}
        >
            {normalized}
        </span>
    );
}

export function SelectFilter({ label, value, options = [], onChange }) {
    return (
        <label className="block">
            <span className="mb-1 block text-xs font-semibold text-slate-500">{label}</span>
            <select
                value={value}
                onChange={(event) => onChange(event.target.value)}
                className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm font-medium text-slate-700 outline-none transition focus:border-[#a8a2ff] focus:ring-4 focus:ring-[#f1efff]"
            >
                <option value="all">Semua</option>
                {options.map((option) => (
                    <option key={option} value={option}>
                        {option}
                    </option>
                ))}
            </select>
        </label>
    );
}
