# BUILD REPORT — EMBERFALL: Survive the Ashen Wilds

- **Bounty:** Make the best survival game — `best-survival-game-20261130-2200` ($100, 50 paid places)
- **Account:** make.fun @budi-hertanto (build only — no submit, no GitHub repo, no push by this builder)
- **Repo lokal:** `~/workspace/makefun/survival-game/` — commit `cf7f7d6`
- **Kit:** `~/workspace/makefun/survival-game-kit/` (tarball lengkap, 17.108.260 byte, terverifikasi)
- **Selesai:** 1 Des 2026 ~07:40 WIB (bounty buka 05:00 WIB; R1 cutoff 11:00 WIB)

## Apa yang dibangun

Game survival 2D top-down (canvas, tanpa library, tanpa network) di dunia 2560×1600
dengan kamera yang mengikuti pemain. Kumpulkan di siang hari, crafting saat senja,
pertahankan garis api saat serigala datang di malam hari.

**Sistem (semua terlihat di screenshot, sesuai kriteria juri):**
- **Siang/malam + cuaca:** siklus hari 90 detik (fajar–siang–senja–malam), hujan dan kabut
  yang datang-pergi; malam menggelapkan dunia dengan cahaya api/obor sebagai satu-satunya
  tanah aman; hujan menguras Warmth.
- **Vitals:** Health / Hunger / Warmth (tiga bar HUD kiri atas); lapar → damage,
  kedinginan → damage; shelter meregenerasi health bila hangat.
- **Inventory 7 slot:** Wood, Stone, Fiber, Berry, Cooked Meal, Torch, Spear — dengan jumlah.
- **Gathering:** pohon (wood), batu (stone), semak berry, rumput (fiber); tiap node butuh
  beberapa hit lalu regrow; ring progres + floater "+2 wood" saat pickup.
- **Crafting (5 resep, panel C):** Campfire (5 wood + 3 stone, cahaya + hangat + serigala
  menjauh), Torch (cahaya bawaan), Spear (serang dengan Space), Cooked Meal (butuh api
  di dekat, +35 hunger +10 health), Shelter (heal + hangat). Setiap resep membelanjakan
  satu resource untuk menyelamatkan dari bahaya lain (kriteria #2).
- **Ancaman:** serigala abu-abu berburu di malam hari (makin banyak tiap hari), Alpha
  bermata merah dari Hari 3; rusa ambient yang kabur; serigala takut cahaya api dan
  mundur saat dipukul tombak; indikator panah merah di tepi layar untuk serigala di luar
  frame (kamera menunjukkan bahaya sebelum tiba, kriteria #3).
- **Checklist objektif (6):** Gather 8 wood / Build a campfire / Craft a spear / Cook a
  meal / Survive Night 1 / Reach Day 3 — terlihat di HUD kiri.
- **3 mode kesulitan di title screen:** Settler / Survivor / Ashen (hunger, jumlah
  serigala, damage).
- **Minimap** (kanan atas): pemain, api unggun, shelter, dan titik merah serigala.
- **Skor:** (hari−1)×1000 + gather×5 + craft×50 + bunuh serigala×25; best di localStorage.

**Struktur source (kriteria #5 — satu tugas per file, dinamai sesuai fungsinya):**
`config.js` (tuning+palette+resep), `random.js` (seeded RNG), `daynight.js` (jam+cuaca),
`world.js` (terrain, node, struktur), `player.js` (gerak, vitals, gather, serang),
`crafting.js` (inventory+resep), `wolves.js` (AI serigala+rusa), `render.js` (semua
gambar: dunia, lighting malam, HUD, panel), `input.js` (keyboard/mouse), `shots.js`
(4 scene screenshot), `main.js` (boot+loop). `main.ts`/`serve.ts` ditulis sendiri;
`vendor/makefun-game.ts` + `LICENSE` dari starter kit, tidak diubah.

## Screenshot (cover = momen klimaks, bukan frame awal)

1. **`1-night.jpg` (cover):** Malam Hari 3, hujan, api unggun menyala, shelter berdiri,
   pemain bertombak, 3 serigala (termasuk Alpha) mengepung di tepi cahaya api, checklist
   6/6 tercetak, skor 3480, banner "NIGHT 3 — THE PACK CLOSES IN".
2. **`2-day.jpg`:** Siang Hari 1, pemain menebang pohon (ring progres terlihat), rusa,
   semak berry, inventory terisi.
3. **`3-craft.jpg`:** Senja, panel Crafting terbuka (5 resep + status READY/Need),
   api unggun menyala, serigala di tepi hutan.
4. **`4-start.jpg`:** Title screen EMBERFALL + 3 mode kesulitan (Survivor terpilih).

Semua 1280×720 JPEG, 56–93 KB (batas: ≤256 KiB, sisi panjang ≤1280, sisi pendek ≥480).

## Hasil verifikasi

- **Playtest headless (CDP + Chromium, input nyata):** title → Space mulai → jalan →
  tahan E gather (wood 0→10, skor 0→50, objektif "Gather 8 wood" tercetak) → C buka
  panel Crafting (blocker "Need 3 stone" dst. benar). **0 console error, 0 request
  eksternal, 13 request lokal.**
- **Simulasi modul headless (Node, 100 detik sim):** crafting campfire/meal/spear lolos
  (blocker null bila syarat terpenuhi); gather 40 dtk → wood 64, stone 42, berry 18;
  malam → serigala spawn dan dibunuh tombak (skor +75 = 3 kill); wolfKills kini
  terlacak di `player.state.kills` → `world.state.wolfKills` (bug awal: kill tidak
  masuk hitungan, sudah diperbaiki).
- **Bug yang ditemukan & diperbaiki saat build:** (1) `ACTION_ATTACK` tidak di-import
  di main.js → 99 console error di playtest pertama; (2) kamera shot tidak snap
  (lerp 12% × 2 frame) → api/serigala di luar frame; (3) label "0/3" pada node yang
  sudah ditebang; (4) malam terlalu gelap (darkness 0,85 → 0,72, radius cahaya api
  260→330).
- **main.ts:** 2 run → dossier **byte-identik** (`diff -r` bersih), dossier.json
  480.112 byte (< 1,5 MiB), game/ 96 KB. Runtime main.ts **0,29 detik** (jauh di bawah
  budget grader 10 detik — pelajaran SakuRumah).
- **Kit check (`makefun check --kit . --repo .`):** 4 passed (competition_open,
  snapshot 22 file 449.618 byte, license_osi MIT, entrypoint main.ts node22),
  1 failed (**transcripts_present — wajar: bundle transkrip adalah tugas watcher/
  top-level agent, bukan builder**), 5 item "at submission" (repo publik/owner/
  dibuat-setelah-open/commit-ter-push/duplicate — semuanya urusan watcher saat
  membuat repo GitHub + push + bundle + submit).
- Semua file `.js` lolos `node --check`; tidak ada aset berlisensi (semua gambar
  digambar prosedural di canvas); tidak ada kode entry lain yang disalin.

## Self-assessment per kriteria juri (skala 1–5)

1. **Complete survival game (paling menentukan): 4/5** — karakter + siang/malam +
   health/hunger + inventory + gather + build + ancaman semua TERLIHAT di cover.
   Kurang: tidak ada shot game-over (3 dari 4 shot adalah play; shot ke-4 title).
2. **Fun and depth: 4/5** — gather→craft→bahaya, ritme siang/malam, trade-off
   resource (kayu untuk api vs tombak vs shelter; berry mentah vs dimasak).
3. **Feel and polish: 3/5** — input responsif, pickup/floater instan, kamera +
   indikator tepi layar; belum ada efek suara (juri tidak mendengar) dan screen
   shake hanya saat kena gigit.
4. **Look and originality: 4/5** — dunia + cuaca + cahaya api + HUD satu gaya;
   serigala/rusa/pemain bisa dibedakan; orisinal (bukan tiruan game komersial).
   Kelemahan: bentuk pohon/batu masih geometris sederhana.
5. **Structure: 5/5** — 11 file src satu-tugas-per-file, nama fungsi sesuai tugas;
   outline dossier memuat semua file + deklarasi pertamanya.

## Risiko yang diketahui (untuk tester)

- Keseimbangan belum di-tune dari permainan manusia penuh: laju drain hunger/warmth
  dan spawn serigala baru diuji lewat sim + playtest singkat, bukan satu malam penuh.
- Serigala di siang hari "meleleh" (despawn perlahan) — perilaku ini by-design tapi
  belum terlihat oleh pemain.
- Shot `4-start` menampilkan HUD (vitals/checklist) di belakang panel title — disengaja
  (dunia hidup di belakang), tapi tester boleh menilai apakah mengganggu.
- `main.ts --check` dengan `--experimental-strip-types` mengeluhkan `type` import —
  tidak relevan: main.ts sudah berjalan 2× (Node 24) dan sintaks import-nya identik
  dengan starter kit yang berjalan di Node 22 grader.
- Transkrip belum di-bundle (tugas watcher); repo GitHub belum dibuat (tugas watcher).
