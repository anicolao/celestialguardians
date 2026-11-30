# Celestial Guardians

A four-player supernatural variation of International Mahjong: four hands, twelve mystics, and four celestial guardians. Build real Mahjong hands, explore all 81 MCR scoring patterns, and use a personal power beneath a changing sky.

Implemented in strict TypeScript with Svelte 5, SvelteKit and Bun. Online tables use anonymous Firebase Auth and an append-only Firestore transcript, replayed by trusted browsers. There are no Cloud Functions or custom backend servers.

## Review the PR preview

[Play PR #1](https://anicolao.github.io/celestialguardians/pr1/play/) · [Scoring reference](https://anicolao.github.io/celestialguardians/pr1/reference/) · [Hand builder](https://anicolao.github.io/celestialguardians/pr1/builder/)

Each same-repository PR is retained at `https://anicolao.github.io/celestialguardians/pr<number>/`. CI verifies the game, stages the prefixed static build on `gh-pages` without removing other previews, then dispatches the trusted `main` publisher. Preview links appear in the workflow summary and this PR's description. Main builds publish at `/celestialguardians/` after merge.

Online play uses dedicated Firebase project `celestialguardians-anicolao`, with anonymous Auth and Firestore Rules. Public web SDK configuration is versioned; no service-account credentials are included. All previews and production share this game's identity namespace and event paths. Build prefixes never enter database keys.

## Play locally

```sh
bun install --frozen-lockfile
bun run dev
```

Open `http://127.0.0.1:5199/`. Choose **Practice locally** to play with three simple legal-action bots without Firebase. The practice transcript survives reload in the same browser session.

For four independent online seats, install Java 21 or later and run these in separate terminals:

```sh
bun run emulators
bun run dev:emulators
```

The second command starts the app on port 5199. The isolated `demo-celestialguardians` project uses Auth at `127.0.0.1:19299` and Firestore at `127.0.0.1:18299`. Use four browser profiles/contexts for distinct anonymous identities. Create a table and share its eight-character invitation code, or fill empty seats explicitly with practice mystics.

- `/play/`: online lobby, local practice, four-hand table and result ledger.
- `/reference/`: all 81 patterns with search, strategy filters and tested visual examples.
- `/builder/`: shared scorer with melds, winning context and optional guardian modifiers.
- `/gallery/`: all 42 distinct tile faces, representing the 144-tile physical deck.
- `/lab/`: isolated deterministic fixtures using the production table and reducer; no Firebase connection.

## Rules and design

[The implementation specification](celestial-guardians-implementation-spec.md) contains the detailed design. The adopted baseline is the WMO MCR second edition, December 2014; see [scoring provenance](docs/scoring.md).

Play Azure Dragon / East, Vermilion Bird / South, White Tiger / West, then Black Tortoise / North. Each guardian contributes one of four table rules. Seat winds rotate after every hand, including exhaustive draws, so everyone deals once. Each player chooses a mystic from three private offers after seeing the opening hand and active rule. Choices reveal together; powers refresh next hand. Use one chronological shared discard pool.

All twelve powers and sixteen rules are implemented under the specification's **provisional prototype-v1 defaults**. These include expanded same-suit chow claims, Reclamation skipping both draw and discard, exposure history surviving dismantling, no dismantling kongs, Confluence claims on its second discard only, recovered own-turn wins using self-draw settlement, and bounded one-rank Illusion. Preserve the explicit provisional labels when reviewing balance or changing mechanics.

A legal shape alone does not win: reach eight qualifying fan, or twelve under Long Winter. Flowers add to payments but never satisfy that minimum. Cumulative payments are zero-sum; tied leaders share victory after exactly four hands.

## Verification

```sh
bun x playwright install chromium firefox webkit
bun run check
bun run test:engine
bun run test:backend
bun run test:e2e
bun run test:e2e:cross-browser
bun run build
```

Backend and browser commands start/stop isolated emulators; browser commands also start the app. Do not run those suites concurrently because test setup clears their shared demo database. Engine coverage includes all 81 fan, the 192 mystic/guardian activation pairings, all 256 guardian combinations through complete matches, conservation, claim priority, replay, payments and provisional rulings. Retained upstream scoring regressions supplement project-specific expected fixtures. Browser suites distinguish emulator-backed multiplayer acceptance from isolated lab interaction tests.

See [initial validation and coverage boundaries](docs/validation.md) for the recorded checks. See [E2E_GUIDE.md](E2E_GUIDE.md) for strict screenshot comparison, unified step evidence and the 2,000 ms maximum per UI condition. Full-match tests have a larger overall budget for their many bounded actions. [Development notes](docs/development.md) explain pinned tools, ports, visual baselines and nested-prefix static builds. CI uploads browser evidence and a reviewable static build.

## Trust and integration

**Trusted tables:** seated participants can inspect the complete transcript, shuffle seed, hidden hands and private choices. UI, hints and bot observations conceal opponents' information, but this is not server-authoritative anti-cheat or cryptographic secrecy. Firestore Rules protect membership, actor identity, immutable history, receipts, revisions and claim deadlines. The shared client engine validates Mahjong actions. This explicitly replaces the server-authority proposal in the original specification.

A UID identifies a seat; names are display preferences. Clearing browser storage or changing origin/device can lose the anonymous seat. Human-only games do not need the host browser to remain connected. Host-controlled practice bots pause without their controller.

Gameroom's existing integrated protocol is supported: `/play/?table=ABCDEF12&launch=create|join&name=...`. Guests arriving first wait for the exact table. See [the launch contract](docs/gameroom.md). The retained preview uses the dedicated project above. Gameroom catalogue registration remains a separate step; launch URLs already work. Optional Firebase environment overrides are documented in [.env.example](.env.example).

## Project documents and artwork

- [VISION.md](VISION.md): intended experience, scope and visual direction.
- [TECH_STACK.md](TECH_STACK.md): architecture and persistence contract.
- [E2E_GUIDE.md](E2E_GUIDE.md): acceptance requirements and evidence.
- [Glossy bakelite tiles](static/art/tiles/README.md): source atlas, exact prompts and art-direction notes. The game uses semantic tile identities independent of sprite coordinates; artwork remains open to visual review.

The implementation follows the local Hell's Bells, Higher Powers and Gameroom reference projects. Their architectures informed this game; no sibling backend credentials or Realtime Database dependency are included.

## License

Copyright (c) 2026 Celestial Guardians contributors. Licensed under [GPL-3.0-only](LICENSE). Original artwork and generation prompts are included. Vendored MCR scoring code retains Apache-2.0; fonts retain their licenses. See [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).
