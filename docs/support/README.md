# Public Support and Playtest Page

The page in `docs/support/index.html` is served through the repository's existing GitHub Pages workflow at `/support/`. The same deployment publishes the official browser alpha at the site root.

## Enable publishing

In the repository's **Settings → Pages**, set the build and deployment source to **GitHub Actions**. The workflow `.github/workflows/pages.yml` deploys `docs/play/` at the site root and `docs/support/` at `/support/` from the protected `main` branch. The expected support URL is `https://themaxghoul.github.io/Echoes-of-a-Virtual-World/support/`; the official browser alpha remains at `https://themaxghoul.github.io/Echoes-of-a-Virtual-World/`.

The live Cloudflare world is `https://echoes-world-alpha.echoes-world-free-runtime.workers.dev/`.

The page is informational and community-supported. It deliberately has no payment form: the GitHub Sponsors profile/payout destination is not active in this project setup, and CU remains non-spendable accounting. Do not add an external checkout until the owner has a verified payout destination and has reviewed the legal, tax, privacy, and fraud controls.

## Frozen older builds

Windows desktop, Python self-host, React/Mongo, and Unity stacks are frozen. They do not share accounts, saves, or world state with the browser alpha. Do not present those older packages as the current playable game.
