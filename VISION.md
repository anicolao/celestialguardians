# Celestial Guardians — vision

## A familiar game under changing skies

Celestial Guardians brings four friends to a tactile Mahjong table. The foundation is International Mahjong (MCR), with its complete scoring vocabulary and meaningful decisions about building, exposing, and finishing a hand. The supernatural layer expands those decisions: a personal mystic changes what a player can do, while a guardian changes the conditions shared by everyone.

A match lasts exactly four hands. Azure Dragon brings growth and opportunity; Vermilion Bird brings renewal and transformation; White Tiger brings competition and decisive claims; Black Tortoise brings patience and concealment. Each hand reveals one of four guardian rules, yielding 256 possible complete rule combinations. Seat winds rotate independently of the prevailing wind, and each player deals once.

The experience should feel rich without becoming interrupt-heavy. Powers resolve atomically at defined phases. Most help players shape their own hands. The shared discard pool remains a single readable history, without personal discard areas or a requirement to remember historical ownership.

## Learn through the table

Players should understand why an action is legal and why a hand scores as it does. Show the active guardian, prevailing and seat winds, available actions, mystic use, wall count, cumulative scores, and current phase clearly. Private selection overlays should make commitment and cancellation explicit.

Provide a searchable standalone reference for all 81 fan with visual examples, exclusions, related patterns, and an interactive hand builder. Use the same scoring engine for reference examples, win validation, final settlement, and optional suggestions. Explain conditional progress without presenting incomplete hands as final scores. A lobby can disable strategic hints while keeping automatic legality and scoring.

The final hand view explains the chosen grouping, awarded and excluded fan, flower points, qualifying threshold, guardian additions, Illusion substitutions where applicable, and each payment. After four hands, show final standings and the complete hand ledger.

## Material and visual identity

The tiles establish the visual direction: classic glossy white bakelite, warm ivory faces, rounded corners, restrained bevels, and deeply legible engraved red, green, and cobalt markings. Highlights should suggest polished material while leaving pips and characters readable at phone size. Keep tile geometry consistent across suits, honors, flowers, and seasons.

Use a face-on atlas to review the 42 distinct faces: 27 numbered faces, seven honors, four flowers, and four seasons. The physical deck repeats the 34 ordinary faces four times and includes each bonus tile once, totaling 144. Face-down tiles and selected, legal, disabled, and winning states need subsequent component designs. State must also be communicated by labels or outlines, not color alone.

Guardian illustrations should draw on Chinese celestial mythology and elemental symbolism. Mystics are mortal practitioners with intrinsic abilities, separate from the guardian creatures. Character names and designs remain open. Do not automatically equate the Vermilion Bird with the fenghuang. Rich illustration can frame the table, but clear tile faces and controls take priority.

The initial generated atlas is a review artifact. Verify all traditional markings and pip counts before extracting production assets. Keep exact prompts and source images; do not treat image-generation consistency as proof of a correct playable set.

## Friends-first multiplayer

Anonymous sign-in removes account setup from the path to play. Players can create or join a table directly or arrive together from Gameroom. There are four seats; incomplete groups wait or explicitly fill seats with simple legal-action bots. Reloading with the same anonymous identity restores a seat and reconstructs the committed game.

The release uses trusted browsers and a Firestore event transcript, with no Cloud Functions. Conceal private information in the interface, hints, accessible output, and bot inputs. Be candid that participants can recover hidden information from the transcript. Strong anti-cheat, cryptographic secrecy, ranked matchmaking, and account recovery across devices are outside the initial release.

Human-only play must not depend on a host browser remaining connected. Host-controlled practice bots may pause when their controller disconnects; show that state explicitly. Stronger trained opponents are later work.

## Rules fidelity and decisions

The [implementation specification](celestial-guardians-implementation-spec.md) remains the detailed game design source. Preserve all twelve powers, sixteen guardian rules, the four-hand format, shared pool, and full scoring catalogue. The current user-directed platform decision replaces its authoritative-server proposal; [TECH_STACK.md](TECH_STACK.md) records the replacement.

Pin one MCR edition before scoring implementation and attach page-level citations to fixtures. Do not merge interpretations from different editions without recording a ruling. A versioned prototype profile must retain the specification's provisional defaults, including expanded chow claims, Reclamation's skipped discard, no kong dismantling, exposure history, Confluence's second-discard claim window, recovered-tile provenance, Illusion scope, flower/short-wall handling, and shared match ties.

Balance follows observed play. Record the rules profile, seed, and reproduction sequence for defects and playtest findings. Change defaults deliberately and preserve older replay interpretation.

## Delivery and completion

1. **Foundation:** deterministic 144-tile model, baseline turn and claim phases, full 81-pattern scoring, payments, and conservation tests. Pin the baseline rules edition.
2. **Variant:** four-hand match, seat rotation, simultaneous mystic selection, twelve powers, sixteen guardian rules, and all 192 power/rule pairings documented and tested.
3. **Multiplayer:** anonymous auth, Firestore transaction/event protocol, participant permissions, idempotency, reconnect, and Gameroom launch compatibility.
4. **Experience:** responsive table, complete power overlays, production-approved tiles, reference and hand builder, optional hints, and explainable results.
5. **Release:** deterministic engine simulations, emulator tests, four independent browser seats through all four hands, visual baselines, touch and keyboard review, static-prefix build verification, and reproducible evidence described in [E2E_GUIDE.md](E2E_GUIDE.md).

Completion means a reproducible four-friend match with correct scoring and understandable outcomes. A polished gallery or simulated engine run alone does not establish that the online game works.
