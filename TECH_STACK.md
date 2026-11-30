# Technical approach

**Status:** implemented prototype-v1, November 30, 2026. This document records the architecture contract. [README.md](README.md) and [development notes](docs/development.md) contain executable commands and current configuration; [scoring notes](docs/scoring.md) identify the pinned baseline and upstream changes. Retained PR previews use the dedicated Firebase project and trusted Pages publisher documented below.

## Platform and reference projects

| Layer          | Choice                                                       | Purpose                                                       |
| -------------- | ------------------------------------------------------------ | ------------------------------------------------------------- |
| Language       | Strict TypeScript                                            | Shared typed commands, state, catalogue, and observations     |
| UI             | Svelte 5, SvelteKit, Vite                                    | Reactive table, scoring tools, reusable tile components       |
| Delivery       | SvelteKit static adapter                                     | Static hosting with configurable repository/PR base paths     |
| Tooling        | Bun and committed lockfile                                   | Package management, scripts, fast engine tests                |
| Identity       | Firebase Authentication, anonymous provider                  | Stable browser-local UID without registration                 |
| Persistence    | Cloud Firestore modular Web SDK                              | Transactions, ordered transcript, realtime listeners          |
| Permissions    | Firestore Security Rules                                     | Authenticated membership and append-only protocol constraints |
| Verification   | Bun test, rules-unit-testing, Firebase emulators, Playwright | Engine, backend, browser, and visual verification             |
| Art processing | Sharp in build scripts                                       | Lossless sources, reviewed crops, web derivatives             |

The committed package manifest and Bun lockfile pin the sibling toolchain family; do not assume their installed versions are the latest. Provision a separate Firebase project for Celestial Guardians. Reuse neither sibling credentials nor game collections. Firebase client configuration is public configuration; service-account keys never belong in this repository or browser bundle.

Reference implementation details were inspected locally:

- [Hell's Bells architecture](https://github.com/anicolao/hellsbells/blob/main/docs/architecture.md), [repository](https://github.com/anicolao/hellsbells/blob/main/src/lib/backend/repository.ts), and [launch parser](https://github.com/anicolao/hellsbells/blob/main/src/lib/backend/launch.ts): deterministic peer replay, revisions, anonymous identities, invitations, and trusted-table limitations.
- [Higher Powers](https://github.com/anicolao/higherpowers/blob/main/README.md) and its [tile component](https://github.com/anicolao/higherpowers/blob/main/src/lib/components/Tile.svelte): shared components, responsive tabletop interactions, and visual review. Its Realtime Database live-draft layer is not required here; uncommitted Mahjong selections stay local.
- [Gameroom launch builder](https://github.com/anicolao/gameroom/blob/main/src/lib/launch.ts) and [catalogue parser](https://github.com/anicolao/gameroom/blob/main/src/lib/catalog.ts): the actual integrated launch contract.

## Authority and information model

The application has no Cloud Functions, custom server, or trusted runtime referee. Every participant browser reconstructs the same complete state and validates commands with the same engine. Firestore orders committed events. Security Rules enforce the persistence protocol, not the complete 81-pattern evaluator or every power interaction.

This is an explicit replacement for specification §7.4's server-authority and private-payload requirements and §10's authoritative-server suggestion. Seated participants can inspect wall order, shuffle seed, hands, mystic offers, searches, reserves, and unrevealed responses. A modified client can cheat or append a schema-valid illegal command; honest clients must stop with an actionable replay error rather than silently repair history. Member-only reads protect against outsiders, not other participants. Rules grant access to documents; do not put supposedly secret fields in a participant-readable document and claim field-level secrecy. See [Firebase Rules behavior](https://firebase.google.com/docs/rules/rules-behavior).

Use a dedicated `PlayerView` projection for UI rendering, accessibility text, hints, and bot decisions. Conceal opponents' private choices there. Keep complete replay state out of component props, DOM attributes, public debug panels, and console logging. Projection tests establish honest UI behavior; they cannot establish confidentiality of the participant's network payloads. Live replay tools use projected views; full transcript export must be explicitly identified as revealing the entire game.

## Deterministic engine and scoring

Separate modules by responsibility:

```text
src/lib/engine/       physical tiles, RNG, phases, commands, reducer, invariants
src/lib/scoring/      81-pattern catalogue, group search, exclusions, settlement
src/lib/variant/      mystics, guardians, versioned provisional rulings
src/lib/observations/ player views, hints and bot-visible observations
src/lib/backend/      auth, launch parser, Firestore repository, event codec
src/lib/components/   shared Tile, Table, power overlays, scoring inspector
src/routes/           home, play, reference, hand builder, gallery, local labs
tests/engine/         fixtures, properties, simulations, replay compatibility
tests/backend/        auth/rules emulator and repository concurrency tests
tests/e2e/            browser scenarios, generated evidence, visual baselines
```

Use discriminated unions for phases and commands, immutable transitions, stable physical tile IDs, and separate real tile identity from Illusion's virtual scoring rank. Represent all 144 tiles in exactly one zone, including temporary buffers. Derive effective hand size independently of kong physical size and reserve contents. Assert conservation and phase-specific counts after every transition.

Expose pure `legalActions`, `validateCommand`, `applyEvent`, `projectForPlayer`, and `scoreHand` functions. The reducer has no Firebase, browser, wall-clock, or ambient random dependency. Version the PRNG algorithm and record the seed; testing uses explicit seeds. Normal play can obtain seed entropy from browser cryptographic randomness, without claiming a participant-proof shuffle.

Use explicit opening, selection, pre-draw, draw, power-resolution, post-draw, claim, scoring, readiness, and finished phases. Ordinary action provenance distinguishes normal draws, replacements, recovered tiles, and power actions. Guardian enhancements apply only to ordinary actions; restrictions and score modifiers remain binding. Never resolve powers through recursive generic draw/claim handlers.

Pin one MCR edition before coding scoring, starting from the references in specification §3. Record edition, source URL, and page citations with fixtures. Store all 81 fan definitions, values, tags, prerequisites, exclusions, and examples as typed data. Enumerate legal groupings and compatible awards; independently matching patterns cannot simply be summed. Separate qualifying points, flowers, guardian additions, scoring circumstances, and settlement method. Return an explainable score object. Validate reference examples against independently checked expected awards, including ambiguous decompositions and negative fixtures.

Settlement follows specification §8: self draw costs each loser `S + 8`; discard win costs the discarder `S + 8` and the other two players `8` each. Flower points enter S but do not satisfy the qualifying threshold. All score deltas sum to zero.

Version a `prototype-v1` rules profile containing every provisional default in specification §12, plus the flower, short-wall, dealer-opening, exposure-history, and guardian timing defaults in §§5–7. Every event identifies the effective engine/rules profile through immutable game metadata. Schema version 1 and prototype-v1 jointly pin this initial engine interpretation. Changing a default creates a new profile rather than changing an old replay.

## Firestore persistence contract

Proposed collections:

| Path                                        | Contents and access                                                                                                                                     |
| ------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `games/{table}`                             | Minimal authenticated invitation/lobby metadata: owner UID, members, four-seat capacity, bot controllers, phase, revision, schema/engine/rules versions |
| `games/{table}/events/{sequence}`           | Immutable bounded event documents; readable only by seated members                                                                                      |
| `games/{table}/commandReceipts/{commandId}` | Immutable command ID to sequence receipt for retry deduplication; same membership boundary                                                              |

Allow authenticated direct `get` on minimal lobby metadata to support invitation joins; deny collection listing. No private game data goes in that metadata. Only a valid join transaction can add its own UID to a nonfull lobby. Freeze human seating after start. Do not expose spectator transcript access in the first release. Persist the seed in the member-only start event.

An event envelope contains schema version, integer sequence, unique command ID, authenticated actor UID (or an explicitly controlled bot seat), typed command, phase/window context, and server commit timestamp. Query by numeric sequence; document-ID lexical ordering must not turn `10` into a predecessor of `2`. Bound field lengths, allowed keys, collections, and command payload sizes. Keep the stream split into event documents rather than growing a single transcript array.

For each command:

1. Generate a stable command ID outside the transaction. Reuse it on uncertain retries.
2. Read the room, receipt, and missing history before performing any write. If the receipt exists, return its committed outcome.
3. Reconstruct and validate against the current revision and rules version. A changed phase/window rejects an obsolete action. Independent responses and lobby joins may revalidate against a refreshed revision; do not blindly replay tile moves after conflicts.
4. Atomically create event `revision + 1`, create its receipt, and update metadata to the next revision. Do not change UI state, draw fresh randomness, or perform external side effects inside the retryable callback.
5. Render the listener-confirmed result and deduplicate by command ID/sequence. Pending selections are local and remain distinct from committed state.

[Firestore transactions](https://firebase.google.com/docs/firestore/manage-data/transactions) can retry on contention and fail offline. The UI must show reconnecting/read-only state and must not announce an offline move as committed. On reload, restore auth, load metadata, replay the ordered stream, then subscribe without gaps. Cache data only as a verified prefix; never trust a client snapshot over the transcript. Listener duplication, reordered delivery, stale caches, retry-after-ack-loss, and two tabs sharing one UID require explicit tests.

Rules must deny event/receipt mutation or deletion, outsider history reads, actor spoofing, unauthorized bot control, capacity overflow, changed owner/version, sequence gaps, and room updates without their paired event and receipt. Use `getAfter` to verify atomic linkage. Adapt sibling patterns rather than copying their rules wholesale: the inspected Hell's Bells rules currently permit signed-in transcript reads, which is broader than this project's planned membership policy. The complete reducer remains a client trust obligation.

No routine gameplay requires Admin SDK access. Retention/export/administrative cleanup is a separate future operator task, not an implicit Cloud Function. Unknown schema, incompatible engine version, a missing sequence, or an invalid transition yields a visible error preserving history.

## Simultaneous decisions and claim windows

Claims target an immutable window ID and latest discard ID. Gather one response per eligible seat, showing only that player's response in the UI. Resolve after every required response or a recorded deadline, applying win priority, guardian rules, and deterministic seat-order ties. Never award a tile to the first network arrival. Simultaneous mystic selections and Passing Flame follow the same phase-bound response approach.

For a timed window, record its server-stamped opening event and the chosen duration. Allow any seated connected client to submit the single idempotent close command. Security Rules use `request.time` and the recorded opening timestamp to reject early closure and late responses; the transaction revision selects the unique accepted result in a boundary race. The engine consumes recorded closure/default-pass events, not its own clock, during replay. Fixed-duration deadlines and late-response semantics must be tested at the boundary. If nobody is connected, no background actor advances the game; the next connected participant closes an expired window. Selection timeout defaults must be deterministic, recorded, and agreed in the rules profile before enabling them.

Private decisions are visually simultaneous under the trust model; their transcript contents are inspectable by other members. Stronger secrecy would require a separate protocol and is outside this release.

## Authentication and Gameroom

Wait for Firebase auth initialization and reuse an existing UID before calling anonymous sign-in. Persist auth in the browser and show clear errors if storage or auth is unavailable. Reloading in the same profile preserves seat identity; clearing storage, private browsing, changing origin, or another device may create a new identity. Do not silently reclaim a seat by display name. Anonymous provider setup follows [Firebase's Web guide](https://firebase.google.com/docs/auth/web/anonymous-auth).

Accept `/play/?table=XXXXXXXX&launch=create|join&name=...` relative to the configured deployment base. Validate an eight-character hexadecimal table code, normalize case, require a recognized launch mode, trim/bound display names, and render names as text. A Gameroom UID is not an authentication credential in this game's Firebase project.

- `create` creates the exact requested code with four-seat capacity. If the same UID already created it, resume idempotently. An occupied code owned by someone else is a visible collision; never overwrite it.
- `join` waits for that exact table if the guest arrives first. Joining is transactional; simultaneous guests must retain distinct seats. A full or started table rejects a new identity. Repeated launch for the same UID resumes the existing seat.
- `name` is a display preference. Duplicate names do not merge players.
- `returnTo` is optional. It need not trigger navigation. If a return control is implemented, allow only explicit trusted HTTP(S) destinations; never auto-redirect an arbitrary supplied URL.
- Direct create/join remains available without Gameroom. Start requires four actual seats, with any bot fill chosen explicitly.

The future Applications catalogue entry uses `Title: Celestial Guardians`, `GameroomEnabled: integrated`, an absolute HTTPS `WebURL` to the deployed `/play/` route, and a deployed cover `Icon`. Follow the siblings' `Hidden: true` convention for a browser-only launcher entry, while recognizing Gameroom's inspected parser itself does not filter on that field. Existing catalogue support needs no Gameroom protocol change.

Prepare a separate dry-run/apply registration script with duplicate detection, backup, field preservation, and update-time preconditions. The implementation provisions the dedicated backend and publishes retained previews; catalogue registration remains separate. Production and PR previews should share one game's Firebase namespace and schema-compatible transcript paths; base paths belong to asset URLs, never database paths. A different preview origin can have a different auth identity and must not promise automatic seat continuity.

## Art, interaction, and performance

Build one typed Tile component for the table, gallery, reference, scoring examples, and hand builder. Tile type is semantic data; art filenames and sprite coordinates must never determine game rules. Preserve alpha and aspect ratio. Keep source PNGs and exact generation prompts; use a checked manifest for derivatives, face mapping, crop bounds, and hashes. A 42-face atlas does not encode 144 separate physical identities.

Review every face at small sizes before approving production crops. Use descriptive accessible names, optional rank/suit assistance, keyboard tile selection, and touch-friendly alternatives to dragging. Ensure score/power overlays fit phone screens. Animation follows committed events and can be skipped without affecting engine timing; honor reduced-motion preferences.

The static site must work under both root and nested PR paths, including direct route loads, refreshed invitations, assets, and reference links. Avoid rebuilding Firebase connections during Svelte renders. Unsubscribe listeners on navigation. Use Web Workers for expensive optional hints if profiling justifies them, passing only player observations. Bots choose from legal actions with the same observation boundary; begin with simple deterministic policies.

## Verification and delivery contract

Implemented verification and development scripts: `check`, `test:engine`, `test:backend`, `test:e2e`, `build`, `dev`, `emulators`, and `dev:emulators`. Development ports, the `demo-celestialguardians` project ID, emulator-only configuration and pinned browser versions are committed; `bun run test:e2e` starts the complete E2E stack. Tests must fail closed if accidentally pointed at production.

Engine tests cover every fan with independent expected fixtures, exclusions, all powers/rules, the 192-pair matrix, all 256 guardian combinations in generated match coverage, conservation, short walls, provenance, deterministic replay, and zero-sum settlement. Property tests record seeds and shrink failures to reproducible command sequences. Backend tests enforce permission and race contracts. [E2E_GUIDE.md](E2E_GUIDE.md) specifies browser acceptance, screenshot evidence, and failure artifacts.

CI gates changes with type checking, engine and emulator suites, Chromium functional/visual E2E, and a static production build under a nested base path. WebKit and Firefox functional coverage is required before release. Never report the application as tested merely because this design and its Markdown links were checked.

## Retained previews and shared backend

Follow the sibling projects' deployment convention: same-repository PRs are verified and staged at `/celestialguardians/pr<number>/` on the retained `gh-pages` branch; a trusted workflow on `main` publishes the combined Pages site. Other previews survive each deployment. Main publishes at `/celestialguardians/` after merge. Forks cannot stage or deploy. CI checks direct routes and assets against the actual selected prefix.

Public Firebase configuration is committed for dedicated project `celestialguardians-anicolao`. Anonymous Auth and the checked-in Firestore Rules are deployed there. Production and previews share that project's identity namespace and immutable event paths; no deployment prefix enters database keys. Emulator suites remain isolated in `demo-celestialguardians`.
