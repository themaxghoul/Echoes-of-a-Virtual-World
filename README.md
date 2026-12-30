# Echoes of a Virtual World

## Official game

The real game is the browser world: `cloudflare/` plus `docs/play/`.

Play it now:

- [Cloudflare alpha](https://echoes-world-alpha.echoes-world-free-runtime.workers.dev/)
- [GitHub Pages](https://themaxghoul.github.io/Echoes-of-a-Virtual-World/)
- [Playtest notes](https://themaxghoul.github.io/Echoes-of-a-Virtual-World/support/)

**First playable goal:** join, gather, build a shelter, talk to Mira, Oren, and Sol, then leave and return to the same world.

This public alpha is a small shared sandbox. Expect bugs. Credits have no cash value. There is no password recovery yet.

Read [GAME_DIRECTION.md](GAME_DIRECTION.md) for the product boundary, [AGENTS.md](AGENTS.md) before asking an AI to change code, and [docs/HANDOFF.md](docs/HANDOFF.md) for how the live world is run.

## Frozen older stacks

These remain in the repository so history, CI, and old downloads are not broken. They are frozen. Do not extend them.

- Python `alpha/` self-host server
- The large `backend/` plus React/Mongo prototype
- The Windows desktop build
- Unity work, including the separate [EoaVW-FG](https://github.com/themaxghoul/EoaVW-FG) repository

Those older builds do not share accounts, saves, or world state with the browser alpha.

## Longer-term vision

Echoes of Virtuality is meant to become a living virtual society: persistent places, remembered conversations, and people and AI residents shaping the world together. That vision is larger than the current alpha. New work should strengthen the browser world's first playable loop before adding more clients or economies.

## Financial safety

The live game uses experimental credits with no cash value. Real deposits, withdrawals, conversions, wallets, and earnings providers are not part of the official game.

## License

MIT. See [LICENSE](LICENSE).
