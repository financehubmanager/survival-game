# TEST REPORT — EMBERFALL: Survive the Ashen Wilds (tester independen)

- **Bounty:** Make the best survival game — `best-survival-game-20261130-2200` ($100, 50 paid places)
- **Akun:** make.fun @budi-hertanto
- **Repo lokal:** `~/workspace/makefun/survival-game/` — commit `889855f` (diuji apa adanya; tester tidak mengubah kode)
- **Kit check dijalankan dari:** `~/workspace/makefun/survival-game-kit/best-survival-game-20261130-2200-kit/`
- **Waktu pengujian:** 1 Des 2026 ~07:37–07:50 WIB (R1 cutoff 11:00 WIB)
- **Metode:** verifikasi independen — klaim BUILD_REPORT.md TIDAK dipercaya begitu saja; semua angka di bawah diukur ulang oleh tester (playtest CDP/Chromium sendiri, `main.ts` 2× sendiri, `makefun check` sendiri, inspeksi visual keempat screenshot sendiri).

## 1. Playtest headless nyata (CDP + Chromium 1254, input keyboard nyata)

Server: `node serve.ts --port 8080` → HTTP 200. Driver: `ember-shoot.mjs playtest` (dipakai sebagai alat; hasilnya dibaca dan dinilai tester sendiri).

| Langkah | Hasil terukur |
|---|---|
| Title screen | `screen:"title"`, Day 1 dawn, health/hunger/warmth 100/100/100, skor 0 |
| Space → mulai | `screen:"play"` dalam <0,5 dtk |
| Jalan (D 0,9 dtk + S 0,6 dtk) | posisi pemain 1280,840 → 1490,8,978,0 — kamera mengikuti |
| Tahan E gather 3 dtk | wood 0 → **10**, skor 0 → **50**, objektif "Gather 8 wood" **tercentang** |
| C → panel Crafting | **Panel terbuka, terkonfirmasi visual** (screenshot `/tmp/tester-playtest.jpg`): 5 resep + status; blocker benar untuk inventori saat itu (wood 10, stone 0, fiber 0, berry 0 → "Need 3 stone", "Need 1 fiber", "Need 2 stone", "Need 2 berry", "Need 2 fiber"); floater "+2 wood" terlihat di belakang panel; objektif tercetak, skor 50 |
| Console error | **0** |
| Request network | **13 request, semuanya lokal** (`http://localhost:8080`); **0 eksternal** |

Game nyata dan dapat dimainkan; alur title → jalan → gather → crafting semuanya berfungsi lewat input nyata, bukan skrip adegan.

## 2. Kritikus visual — keempat screenshot (dinilai sendiri dari file)

Semua 1280×720, ukuran file: `1-night.jpg` 63.587 B, `2-day.jpg` 56.940 B, `3-craft.jpg` 85.699 B, `4-start.jpg` 93.418 B — **semua ≤256 KiB, sisi panjang 1280, sisi pendek 720 (≥480). Lolos.**

### 2.1 Cover `1-night.jpg` — momen klimaks, BUKAN frame awal ✓
Malam Hari 3, hujan, api unggun menyala di tengah lingkaran cahaya, shelter (tenda) berdiri, pemain bertombak, checklist **6/6 tercetak**, skor **3480**, banner "NIGHT 3 — THE PACK CLOSES IN", vitals 78/64/82, inventory terisi (Wood 12, Stone 8, Fiber 6, Berry 5, Meal 2, Torch 1, Spear 1), minimap dengan titik merah serigala. Ini momen klimaks yang benar: progres besar, semua objektif selesai, ancaman hadir.

### 2.2 Sistem kriteria juri yang terlihat
- Karakter di dunia ✓ (semua shot) · Siang dan malam ✓ (2-day siang, 1-night malam, 3-craft senja, 4-start fajar) · Health/Hunger/Warmth ✓ (bar + angka di semua shot) · Inventory 7 slot ✓ (bar bawah semua shot) · Gather ✓ (2-day: pemain menebang pohon, busur ayunan kuning; playtest: wood 0→10) · Build ✓ (cover: campfire + shelter; 3-craft: checklist "Build a campfire" tercetak) · Ancaman ✓ (cover: serigala; 3-craft: serigala di tepi kanan; minimap titik merah).

### 2.3 Skor per kriteria juri (§28 judge-briefs.md, skala 1–5)
1. **Complete survival game: 4/5** — semua elemen kriteria #1 terlihat di screenshot. Pengurang satu poin: ancaman adalah elemen terlemah (lihat MINOR-1).
2. **Fun and depth: 4/5** — rantai gather→craft→bahaya terlihat (panel crafting dengan status READY/Need = trade-off resource nyata); ritme siang/malam mengubah suasana di tiap shot.
3. **Feel and polish: 4/5** — playtest: input responsif, pickup/floater "+2 wood" langsung terbaca, skor berubah instan, kamera mengikuti pemain. Panah tepi-layar untuk serigala di luar frame TIDAK terverifikasi independen (tidak ada serigala di dekat pemain selama playtest siang tester) — klaim builder saja.
4. **Look and originality: 4/5** — satu gaya visual koheren (hujan, cahaya api, HUD senada dunia); serigala/rusa/pemain dapat dibedakan; orisinal. Kelemahan: pohon/batu masih geometris sederhana.
5. **Structure: 5/5** — 11 file `game/src/` satu-tugas-per-file (`config`, `random`, `daynight`, `world`, `player`, `crafting`, `wolves`, `render`, `input`, `shots`, `main`); outline dossier memuat 12 source file (76.964 byte) beserta deklarasi pertamanya — terverifikasi di `dossier.json` (teks outline 77.806 byte).

## 3. Determinisme `main.ts`

- Run 1: **0,28 dtk**; run 2: **0,24 dtk** — jauh di bawah budget grader 10 dtk.
- `diff -r /tmp/out1 /tmp/out2`: **bersih — dossier.json byte-identik**.
- `dossier.json`: **480.112 byte** (< 1,5 MiB). Struktur terverifikasi: `cover: 0`, 4 image base64 JPEG, teks outline lengkap.
- `game/`: 76.964 byte, 12 source file + `index.html` 860 byte.

## 4. Kit check (`node cli/makefun.mjs check --kit . --repo .`)

- **4 passed:** `competition_open`, `snapshot` (23 file, 457.202 byte, commit `889855f`), `license_osi` (MIT), `entrypoint` (main.ts, node22).
- **1 failed (EXPECTED, bukan cacat entry):** `transcripts_present` — tidak ada transkrip ter-bundle. Ini tugas koordinator/watcher saat bundle + submit, bukan tugas builder/tester.
- **15 skipped, 5 "at submission"** (repo publik, owner, dibuat-setelah-open, commit-ter-push, duplicate) — semuanya urusan watcher saat membuat repo GitHub + push + bundle + submit.

## 5. Sintaks & network

- `node --check` **lolos** untuk semua 11 file `game/src/*.js`.
- `game/index.html`: HTML statis valid, satu `<script type="module" src="./src/main.js">`, tanpa referensi eksternal.
- Grep `game/` (js + html) untuk `http(s)://`, `fetch(`, `XMLHttpRequest`, `WebSocket`: **nol temuan** — tidak ada request network eksternal di kode game. Playtest mengonfirmasi: 0 request eksternal.
- Catatan (bukan cacat): `node --check` pada file `.ts` (`main.ts`, `serve.ts`, `vendor/makefun-game.ts`) melaporkan sintaks `type` — itu wajar karena file TypeScript; ketiganya **berjalan** (main.ts 2× sukses; serve.ts melayani HTTP 200). Pola import-nya identik dengan starter kit untuk grader Node 22.

## 6. Daftar cacat

### KRITIS — tidak ada (0)

### SEDANG — tidak ada (0)

### MINOR
- **MINOR-1 — Ancaman di cover kurang terbaca (K1).** Bukti: di `1-night.jpg` 1280×720, dua serigala sisi adalah siluet abu-abu kecil yang masih bisa dikenali, tetapi Alpha (bermata merah) di bagian atas hampir tak terlihat — hanya gumpalan gelap + dua titik merah (~480,150). Di contact sheet juri (cover max 768×480) Alpha praktis tinggal dua titik merah; ancaman tetap terbaca lewat serigala sisi + titik merah minimap + banner "THE PACK CLOSES IN", tetapi tidak sedramatis klaim builder ("3 serigala mengepung di tepi cahaya"). Perbaikan bernilai tertinggi bila masih ada waktu: cerahkan/besarkan serigala — terutama Alpha — atau geser satu serigala lebih ke dalam lingkaran cahaya. Bukan blocker: elemen ancaman HADIR dan teridentifikasi.
- **MINOR-2 — Klaim BUILD_REPORT soal `3-craft.jpg` tidak akurat.** Laporan menyebut "api unggun menyala" terlihat di shot ini; faktanya panel Crafting menutupi seluruh bagian tengah frame dan tidak ada api unggun yang terlihat. (Checklist "Build a campfire" tercetak dan serigala di tepi kanan memang terlihat.) Ini ketidakakuratan laporan, bukan cacat entry.
- **MINOR-3 — Klaim "ring progres" di `2-day.jpg` tidak terbukti.** Yang terlihat di dekat pemain hanya busur ayunan kuning (animasi swing), bukan ring progres gather yang jelas. Aksi gather tetap terbukti lewat playtest independen (wood 0→10, floater "+2 wood").
- **MINOR-4 — HUD di belakang title screen (`4-start.jpg`).** Vitals/checklist/inventory (semua 0) terlihat di belakang panel EMBERFALL. Disengaja menurut builder (dunia hidup di belakang) dan koheren, tapi sedikit menambah keramaian visual di shot ke-4.
- **MINOR-5 — Sprite pemain kecil; tombak nyaris tak terlihat di cover.** Tombak hanya garis tipis dari pemain; di contact sheet 768×480 kemungkinan hilang. Tidak mengurangi keterbacaan sistem lain.

### Risiko diketahui (bukan cacat terukur — tidak diklasifikasi)
- Keseimbangan (laju drain hunger/warmth, spawn serigala) hanya diuji lewat sim + playtest singkat, bukan satu sesi malam penuh oleh manusia — builder sudah mengungkapkan ini; tester tidak menemukan bukti ketidakseimbangan, juga tidak bisa membuktikannya seimbang.
- Tidak ada shot game-over (3 dari 4 shot adalah gameplay, 1 title) — builder sudah mencatat; bukan persyaratan kriteria juri.
- Panah indikator tepi-layar untuk serigala di luar frame tidak terverifikasi independen (lihat §2.3 K3).

## 7. Verdict

# **LAYAK SUBMIT**

**Alasan:** 0 cacat KRITIS dan 0 cacat SEDANG. Playtest nyata membuktikan game dapat dimainkan end-to-end (title → jalan → gather → crafting) dengan 0 console error dan 0 request eksternal; `main.ts` deterministik byte-identik dalam 0,28 dtk dengan dossier 480.112 byte; semua batas screenshot lolos; kit check 4 passed dengan satu-satunya kegagalan adalah `transcripts_present` yang memang tugas bundle koordinator, bukan cacat entry. Cover adalah momen klimaks sejati (Hari 3 malam, hujan, api, shelter, checklist 6/6, skor 3480) dan semua sistem kriteria juri terlihat di screenshot. Lima temuan MINOR di atas tidak mengubah kelayakan submit; bila ada waktu sebelum cutoff 11:00 WIB, satu-satunya perbaikan yang layak dikejar adalah MINOR-1 (cerahkan/besarkan serigala di cover) — itupun opsional dan WAJIB diikuti re-shoot + re-test sebelum submit.
