# DECISIONS

| Tanggal | Keputusan Teknis | Alasan | Dampak | File/Modul Terkait |
|---|---|---|---|---|
| 2026-08-27 | `README_HANDOFF.md` dijadikan memory router | Mengurangi kebutuhan baca seluruh dokumen setiap task | AI/OpenCode cukup membaca file relevan berdasarkan jenis task | `docs_washeng_go/README_HANDOFF.md` |
| 2026-08-27 | Memory jangka panjang dipisah ke `11_Memory` | Memisahkan log pekerjaan, keputusan, dan riwayat bug dari dokumentasi teknis | Dokumentasi historis lebih mudah dicari di Obsidian | `docs_washeng_go/11_Memory/*` |
| 2026-08-27 | Responsif UI dijadikan aturan mutlak | UI sering lolos tanpa cek breakpoint saat menu aktif | Setiap perubahan UI wajib aman di HP/tablet/desktop/layar lebar dan bebas overflow/out-of-size | `AGENTS.md`, `docs_washeng_go/README_HANDOFF.md`, `docs_washeng_go/07_Workflow_Golden_Rules/06_WORKFLOW_GOLDEN_RULES.md` |
| 2026-09-06 | Timeline riwayat posisi unit memakai offset pagination + filter range server-side | Riwayat berbasis `nopol` multi-baris dan dapat sangat besar; konsisten memakai offset berkali kali halaman | Endpoint `/position/{id}/feed` mendukung `range, customStart, customEnd, offset`; ringkasan jarak/durasi dicache 10 menit; index composite `(nopol,tanggal_jam)` ditambahkan | `routes/web.php`, `app/Http/Controllers/Operations/OnTheRoadController.php`, `database/migrations/2026_09_06_000001_add_composite_index_to_posisi_unit_table.php` |
