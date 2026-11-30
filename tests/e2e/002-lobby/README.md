# Gameroom launch

Four independent anonymous browser contexts join one exact table, including guests arriving first and duplicate display names.

Viewport: 1440×900. Browser: chromium. Platform: darwin. Rules: prototype-v1.

## 000 — Concurrent arrivals occupy four distinct seats.

Result: passed.

- The host can deal
- Same-name players are separate seats

![four-seats](screenshots/darwin/chromium/000-four-seats.png)

## 001 — Reload preserves the original anonymous seat.

Result: passed.

- No fifth seat is created

![reloaded-seat](screenshots/darwin/chromium/001-reloaded-seat.png)
