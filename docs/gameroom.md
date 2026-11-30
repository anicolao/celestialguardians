# Gameroom launch contract

The game accepts the generic integrated protocol already emitted by `../gameroom/src/lib/launch.ts`:

```text
https://<deployed-origin>/<base>/play/?table=ABCDEF12&launch=create&name=Azure
https://<deployed-origin>/<base>/play/?table=ABCDEF12&launch=join&name=Tiger
```

The host creates exactly that code with four-seat capacity. Guests wait if the table does not yet exist; they never create a substitute. Transactional joins preserve separate seats when names are identical. Existing same-UID seats resume; other identities cannot reclaim a name or overwrite an occupied code. A full or started table rejects new identities. Optional `returnTo` is ignored and never causes automatic navigation.

Local emulator example:

```text
http://127.0.0.1:5199/play/?table=ABCDEF12&launch=create&name=Azure
```

Gameroom identities are not shared Firebase credentials. The game signs into its own Firebase project anonymously and uses that UID for seat authorization. Origin changes may create a different browser-local identity even when both builds use one Firebase project.

For future catalogue registration use `Title: Celestial Guardians`, `GameroomEnabled: integrated`, absolute HTTPS `WebURL` pointing to `/play/`, and the deployed cover asset as `Icon`. The sibling browser games use `Hidden: true` for the tabletop-launcher catalogue. Do not create or update a catalogue record until production Auth, Firestore rules, app configuration, deployment URL, and a cover asset are verified. This PR implements launch compatibility and the dedicated preview backend; it does not publish a catalogue record.

Browser tests exercise guest-first arrivals, concurrent joins, duplicate display names, and reload identity. Backend tests independently check capacity and append-only authorization. Manual launch review should open four separate browser profiles from an actual Gameroom gathering and verify the return/arrival experience before catalogue activation.
