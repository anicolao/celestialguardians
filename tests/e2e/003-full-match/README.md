# Complete four-hand multiplayer match

Four independent human seats create a table and use only production UI controls to play, settle, rotate winds, and reload final standings. Seeds are fixed through the browser entropy fixture.

Viewport: 1440×900. Browser: chromium. Platform: linux. Rules: prototype-v1.

## 000 — Four hands settle into a complete match.

Result: passed.

- The final ledger has four hands
- No browser exceptions

![final-standings](screenshots/linux/chromium/000-final-standings.png)

## 001 — Committed results survive a reload.

Result: passed.

- The completed match is restored

![reloaded-results](screenshots/linux/chromium/001-reloaded-results.png)
