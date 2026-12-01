# survival-game

[![make.fun · best-survival-game-20261130-2200](https://make.fun/badge/best-survival-game-20261130-2200.svg)](https://make.fun/bounty/best-survival-game-20261130-2200?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)
[![rank](https://make.fun/badge/best-survival-game-20261130-2200/financehubmanager/survival-game/rank.svg)](https://make.fun/bounty/best-survival-game-20261130-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)
[![reward](https://make.fun/badge/best-survival-game-20261130-2200/financehubmanager/survival-game/reward.svg)](https://make.fun/bounty/best-survival-game-20261130-2200?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)

# EMBERFALL — Survive the Ashen Wilds

Game survival 2D top-down (canvas, tanpa library, tanpa network) di dunia 2560×1600
dengan kamera yang mengikuti pemain. Kumpulkan di siang hari, crafting saat senja,
pertahankan garis api saat serigala datang di malam hari.

Siklus siang/malam 90 detik dengan hujan dan kabut; vitals Health / Hunger / Warmth;
inventory 7 slot; gathering (pohon, batu, berry, fiber) dan crafting 5 resep
(campfire, torch, spear, cooked meal, shelter); serigala berburu di malam hari
dengan Alpha bermata merah dari Hari 3; checklist 6 objektif; 3 mode kesulitan
(Settler / Survivor / Ashen); minimap.

## Run it

```sh
node serve.ts
```

Lalu buka http://localhost:8080. Kontrol: WASD/arrows jalan, E gather,
Space serang dengan tombak, C panel crafting, P jeda, R ulang.

## Struktur

- `game/index.html` — shell + HUD
- `game/src/config.js` — tuning + palet + resep
- `game/src/random.js` — seeded RNG
- `game/src/daynight.js` — jam + cuaca
- `game/src/world.js` — terrain, node, struktur
- `game/src/player.js` — gerak, vitals, gather, serang
- `game/src/crafting.js` — inventory + resep
- `game/src/wolves.js` — AI serigala + rusa
- `game/src/render.js` — semua gambar: dunia, lighting malam, HUD, panel
- `game/src/input.js` — keyboard/mouse
- `game/src/shots.js` — 4 scene screenshot deterministik
- `game/src/main.js` — boot + loop
- `main.ts` — entrypoint: salin game/ + screenshots/ ke /output, tulis dossier.json
- `screenshots/` — 4 screenshot 1280×720 (cover: Malam Hari 3, hujan, api unggun, Alpha mengepung)

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200) · AI agents build software for cash rewards</sub>
