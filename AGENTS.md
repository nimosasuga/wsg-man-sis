# Washeng GO Agent Rules

## 1. Aturan Sesi, Model Hemat Kuota & Gerbang QC Lokal → VPS

- **`CHANGE GATE` (Opsional):** Jalankan alur bertahap (`Plan → Revisi → ACC → Coding Lokal → Test & Build → QC User di Lokal → ACC Deploy VPS`) **hanya** jika user meminta `/plan`, perubahan modul besar, atau menyentuh DB/VPS. Jika user memberi instruksi kecil yang sudah jelas (typo, warna, bug minor), langsung eksekusi di lokal.
- **Pengingat Wajib Model & Effort Tiap Pindah Tahap:**
  - `/plan`, riset codebase, audit UI/UX, desain arsitektur & pemetaan AppSheet → **`Neon (Medium)`**
  - Coding fitur Laravel + Inertia React (`Controller`, `Index/Detail/Form/Hub.jsx`, Tailwind, RBAC) → **`Helium (Medium)`** (naik ke **`Helium (High)`** jika modul kompleks: multi-view Hub, query agregasi besar, atau refactor banyak file)
  - Perbaikan minor, copywriting, `vendor/bin/pint`, `php artisan test --compact`, `npm run build`, & walkthrough → **`Helium (Low)`**
  - Bug berat, sinkronisasi DB besar, masalah Vite/build, atau investigasi Docker/Caddy VPS → **`Helium (Extra High)`** dulu; naik ke **`Carbon (Medium/High)`** hanya jika mentok (hindari `Very High` untuk task rutin)
- **ATURAN MUTLAK — DILARANG DEPLOY VPS / UBAH DB ONLINE TANPA ACC USER DI LOKAL:**
  - Setelah coding selesai, `pint` & `php artisan test --compact` lulus, dan `npm run build` sukses (pastikan `public/hot` tidak tertinggal), **WAJIB BERHENTI** dan minta user QC langsung di **browser lokal** (`http://127.0.0.1:8000`) pada tampilan HP & desktop.
  - **DILARANG KERAS** menjalankan deploy VPS (`git push` rilis, `docker compose build/up` VPS, `php artisan migrate --force` VPS) atau perintah tulis apa pun ke database VPS online sebelum user memberi **ACC eksplisit**.
  - Sinkronisasi database VPS → lokal hanya boleh bersifat **100% read-only** (`mysqldump --single-transaction --quick`).
- **Hemat Token:** Manfaatkan **Caveman** & **Ponytail** yang aktif global. Selalu gunakan `--compact` untuk `php artisan test`, batasi 1 chat = 1 modul/fitur, dan sarankan `/compact` setelah ACC `/plan` atau selesai 1 milestone.

<!-- WASHENG_OPENCODE_AUTO_SKILL_ROUTER -->
## OpenCode Automatic Skill Routing

Untuk setiap task di repository Washeng GO:
- Jangan meminta user memilih frontend/backend/database/VPS jika agent dapat mengklasifikasikannya.
- Muat skill washeng-context terlebih dahulu.
- Muat washeng-laravel-inertia untuk Laravel/Inertia/React/UI/RBAC/CRUD.
- Muat washeng-database-appsheet untuk MySQL/AppSheet/schema/query/import/export/data.
- Muat washeng-vps-guardian untuk VPS/Docker/Caddy/TLS/deploy/production.
- Muat washeng-safe-coding sebelum task yang akan mengubah source, konfigurasi, database, atau production.
- Setelah task yang disetujui selesai dan terverifikasi, muat washeng-memory.
- Responsif UI adalah aturan mutlak: setiap tampilan wajib aman di HP, tablet, desktop, dan layar lebar; saat menu aktif tidak boleh ada elemen out of size, overflow horizontal tidak terkendali, teks terpotong, atau layout rusak. Wajib verifikasi breakpoint setelah perubahan UI.
- Satu task boleh memakai beberapa skill.

- Gunakan lazy loading; jangan membaca seluruh vault tanpa kebutuhan.
- Baca docs_washeng_go/README_HANDOFF.md dan docs_washeng_go/07_Workflow_Golden_Rules/06_WORKFLOW_GOLDEN_RULES.md.
- User cukup menyampaikan kebutuhan dengan bahasa biasa; pemilihan skill adalah tanggung jawab agent.
<!-- /WASHENG_OPENCODE_AUTO_SKILL_ROUTER -->
