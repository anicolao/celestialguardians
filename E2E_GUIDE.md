# Celestial Guardians E2E testing guide

**Status:** implemented testing infrastructure and ongoing release contract. The application, unified helper and runners exist. Emulator-backed multiplayer scenarios cover joining and complete matches; `/lab/` scenarios separately exercise production power controls with deterministic local fixtures. The full matrix below remains the acceptance standard for extending coverage.

Adapted from [the food project's E2E guide](https://github.com/anicolao/food/blob/main/E2E_GUIDE.md). Preserve its unified step API, deterministic runs, strict visual comparison, condition-based waits, and 2,000 ms maximum per condition. Customize the scenarios and evidence for four-seat Mahjong, anonymous identities, the trusted-client model, and Firestore concurrency.

## What E2E establishes

Playwright tests establish that players can complete real interactions in the shipped application. Run against the Firebase Authentication and Firestore emulators through the real Web SDK and Security Rules. Browser acceptance is the source of truth for user-visible behavior; independent engine and rules tests remain necessary to establish scoring and persistence correctness.

Do not mock Firebase in the multiplayer acceptance suite, invoke the reducer to perform player moves, or seed a finished game and label it full-match coverage. Deterministic preloaded transcripts are allowed for focused edge-case scenarios if replay uses the normal repository and every subsequent interaction uses production UI controls. Clearly label those fixtures in the scenario README. Full-match acceptance starts in the lobby and plays all four hands.

Run with a `demo-` Firebase project and explicit emulator endpoints. The runner must reject production project IDs and hosts, start isolated emulators and the app, verify readiness, and tear them down. Four humans use four independent browser contexts with separate auth/storage. Two tabs in one context deliberately test a shared UID. Isolate scenario table codes and database state across workers; a global emulator reset must never race another running scenario.

## Deterministic visual verification

Enforce **zero changed pixels** for canonical baseline images: `maxDiffPixels: 0`, `threshold: 0`, and zero allowed difference ratio. Software rendering alone cannot ensure identical results across operating systems. Pin the canonical CI OS/container image, browser build, fonts, viewport, device scale, locale, timezone, and assets. Use Chromium with reviewed software-rendering flags such as `--disable-gpu` and `--font-render-hinting=none`. Reproduce baselines in that same environment. Playwright documents environment-dependent rendering in its [visual comparison guide](https://playwright.dev/docs/test-snapshots).

Use fixed engine seeds, test names, table codes, deterministic fixture time, and explicit clock control. Await loaded fonts, decoded images, confirmed Firestore revision, and completed presentation before capture. Pause animation at a defined frame or finish it through the supported presentation controls. Engine state must not depend on animation duration. Countdown displays use a controlled clock or a specifically documented capture mode; do not mask tile faces, scores, claims, or power choices to make snapshots pass.

Canonical viewports: desktop 1440×900, portrait phone 390×844, and landscape phone 844×390, each with explicit scale settings. Add a narrow-screen case if the chosen layout supports smaller phones. Chromium owns the canonical pixel baselines; WebKit and Firefox run functional/layout coverage with separately reviewed baselines if pixel tests are added. Do not compare screenshots across different renderers or platforms as if they were identical.

Snapshot updates require visual review of before, after, and diff, an explanation of the intended change, and regenerated scenario documentation. CI never auto-accepts new baselines. Unexpected changes fail even when assertions pass.

## Scenario structure and unified steps

```text
tests/e2e/
  helpers/
    test-step-helper.ts
    four-seat-fixture.ts
  001-anonymous-lobby/
    001-anonymous-lobby.spec.ts
    README.md
    screenshots/<project>/000-initial-lobby.png
  002-gameroom-launch/
    ...
```

Each scenario has one directory, a descriptive spec, generated README, and committed baseline images. Runtime traces, actual images, diffs, console logs, and network failures belong in ignored test-result artifacts, uploaded by CI.

`TestStepHelper` implements a single API that owns numbered filenames, verification execution, screenshot comparison, attachments, and documentation. Never maintain filenames or counters manually. Register metadata once; each step records its description and verifications, waits for their real conditions, compares its screenshot, then records the result. `generateDocs()` produces the README from those same steps, including actual pass/fail status. Failure documentation must never describe a failed assertion as verified.

The implemented helper supports this usage:

```typescript
import { test, expect } from '@playwright/test';
import { TestStepHelper } from '../helpers/test-step-helper';

test('anonymous player opens a four-seat lobby', async ({ page }, testInfo) => {
  const tester = new TestStepHelper(page, testInfo);
  tester.setMetadata('Anonymous lobby', 'Create a table without account setup.');
  try {
    await page.goto('/play/');
    await page.getByLabel('Your name').fill('Azure');
    await page.getByRole('button', { name: 'Create table', exact: true }).click();
    await tester.step('initial-lobby', {
      description: 'The creator occupies one of four seats.',
      verifications: [
        {
          spec: 'Lobby shows one seated player',
          check: async () => {
            await expect(page.getByTestId('seat-count')).toHaveText('1 / 4');
          },
        },
        {
          spec: 'Deal is unavailable before all four seats are filled',
          check: async () => {
            await expect(page.getByRole('button', { name: 'Deal', exact: true }))
              .toBeDisabled();
          },
        },
      ],
    });
  } finally {
    tester.generateDocs();
  }
});
```

Generated READMEs include scenario purpose, rules profile, seed/fixture, prerequisites, actions, expectations, numbered screenshots, viewport/browser, and test result. Retain failure evidence separately from reviewed baseline documentation; failed runs must not overwrite committed passing evidence. Keep run-specific timestamps and random temp paths out of committed deterministic output.

## Synchronization and timeouts

- Maximum timeout for any individual UI condition, assertion, or action is **2,000 ms**. Configure Playwright accordingly. A complete match may have a larger overall test budget because it contains many bounded steps; record that budget in the spec.
- Never use `waitForTimeout`, arbitrary sleep, fixed network delays, or broad `networkidle` waits with Firestore's long-lived connections. Await visible phase/revision, enabled controls, decoded art, or another specific condition.
- Use accessible role/label selectors for play. Use stable test IDs for phase/revision and geometry where no accessible equivalent exists. Never locate tiles by generated image pixel coordinates.
- Control the browser clock to exercise deadline transitions and animations; coordinate all participant contexts. Emulator `request.time` is real server time, so browser clock changes cannot accelerate Rules deadlines. Provide a short emulator-only claim-duration configuration, test early close rejection, and wait on the actual accepted close event within 2,000 ms. Test deeper clock/race boundaries separately in the backend suite. Test configuration must not change claim priority or rules interpretation.
- Do not inflate a condition timeout to hide emulator contention or slow UI. Improve isolation/readiness or file a performance defect. Retry may collect diagnostics, but a flaky rerun is not clean release evidence.

## Required scenario matrix

| Scenario | Required interactions and assertions |
| --- | --- |
| Anonymous lobby | No registration; create/join four distinct UIDs; duplicate names remain separate; full-table rejection; reload reclaims only the same UID; lost storage gets no name-based seat takeover |
| Gameroom | Use the actual launch URL builder or a contract fixture checked against `../gameroom/src/lib/launch.ts`; create exact code; guests arrive before host; concurrent arrivals; repeat launches; collision, invalid parameters, and started/full-table errors; preserve nested base paths |
| Opening and selection | Guardian visible before selection; opening effects before mystic choices; three unique offers each; own choices only in UI; simultaneous reveal; East opens without an extra draw |
| Ordinary Mahjong | Draw, tile selection/discard, shared pool, chow/pung/kong, concealed/exposed kong, robbing a kong, flowers and chained replacements, legal self draw, discard win, insufficient-fan rejection, wall exhaustion |
| Claim arbitration | Responses arrive in different orders with the same deterministic result; win beats meld; equal-priority seat ties; Challenge changes only eligible nonwinning priority; Still Waters blocks chow; deadline pass, late response, and single close event |
| Twelve mystics | One focused UI scenario per power, using every selection/reordering/confirmation overlay; cancellation before commitment; once-per-hand usage and Reserve's two stages; invalid/short-wall selections disabled; effect, tile counts, and public explanation correct |
| Sixteen guardian rules | At least one browser scenario per rule, including opening exchanges/market and altered eligibility/scoring. Parameterization may share fixtures. Verify current rule expires at hand end |
| Timing interactions | Spring Awakening does not amplify a power; a subsequent ordinary draw is enhanced; Rebirth does not recurse; Reclamation ends without discard; Confluence permits claims only on its second discard; Swift Wind canceled by a claim; Reweaving preserves required exposure history |
| Full four-hand match | Four independent human contexts using real controls from lobby to results; every guardian and prevailing wind in order; every seat becomes East once; one exhaustive hand still advances; cumulative zero-sum payments; no fifth hand; completed match survives reload |
| Simultaneous and stale actions | Double-click submission, two tabs with one UID, concurrent joins/choices/readiness, stale selection, ack loss/retry; one physical action and one committed event; correct fresh choices or rejection after revision change |
| Reconnect and controller loss | Disconnect/reconnect acting and nonacting players; no offline move shown as committed; no transcript gaps/duplication; human game proceeds without owner; bot turns visibly pause when their required controller is absent |
| Scoring and reference | All 81 patterns browsable/searchable; selected hand examples and builder results agree with independent expected fixtures; flowers excluded from threshold; Long Winter 12; guardian qualifying additions; Illusion real/virtual ranks; payments and exclusions explained; hints can be disabled |
| Information in the UI | Opponent hands, offers, reserve, searches, pending claims, and temporary buffers absent from DOM, accessibility output, tooltips, console, and hint/bot observation inputs before disclosure; live replay uses player views |
| Invalid history | Unsupported schema, sequence gap, or malformed legal-state transition yields a visible non-destructive error; no automatic reset or rewritten transcript |
| Responsive and accessible play | Portrait/landscape/desktop layouts; all 14 effective tiles and overlays usable; shared pool readable; no unintended horizontal page overflow; keyboard selection and focus return; touch alternative to dragging; labels distinguish same-looking physical copies; reduced motion |
| Static deployment | Production build under root and nested PR base; direct `/play/` invitation and reference refresh; images/fonts load; no console exceptions or unexpected failed requests |

The 192 mystic/guardian pairings require an engine interaction matrix, with expected legal behavior or a reason a phase/action is inapplicable. Do not imply 192 browser scenarios are required to duplicate the engine tests. Browser coverage focuses on all distinct interaction flows and high-risk combinations. Engine simulations also cover all 256 complete guardian combinations, conserving tiles and recording reproducible seeds.

## Backend and engine requirements alongside E2E

Rules-unit tests must deny outsiders' transcript reads, event/receipt mutation, spoofed actors, unauthorized bot moves, malformed fields, missing paired writes, sequence gaps, early claim closure, and capacity overflow. Positive tests include creator/join atomic writes, member history reads, legal bot-controller writes, idempotent receipts, and deadline closure. These are distinct from UI concealment tests: full hidden state is intentionally readable by members under the trusted-client model.

Every scoring pattern needs independently reviewed positive and negative fixtures, with selected MCR edition/page attribution, plus exclusions and grouping conflicts. Powers need tile conservation, hand-size, exhaustion, replacement, and provenance assertions. Complete-match simulations must exercise wins and draws, seat rotation, reset of powers, exposure history, four-hand termination, and zero-sum scores. Browser agreement with the same reducer alone cannot prove the reducer is correct.

## Commands and release evidence

The implemented script names and their responsibilities are:

| Script | Required behavior |
| --- | --- |
| `bun run check` | Svelte/TypeScript checks |
| `bun run test:engine` | Catalogue, rules, properties, replay, and simulations |
| `bun run test:backend` | Start isolated Auth/Firestore emulators and run permission/concurrency tests |
| `bun run test:e2e` | Start isolated emulators and app; run canonical Chromium functional and pixel suites |
| `bun run test:e2e:cross-browser` | WebKit and Firefox functional/layout acceptance |
| `bun run test:e2e:update` | Explicit local baseline regeneration in the pinned environment, followed by review |
| `bun run build` | Static production build; CI additionally serves and verifies a nested-prefix build |

These scripts are implemented in `package.json`. The backend and browser runners launch isolated emulators; the browser runner also starts the app. Do not run the suites concurrently, as each isolates its database at setup.

CI must retain revision, seed, rules profile, browser/emulator versions, generated step reports, canonical screenshots, traces, diffs, and console/network errors for failures. Report the exact suites run and any untested limitations. Release requires passing type/build/engine/backend checks, canonical visual and full-match E2E, and cross-browser functional checks. A clean run must not contain unexplained skips, console exceptions, failed asset loads, or automatically updated baselines.

## Current suite boundaries

`001-reference` verifies the catalogue, scorer and mobile gallery. `002-lobby` exercises guest-first concurrent Gameroom launches with independent anonymous identities. `003-full-match` drives four human contexts through the actual online table. `004-mystics` exercises all twelve production power interfaces and all sixteen guardian displays/draw paths in the explicit local lab. Lab scenarios use the real table, player projection and reducer, but do not claim to verify Firestore delivery. Engine tests supply the full 192-pair and 256-match matrices; backend tests independently verify authorization, concurrent commits and server-clock claim deadlines.

The local lab supplements multiplayer acceptance; it never replaces the four-human full-match scenario. Additional fault-injection, touch-device and accessibility cases in the matrix remain required whenever the corresponding behavior changes.

Chromium owns the complete four-human endurance match. Firefox and WebKit run the other functional scenarios, including real anonymous lobby joins and all production power interfaces; they do not repeat the same endurance match in the default cross-browser runner. This is an explicit coverage boundary, not an unexplained skipped test.

The input helper uses focus/Enter for the bundled macOS WebKit driver because its native mouse coordinates are incorrect on the development machine. Chromium, Firefox and Linux WebKit use ordinary clicks; Linux CI covers WebKit pointer behavior. This platform choice is recorded in the development notes and avoids forced clicks or increased condition timeouts.
