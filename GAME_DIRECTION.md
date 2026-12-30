# Game direction

This is the official game: the browser world in `cloudflare/` plus the client in `docs/play/`.

Play it here:

- https://echoes-world-alpha.echoes-world-free-runtime.workers.dev/
- https://themaxghoul.github.io/Echoes-of-a-Virtual-World/

## First playable goal

A new player can join, gather, build a shelter, talk to Mira, Oren, and Sol, then leave and return to the same world.

The current loop is: build by day, survive the night, and the night learns you. See [docs/NIGHT_SYSTEM.md](docs/NIGHT_SYSTEM.md).

## Frozen work

These older stacks stay in the repository for history. They are frozen. Future AI agents must not extend them:

- Python `alpha/` self-host server
- The large `backend/` plus React/Mongo prototype
- The Windows desktop build in `frontend/`
- The Unity project in the separate `EoaVW-FG` repository

Do not move those folders. Continuous integration, GitHub Pages, and the live Cloudflare deploy still depend on the current paths.

Read [AGENTS.md](AGENTS.md) before changing code.
