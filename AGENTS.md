# Guidance for AI agents

Work only on the official browser world:

- `cloudflare/` — authoritative world, accounts, crafting, trade, Samaritans
- `docs/play/` — browser client published by GitHub Pages
- `docs/HANDOFF.md` and `GAME_DIRECTION.md` — how the live game is run

The first playable goal is: join, gather, build a shelter, talk to Mira/Oren/Sol, leave, and return to the same world.

The current loop is: build by day, survive the night, and the night learns you. Read [docs/NIGHT_SYSTEM.md](docs/NIGHT_SYSTEM.md) before changing shades, scoring, or the day/night clock. Add a new night strategy as one module in `cloudflare/src/night/strategies.js`.

## Do not extend frozen stacks

Leave these in place, and do not add features to them:

- `alpha/`
- `backend/`
- `frontend/`
- Windows desktop packaging and Alpha 36 playtest services
- Unity work, including the separate `EoaVW-FG` repository

Do not move or delete those folders. CI, Docker, GitHub Pages, and the live game still use the current layout.

## Safety

- Never commit passwords, tokens, `.env` files, or player databases.
- Keep real-money, BTC, payout, and cash-value features disabled.
- Prefer small changes to the browser world over new parallel game stacks.
