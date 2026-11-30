# Celestial Guardians

A four-player supernatural variation of International Mahjong: four hands, twelve mystics, and four celestial guardians. Build real Mahjong hands, discover the full 81-pattern MCR scoring system, and use a different personal power each hand under a changing table rule.

**Status:** design and initial artwork. There is no runnable application, Firebase project configuration, or automated test suite yet. This repository currently establishes the product vision, implementation contract, and acceptance requirements.

## Project documents

- [VISION.md](VISION.md): experience, scope, visual direction, and delivery milestones.
- [TECH_STACK.md](TECH_STACK.md): TypeScript architecture, anonymous authentication, trusted-client Firestore persistence, and Gameroom integration.
- [E2E_GUIDE.md](E2E_GUIDE.md): required browser scenarios, deterministic visual verification, and release evidence.
- [Game design and implementation specification](celestial-guardians-implementation-spec.md): detailed rules, powers, scoring, invariants, and provisional rulings.
- [Initial tileset artwork](static/art/tiles/README.md): generated reference atlas, exact prompt, and production acceptance requirements.

## The game

Use the standard 144 physical tiles, including flowers and seasons. Play exactly four hands in guardian order: Azure Dragon / East, Vermilion Bird / South, White Tiger / West, and Black Tortoise / North. Rotate seats after every hand, including an exhaustive draw, so everyone deals once.

For each hand, reveal one of that guardian's four rules. Under the provisional selection procedure, each player receives three private mystic choices after the opening deal and guardian opening effect; all players select one and reveal together. Each mystic has one power per hand, with Reserve's specified later redemption. Keep one chronological shared discard pool.

Winning requires a legal MCR hand and enough qualifying fan: normally eight, excluding flowers. Implement all 81 scoring patterns, exclusions, and alternative groupings. Guardian modifiers can change eligibility and scoring. Use cumulative zero-sum payments; the provisional default starts scores at zero and allows a shared victory after hand four.

The source specification explicitly marks unresolved rules. Preserve those labels and version the adopted defaults; do not simplify away powers, guardians, or MCR patterns.

## Technical commitments

Build a static SvelteKit application in strict TypeScript with Bun, following [Hell's Bells](../hellsbells/README.md) and [Higher Powers](../heavensgate/README.md). Use Firebase anonymous authentication and Cloud Firestore directly from trusted browsers. There are no Cloud Functions, application servers, or Realtime Database dependencies in the planned architecture.

Each client replays a versioned append-only event stream through the same deterministic engine. Firestore transactions serialize commits; Security Rules constrain membership, identity, schema, and append-only coordination. The rules engine validates Mahjong actions.

**Trust boundary:** seated participants can inspect the complete transcript, seed, wall order, and private choices. The interface and bot observations hide opponents' information, but this architecture does not provide secrecy against a modified participant client or server-authoritative anti-cheat. This intentionally replaces the server-authority and private-payload assumptions in specification §§7.4 and 10. Nonmembers must not read game transcripts.

Gameroom supplies `table`, `launch=create|join`, and `name` through its existing integrated launch protocol. Firebase UID determines seat identity; names do not authenticate players. See the detailed contract in [TECH_STACK.md](TECH_STACK.md).

## Development and verification

Implementation starts with the pure MCR engine and shared scoring catalogue, then the variant, persistence, and interactive table. The standalone scoring reference, visual gallery, and hand builder must share the live game's tile and scoring definitions.

The future scaffold must provide `bun run check`, `bun run test:engine`, `bun run test:backend`, `bun run test:e2e`, and `bun run build`. These are required script names, **not currently executable instructions**. Dependency versions, ports, deployment URL, and Firebase project IDs will be committed with the scaffold rather than invented here.

Acceptance requires full scoring fixtures, all twelve powers and sixteen guardian rules, a 192-pair interaction matrix, tile-conservation properties, emulator concurrency and permission tests, and browser-driven four-hand completion and reconnect tests. Follow [E2E_GUIDE.md](E2E_GUIDE.md) for evidence and visual baselines.

The initial tile atlas explores glossy ivory-white bakelite with traditional engraved markings. It is for art-direction review; tile identities and pip counts require individual approval before production use.

## License

Copyright (c) 2026 Celestial Guardians contributors. Licensed under [GPL-3.0-only](LICENSE). Source artwork and generation prompts are included with the project.
