# Complete four-hand multiplayer match

Four independent human seats create a table and use only production UI controls to play, settle, rotate winds, and reload final standings. Seeds are fixed through the browser entropy fixture.

Viewport: 1440×900. Browser: chromium. Platform: darwin. Rules: prototype-v1.

## 000 — Four hands settle into a complete match.

Result: passed.

- The final ledger has four hands
- No browser exceptions

![final-standings](screenshots/darwin/chromium/000-final-standings.png)

## 001 — Committed results survive a reload.

Result: passed.

- The completed match is restored

![reloaded-results](screenshots/darwin/chromium/001-reloaded-results.png)
