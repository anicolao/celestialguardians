# Development and local verification

Use Bun 1.3.10, Java 21 or later for the Firebase emulators, and Playwright's pinned browsers. Node 22 or later is recommended for Firebase CLI tooling. Production is a static SvelteKit build; no Cloud Functions or application server is deployed.

```sh
bun install --frozen-lockfile
bun x playwright install chromium firefox webkit
bun run check
bun run test:engine
bun run test:backend
bun run test:e2e
bun run test:e2e:cross-browser
bun run build
```

The backend/E2E runners start isolated demo emulators and stop them on completion. The browser runner also starts the app. Do not run these suites at the same time: both use the same isolated demo database and their setup clears test documents. Backend permission-denial logs are expected for negative cases; test results determine success.

For interactive online development, run `bun run emulators` and `bun run dev:emulators` in two terminals. The app is at `http://127.0.0.1:5199/`, Auth at `127.0.0.1:19299`, and Firestore at `127.0.0.1:18299`. The demo project ID is `demo-celestialguardians`. The emulator UI is disabled. The CLI also uses its standard local hub ports; do not run another emulator stack on them simultaneously.

`Practice locally` works without Firebase and stores its transcript in session storage. Reloading the practice route restores that session. Human seats in online games use persistent anonymous Firebase identity. Browsers in separate profiles or origins do not share that identity.

A system Java runtime on PATH or `JAVA_HOME` is sufficient. For a locally downloaded macOS JRE, the wrapper also recognizes ignored `tmp/tools/jre/Contents/Home`. No developer-specific symlink is committed.

The committed public web configuration uses dedicated project `celestialguardians-anicolao`; anonymous Auth and Firestore Rules are deployed there. Run `bun run dev` for that shared backend, or the emulator commands above for isolated tests. Optional `VITE_FIREBASE_*` variables override the public defaults. No Admin SDK credentials belong in the frontend.

Same-repository PRs publish retained previews at `/celestialguardians/pr<number>/` after verification. CI builds with that exact `PUBLIC_BASE_PATH`, verifies direct routes and assets, retains the build on `gh-pages` with `keep_files: true`, and dispatches `publish-pages.yml` on trusted `main`. Only that publisher deploys the combined site through the `github-pages` environment. Forks cannot stage or deploy. Main builds use `/celestialguardians`; each preview remains available after newer previews publish.

For a matching local check, run `PUBLIC_BASE_PATH=/celestialguardians/pr1 bun run build` followed by `PUBLIC_BASE_PATH=/celestialguardians/pr1 bun scripts/check-static.ts`. CI retains the same static output as a downloadable artifact. Firebase configuration and event paths are shared across builds; a prefix never changes table identity.

Visual baselines are separated by operating system and browser. Ubuntu 24.04 CI is the canonical environment; macOS baselines support local review. A dedicated workflow dispatch input explicitly regenerates Linux baselines for review. Missing baselines fail normal CI. Download and visually inspect the generated images before committing them; never auto-accept changes. See `E2E_GUIDE.md` for required evidence and the 2,000 ms per-condition limit.

The Gameroom catalogue protocol is already implemented: `table`, `launch=create|join`, `name`. A guest arriving first waits for the exact host-created code. Register the deployed `/play/` URL as an integrated catalogue application only after production configuration and assets are verified. The game does not consume a Gameroom UID or use names to authorize a seat.

The canonical four-human, four-hand endurance scenario runs in Chromium. `test:e2e:cross-browser` runs the network lobby, reference/builder, all mystic control flows and guardian draw/display cases in Firefox and WebKit; it deliberately excludes the duplicate endurance scenario to keep the suite bounded. The endurance test allows fifteen minutes overall while preserving the two-second limit for each UI condition.

The bundled macOS WebKit driver misroutes native pointer coordinates on the development machine. The test input helper therefore uses real focus/Enter activation for macOS WebKit; Chromium, Firefox and Linux WebKit use ordinary pointer clicks. Linux CI verifies WebKit pointer behavior. This gives explicit keyboard coverage without forced clicks or increased condition timeouts. Browser projects use distinct table-code namespaces so their lobby cases cannot collide.

The Firebase client uses the sibling games' pinned-SDK transport approach: automatic long-polling detection with Fetch Streams disabled, including for WebKit where the final response frame can remain buffered. This changes transport only; it does not change transaction semantics or the transcript.

The endurance scenario retains action/network/source traces and attaches the last DOM for each seat on failure. It avoids thousands of redundant automatic DOM/screencast snapshots; focused scenarios retain full traces. The catalogue captures a viewport screenshot while still asserting all 81 entries, keeping each capture within the two-second condition budget.

The ordinary E2E match uses a five-second response window, while each action/assertion still has a two-second limit. Dedicated backend deadline tests use 700 ms to exercise real server-time boundaries. Transaction conflicts fetch only events after the caller’s verified revision rather than repeatedly downloading the full match.

The four-seat driver activates each browser before input and serializes UI gestures across windows, matching independent foreground human sessions. Firestore commits can still overlap; backend tests independently force transaction races. This prevents background animation-frame throttling from making pointer stability checks consume the two-second action budget.

The match budget covers roughly one thousand UI batches and acknowledged delivery to four views. Each gesture waits until every view reports the same committed revision before the next decision; every individual propagation/action assertion still has a two-second limit.
