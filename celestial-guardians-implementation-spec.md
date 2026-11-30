# Celestial Guardians

## Game design and implementation specification

**Version:** 0.1 — initial playable prototype  
**Date:** November 29, 2026  
**Status:** Design agreed in principle; provisional rules identified explicitly below.

## 1. Objective and design philosophy

Build an online, four-player supernatural variation of International Mahjong (Mahjong Competition Rules, or MCR). It is a companion design to Hell’s Bells and Higher Powers: preserve the strategic foundation of a familiar game, then add selectable personal powers and variable rules that make each match different.

- Preserve the full MCR scoring catalogue and familiar tile play.
- Make a match substantially shorter: exactly four hands, one per guardian.
- Provide twelve playable mystics, each with a distinct intrinsic magical ability.
- Provide sixteen guardian rules, four per guardian; select one for each hand.
- Prefer powers that expand players’ options for building their own hands over direct attacks.
- Avoid extra bookkeeping, separate discard areas, and interrupt-driven power interactions.
- Make the complete scoring system discoverable through the online interface rather than removing familiar scoring patterns.

The initial objective is a correct, playable, testable prototype. Balance changes should follow playtesting rather than silently altering the agreed mechanics.

## 2. Theme and artwork

Players are **Celestial Mystics**, mortal practitioners of distinct magical disciplines. Each mystic possesses an intrinsic power; the guardians do not grant these personal powers. A mystic may have a visual or symbolic affinity with a mythological creature, but that is optional. Character names and specific art direction beyond the disciplines remain open.

The four great guardians of Chinese mythology govern the four hands. Their personalities determine the kinds of rules they introduce for everyone at the table.

| Guardian | Wind | Season | Element | Mechanical identity |
|---|---|---|---|---|
| Azure Dragon (Qinglong) | East | Spring | Wood | Growth, abundance, opportunity |
| Vermilion Bird (Zhuque) | South | Summer | Fire | Renewal, exchange, transformation |
| White Tiger (Baihu) | West | Autumn | Metal | Strength, competition, decisive claims |
| Black Tortoise (Xuanwu) | North | Winter | Water | Patience, preservation, concealment |

Use distinctive guardian artwork inspired by Chinese celestial mythology and elemental symbolism. The Vermilion Bird and the fenghuang should not be treated as necessarily identical mythological beings. Mystics are separate playable characters, not the guardian creatures themselves.

## 3. International Mahjong baseline

Implement MCR as the baseline, not Japanese riichi, American Mahjong, or a simplified Chinese ruleset. The supernatural rules are an explicit extension layer. Use a single identified MCR reference edition for all detailed baseline rules and scoring examples.

References:
- [European Mahjong Association — Mahjong Competition Rules (English)](https://mahjong-europe.org/portal/images/docs/mcr_EN.pdf)
- [Mahjong Competition Rules, 2021 Chinese/English edition](https://mahjongclublausanne.ch/wp-content/uploads/2024/03/Greenbook2021_Chinese-EN.pdf)
- [MCR scoring overview and catalogue structure](https://www.opensourcesports.io/rules/mahjong-mcr-wmo/scoring)

Support the standard 144-tile set (including eight flower/season bonus tiles), the three numbered suits, winds and dragons; chows, pungs, kongs; concealed and exposed melds; flower and kong replacements; standard and special winning hand structures; robbing a kong; and exhaustion of the wall. Follow the chosen reference for ordinary play details, including permitted claims and scoring conditions.

Implement all 81 scoring patterns (fan), their values, prerequisites, exclusions, non-duplication and grouping rules. The usual minimum is eight qualifying fan, excluding flower points. A complete tile shape alone is not sufficient to win. Do not substitute a reduced catalogue. Preserve ordinary self-draw and discard payment conventions (section 8).

Separate the standard rules from the variant so that an unmodified MCR mode is possible without rewriting the engine. Exposing a full traditional match mode is desirable but not a prerequisite for the initial variant prototype.

### 3.1 Modified immediate discard claims — interpretation pending

The original design instruction was: “the most recently played tile can be taken for any play except a mixed chow.” In MCR, a chow is already a same-suit sequence; mixed chow scoring patterns involve multiple chows, not an individual mixed-suit meld. The exact meaning of the exception has not been confirmed.

**Provisional default:** Allow any player to claim the latest discard to form a legal ordinary same-suit chow, pung, kong, or valid winning hand. Do not allow mixed-suit melds. Preserve ordinary MCR priority (win, then pung/kong, then chow), except where a guardian explicitly changes it. For multiple valid claims of equal priority, use the baseline tie-break where defined; for newly possible tied chow claims, favor the claimant nearest after the discarder in normal turn order. Keep this expanded chow-claim behavior configurable. Do not represent the unresolved interpretation as final designer approval.

### 3.2 Shared discard pool

Use one common public pool. Do not introduce personal discard areas, or require players to remember who discarded which tiles. Internally maintain unique physical tile IDs, original discarder, sequence number, and claim/removal status.

Only the latest discard in the active claim window is normally immediately claimable. Older unclaimed discards remain public and may be recovered by specifically authorized powers. “Last six unclaimed discards” means the six most recent still-available tiles, or all of them if fewer exist. Recovering an old tile does not reopen earlier claim windows. Preserve the visual chronological ordering of remaining tiles without needing to display their ownership.

## 4. Match structure

Exactly four hands, in this order. A hand ending without a winner still counts.

| Hand | Prevailing wind | Guardian |
|---|---|---|
| 1 | East | Azure Dragon |
| 2 | South | Vermilion Bird |
| 3 | West | White Tiger |
| 4 | North | Black Tortoise |

Independently choose one of the four rules for each guardian, uniformly at random. There are 4^4 = 256 possible complete guardian-rule combinations. Reveal the active rule before the hand and mystic selection. A guardian rule expires at the end of its hand; no rules carry over.

Rotate seat winds normally after each hand, regardless of winner. The next player in normal turn order becomes East. This is rotation of assignments, not physical player positions. Each player deals once and occupies each seat wind once. The prevailing wind advances independently, once per hand, and determines the prevailing-wind scoring pattern.

Use cumulative MCR payments; highest score after four hands wins. No catch-up system in the first prototype. **Provisional:** start at zero and allow negative scores; players tied for highest score share the win. No additional tie-break hand.

## 5. Mystic selection and common rules

There are twelve playable mystics, identified for now by their power names. All powers are accepted first-playtest candidates; the specific character names and artwork are not yet finalized.

**Provisional selection procedure:** Shuffle all twelve mystics at the beginning of each hand and deal three distinct choices privately to each player, without replacement. After seeing their opening hand and the active guardian rule, each player selects one. Reveal all choices simultaneously before the first discard. Discard unselected options; return all twelve to the pool for the next hand. Each player can activate their selected power once per hand. No duplicate mystics within a hand under this default.

Unless expressly specified otherwise, powers are optional, activate at the start of the player's own normal turn before drawing, and resolve atomically. A power replacing a draw is not a normal draw and does not receive guardian draw enhancements. A power occurring before a normal draw leaves the subsequent draw subject to normal guardian rules. Exchanged tiles are placed face down at the bottom (draw-order tail) of the wall where specified, not reinserted at arbitrary positions.

### 5.1 Twelve mystic powers

| # | Mystic | Timing and effect |
|---|---|---|
| 1 | **Prophecy** | Instead of drawing, privately examine the next four wall tiles, arrange them in any order, then draw the first. The other three remain at the top in the chosen order. |
| 2 | **Deep Sight** | Instead of drawing, privately examine the next eight wall tiles, keep one and bury the other seven at the bottom of the wall. No insertion at intermediate positions. |
| 3 | **Recall** | Instead of drawing, take any previously discarded, unclaimed tile from the shared pool into your concealed hand. No meld required. May complete Mahjong. |
| 4 | **Transmutation** | Before drawing, commit to exchanging any number of concealed tiles. Bury those tiles and draw the same number of replacements. No repeat exchange of replacements. Then take your normal turn. |
| 5 | **Abundance** | Instead of drawing, draw three tiles, then choose any two concealed tiles to bury. Continue with the normal discard or winning declaration if legal. |
| 6 | **Reserve** | Draw one extra tile on a normal drawing turn and set aside one concealed tile in a private reserve. On a later normal turn, exchange the reserved tile for a concealed tile, burying the displaced tile. The reserve is then empty. See timing defaults below. |
| 7 | **Reclamation** | Instead of drawing, exchange exactly three concealed tiles for any three unclaimed discards. Immediately use at least two recovered tiles in one new exposed meld; the third may remain concealed or join that meld. Bury the three exchanged tiles. **Hand-size correction pending:** skip the ordinary discard as well and end the turn (unless a legal win is available under the finalized rule). |
| 8 | **Reweaving** | Return any or all previously exposed melds to your concealed hand, allowing their tiles to be used in new combinations. Resolve before a normal draw. See kong and concealment defaults below. |
| 9 | **Confluence** | Instead of drawing, take any two of the last six unclaimed discards and immediately use both in a single new exposed meld. Then discard two concealed tiles into the public pool; do not bury either. Proposed timing: place the two discards in sequence and open the normal claim window only for the second. |
| 10 | **Treasure Hunt** | Instead of drawing, name a specific tile type. Reveal wall tiles one at a time, stopping at the first match or after eight tiles. Take the match if found; bury all misses. If unsuccessful, bury the eight misses and draw normally. |
| 11 | **Swift Wind** | Declare use when discarding at the end of your turn. If no one claims that discard, take one additional normal turn immediately. If the discard is claimed, the extra turn is lost. |
| 12 | **Illusion** | When declaring Mahjong, treat one numbered tile as exactly one rank higher or lower within the same suit. No honors or flowers, no rank wrapping, no changes larger than one. The virtual rank is used to validate and score that winning hand. |

### 5.2 Explicit implementation notes and provisional mechanics

These are necessary to make the prototype deterministic; they are not all confirmed by the designer.

- **Deep Sight:** Returned tiles go to the far end of the wall, not at arbitrary points. Preserve their relative extraction order as a default to avoid granting control over future tail draws. For flowers, short-wall and replacement behavior, see section 7.
- **Transmutation:** A zero-tile exchange should not consume the power; require at least one selected tile for activation. Commit selection before replacements are shown. Do not allow exchanging a declared meld.
- **Reserve:** Resolve the ordinary draw first (including any guardian modification), then the single bonus tile draw; set aside one tile before evaluating the regular post-draw discard/win options. Later redemption occurs before a subsequent normal draw. The stored tile is not part of the active hand, cannot be claimed, and contributes no scoring pattern until redeemed. The reserve is a single two-stage use, not a repeatable swap. Discard it from match state at hand end.
- **Reclamation:** The agreed exchange is three-for-three with no normal draw. A normal discard would leave the hand one tile short. The proposed correction is to omit the discard as well and pass directly to the next player. For the first prototype use an ordinary three-tile chow or pung as its required new meld, not a kong. Do not reopen a claim window for the newly exposed meld. This correction requires designer confirmation; it is not a newly agreed rule. A normal 13-tile-equivalent post-exchange hand cannot declare Mahjong simply because the exchange occurred.
- **Reweaving:** Start by allowing any number of exposed chows and pungs to return to the concealed hand. A kong contains an extra physical tile and needs a separate rule if dismantled; disable dismantling kongs in the first prototype until that is decided. Preserve exposure history for concealed-only scoring and guardian restrictions; whether reweaving should restore full concealed eligibility remains an open design question. Do not erase previously public information from clients' historical event logs.
- **Confluence:** Use a chow or pung as the new meld for the initial implementation. Commit both discards before opening the claim window on the second. The first joins the older discard pool immediately. This only-second-claim timing is provisional. Keep both discards distinct, chronological and public.
- **Treasure Hunt:** Keep revealed nonmatching tile identities private to the acting player; “reveal” means reveal to that player unless changed by the designer. Search stops immediately on a matching tile. A failed search is not refunded. Its balance against Deep Sight is a playtest issue; do not silently change the eight-tile limit.
- **Swift Wind:** Declare intent before claims are resolved; the power is spent even if an opponent claims that discard. The bonus turn is a normal turn and receives normal guardian rules. It does not start a new hand or refresh powers.
- **Illusion:** For the prototype allow adjustment of one concealed numbered tile (including the winning tile), not an exposed meld. Enforce legal virtual tile multiplicity and legal winning structure. Show both real and virtual ranks in the final score explanation. These scope and multiplicity rules are provisional; a more permissive illusion mechanic may be chosen later.

## 6. Guardian rules — sixteen possible hand modifiers

One rule per guardian is active for the entire corresponding hand. All players are subject to it. The first rule of each set was explicitly approved in discussion; the additional three were drafted as the remaining playtest candidates. No other guardian powers are active simultaneously.

### 6.1 Azure Dragon — East: growth and abundance

| Rule | Effect |
|---|---|
| **Spring Awakening** | Whenever drawing normally, draw two tiles, keep one and bury the other. |
| **Bountiful Beginning** | After the initial deal, each player draws three additional tiles and buries any three concealed tiles, preserving opening hand size. |
| **Shared Harvest** | At the beginning of the hand, reveal three wall tiles to create a shared market. Instead of a normal draw, a player may take any market tile. Replenish from the wall immediately when possible. |
| **Flourishing Grove** | Each chow in a winning hand adds two scoring points, counting toward the minimum required to win. |

### 6.2 Vermilion Bird — South: renewal and transformation

| Rule | Effect |
|---|---|
| **Rebirth** | Whenever a player makes a normal discard claim for an exposed meld, they may commit one concealed tile to exchange for the next wall tile, before discarding. |
| **Passing Flame** | After the initial deal, all players simultaneously select and pass three concealed tiles to the player on their right. |
| **Second Life** | Instead of drawing normally, a player may take the most recent unclaimed discard into their concealed hand, without making a meld. |
| **Phoenix Rising** | Once per player per hand, before a normal draw, the player may dismantle one exposed chow or pung and return its tiles to their concealed hand. |

### 6.3 White Tiger — West: strength and competition

| Rule | Effect |
|---|---|
| **Conquest** | Each exposed meld in a winning hand adds two scoring points, counting toward the minimum required to win. |
| **Dominion** | Instead of drawing normally, a player may claim any of the three most recent unclaimed discards to form a new exposed meld, then discard normally. |
| **Challenge** | For competing normal non-winning claims, the player nearest after the discarder in normal turn order takes priority regardless of meld type. Winning claims retain normal priority. |
| **Trial by Combat** | A winning hand must contain at least one exposed meld. |

### 6.4 Black Tortoise — North: patience and preservation

| Rule | Effect |
|---|---|
| **Patience** | Players with exposed melds may win only by self-drawing. Players without exposed melds may also win from a discard. |
| **Winter’s Reward** | A winning hand without exposed melds earns four additional scoring points, counting toward the minimum required to win. |
| **Still Waters** | Players may not claim a discarded tile to form a chow, except as part of a valid winning declaration. |
| **Long Winter** | Increase the minimum qualifying score from eight to twelve points. Flower points still do not count toward the minimum. |

### 6.5 Guardian-specific implementation defaults

- Bountiful Beginning and Passing Flame resolve before mystic choices. Preserve East's extra opening tile. Use a deterministic seat order for wall allocation during Bountiful Beginning; Passing Flame selections remain private until simultaneous transfer.
- Shared Harvest reserves public physical tiles outside the wall; no duplicating market tiles. When the wall cannot refill a market slot, leave it empty. Whether a nonempty market permits turns after wall exhaustion requires confirmation; default to ordinary exhaustive draw once no legal normal wall draw remains.
- Rebirth applies to normal non-winning discard claims only; its exchange does not trigger recursively. Bury the surrendered tile. Do not count the exchange as a normal draw.
- Second Life and Dominion act at the start of the player's normal turn, after the preceding ordinary claim window closes; they cannot retroactively claim a tile that has already been taken. Dominion must construct a legal exposed meld and leave the correct tile count.
- Phoenix Rising uses the same exposure-history policy as Reweaving. The player may use both on a turn, if eligible, as distinct atomic actions; one does not enhance the other.
- For Conquest, Trial by Combat, Patience and Winter's Reward, an exposed kong counts as an exposed meld; a concealed kong does not. Define whether exposure history versus current meld state controls these guardian rules consistently with the final Reweaving decision. For the prototype preserve exposure history for concealment requirements but use current exposed meld count for Conquest and Trial by Combat.
- Flourishing Grove scores actual chow groups in the chosen legal hand decomposition. No bonus for a knitted pattern that is not a chow. Do not double count overlapping candidate decompositions.

## 7. Timing and rules engine

### 7.1 Agreed universal principle

**Powers do not enhance or recursively modify other powers.** Guardian rules modify ordinary Mahjong actions; personal powers resolve exactly as specified. Guardian restrictions, eligibility requirements, and scoring modifiers remain binding even when a mystic is used. This distinction prevents timing/precedence combinations from proliferating.

Examples:
- Spring Awakening does not double Deep Sight's search from eight to sixteen.
- Transmutation receives the exact number of replacements specified by its own exchange. Its subsequent ordinary draw can still benefit from Spring Awakening.
- Rebirth is not triggered by a meld formed inside Reclamation or Confluence.
- Still Waters prohibits forming a chow from recovered discards via a mystic when the guardian's restriction applies; a legal winning declaration remains the exception.
- Swift Wind grants an ordinary additional turn, not another use of the mystic.

### 7.2 Turn and claim state machine

Use explicit phases rather than ad hoc interrupt handlers:

1. Start of hand: shuffle/deal, replacement rules, guardian opening effect, mystic selection, dealer opening play.
2. Start of a normal turn: eligible pre-draw actions (including reserve redemption, if applicable), then choose the applicable normal or replacement-draw action.
3. Resolve one atomic power action and any mandatory tile accounting; no other player interrupts during resolution.
4. If a normal draw remains, perform it with the current guardian rule.
5. Resolve standard legal post-draw actions (win, kong/replacement, discard), modified only by explicit power effects. A draw-replacing exchange that explicitly ends the turn skips ordinary post-draw discard.
6. On a public discard, open one claim window. Gather all eligible responses privately before resolving, using winning priority and the active non-winning priority rules. Do not award claims based on network arrival order.
7. Resolve the winning claim, the chosen meld claim, or no claim. Move to the appropriate claimant or next normal player. Swift Wind may redirect an unclaimed discard to its user's bonus turn.
8. End the hand on a legal win or exhaustion; settle scores, advance guardian and rotate seat winds.

**Provisional:** East's initial turn begins with 14 effective tiles, so draw-dependent mystic powers are unavailable until East's first regular drawing turn. Other powers require a legal phase and correct hand size. Do not create extra draws simply to make a power available on the opening discard.

### 7.3 Tile accounting, flowers, kongs and short wall

Use unique tile identities and explicitly represent all zones: wall, concealed hand, exposed melds, revealed flowers, discard pool, reserve, market, temporary power-selection buffer, and winning tile. Each physical tile is in exactly one zone. No duplicates or disappearing tiles. At ordinary turn boundaries a nonacting player has 13 effective tiles and the acting player has 14 after a normal draw; each declared kong contributes three effective tiles plus its extra physical tile. Special phases and the reserve are represented separately.

The bottom of the wall means its current draw-order tail, not an arbitrary insertion point. Track normal draw and replacement-draw ends according to the baseline. Buried tiles can eventually be drawn or used for replacements. They are not deleted from the game. Preserve explicitly specified ordering (Prophecy) and otherwise use stable extraction/selection order unless the designer authorizes reorder control.

**Provisional flower protocol:** For a power that inspects/selects a specified number of tiles, count playable non-flower candidates toward that number; encountered flowers remain in the temporary buffer and are returned to the tail unless the action actually awards them. A flower actually acquired as part of a draw/replacement is handled by the ordinary bonus-tile procedure, with replacement draws not enhanced by guardian draw powers. Do not award inspected-but-unselected flowers. Apply a consistent documented policy to opening exchanges and market draws. This is an explicit prototype interpretation, not settled design. Test every flower/season path, including replacement draws encountering further flowers.

**Provisional short-wall protocol:** Calculate whether an action can legally complete before offering it. For fixed-size inspections or exchanges, disable the action if the required initial distinct wall tiles are not available; do not recycle tiles buried by the same activation. For normal draw enhancements, fall back to the legal remaining number of choices (e.g. one for Spring Awakening). If fewer than three or six unclaimed discards exist, use those available for Dominion/Confluence while still requiring the full number to be taken. Resolve ordinary wall exhaustion without inventing replacement tiles. A failed Treasure Hunt may only be initiated if its possible failure path can finish legally; conservatively require nine available candidate tiles. For any unexpected mandatory replacement exhaustion, end the hand according to the selected MCR reference. Document any deviations.

### 7.4 Information boundaries

The server is authoritative. Concealed hands, wall order, mystic offers, private search results, reserve contents, and unrevealed decisions must not be sent to opponents. Public data includes exposed melds, flowers, discards, active guardian, selected mystics and use status, market contents, scores, and public action outcomes. Show the acting player only the information their power authorizes. Maintain a full private server replay log; redact per-player replays during live play.

## 8. Scoring and payments

Implement a shared MCR scoring engine for win validation, end-of-hand settlement, hints and the reference page. Return a structured explanation of valid hand shape, chosen grouping, counted fan, excluded fan and reasons, flower points, guardian modifiers, winning method, and payment breakdown. Evaluate legal alternative groupings and apply the chosen MCR scoring rules to find the valid scoring result; do not simply sum every pattern that matches independently.

Let S be the final qualifying and bonus score, including flower points and applicable guardian additions. A legal win must meet the active threshold using qualifying points only, excluding flowers. Guardian score additions specified as qualifying count toward that threshold.

- Self-drawn win: each of the other three players pays S + 8 to the winner.
- Discard win: the discarder pays S + 8; each of the other two pays 8.
- Maintain zero-sum score changes. No extra dealer multiplier in MCR.
- Exhaustive draw: no winning-hand payment. Follow the baseline for applicable penalties, but prevent illegal declarations in the normal online UI rather than simulating avoidable tournament infractions.

**Provisional recovered-tile scoring:** A tile acquired into the hand by a personal power or guardian draw-replacement effect during the player's own turn is treated as self-drawn for win settlement and the relevant self-draw fan conditions. No charge to the historical discarder. A normal immediate winning discard claim retains the standard discard payment. Do not award last-tile or kong-replacement bonuses just because a power searched deep into the wall; derive these from actual event provenance. If there is no physically acquired winning tile (e.g. an attempted win after an equal exchange), validate the actual hand size and legitimate winning event before scoring.

When Illusion is used, score the legal virtual hand and record the actual tile and substitution. Guardian rules remain binding. For all powers, preserve the distinction between payment method, scoring fan predicates, and exposure history so individual rulings can be changed without rewriting settlement logic.

## 9. Online game UX

### 9.1 Main table

- Four-player table with visible seat and prevailing winds, guardian art, active guardian rule, hand number (1–4), cumulative scores, wall count, shared discard area, and exposed melds.
- Private hand, mystic card, use status, and reserve/search buffers where relevant.
- Clear legal-action controls for draws, discards, claims, kongs, flowers, wins and powers. Highlight legal choices rather than allow illegal actions.
- Dedicated interactive overlays for Prophecy reordering, Deep Sight selection, Transmutation multi-select, Recall/Reclamation/Confluence discard selection, Reserve, Treasure Hunt naming, Reweaving meld selection, and Illusion rank selection.
- Confirm irreversible selections before revealing replacements or committing actions. Allow cancellation before commitment without consuming the power.
- For claim windows, show eligible responses and a pass action; use a configurable timeout and deterministic pass/default handling.
- Explain every power outcome, including which public tiles moved and why a bonus turn was canceled, without leaking private information.
- At end of each hand show scoring breakdown and payments; after four hands show final standings.

### 9.2 In-game scoring assistance

Provide three complementary levels:

1. **Current hand overview:** Show presently satisfied structural conditions, plausible fan and progress toward the active minimum. Label conditional or provisional scores clearly; an incomplete hand does not have a final score, and later moves may change eligibility.
2. **Potential patterns:** Suggest relevant scoring paths based on the player's own visible information and tiles; highlight participating tiles, missing tiles, possible value, and incompatibilities. Avoid misleading suggestions based on hidden opponent tiles or wall order. Distinguish attainable patterns from guaranteed or mutually exclusive ones.
3. **Final hand breakdown:** Automatically score the winning hand; show each awarded fan, exclusions and explanations, flower points, guardian bonuses, mystic effects, threshold eligibility, and actual payments.

Strategic pattern suggestions are optional and can be disabled (including a lobby-level setting for fair competitive matches). Automatic legal win validation and final score calculation remain active. Do not require beginners to memorize the full catalogue to play.

### 9.3 Standalone scoring reference

Create a first-class reference page accessible from the main menu and during play, without requiring an active match. It should remain useful to learners of ordinary MCR.

- All 81 patterns, with names, values, concise definitions and visual tile examples.
- Browse by hand-building strategy: chows, pungs/kongs, suits, winds/dragons, concealment, special hands and winning circumstances. Allow multiple tags and sorting by points or name.
- Search and filtering; make commonly encountered patterns easy to find.
- Explain scoring exclusions and which patterns can coexist. Provide related patterns and natural upgrades from simpler to more ambitious hands.
- Interactive hand builder: add/remove tiles, configure exposed groups and win context, set seat/prevailing wind, winning tile and winning method, and optionally apply Celestial Guardians modifiers. Show legality, compatible fan, total and threshold. Reject impossible tile counts unless explicitly displaying an invalid teaching example.
- Share data definitions and scoring logic with the actual game. Illustrations and examples should be validated automatically against the scoring engine.

## 10. Implementation architecture and delivery

No specific repository, language, framework, platform or hosting service was selected in this conversation. Inspect the target project and follow its existing conventions; do not assume a particular stack or invent an existing integration.

Suggested architecture:
- Pure or otherwise deterministic MCR rules engine, with explicit game state and legal-action generation.
- Variant layer containing declarative mystic/guardian definitions and bounded, phase-specific handlers.
- Shared structured scoring catalogue with explanations, exclusion relationships and test fixtures.
- Authoritative multiplayer server, action validation, per-player redacted views, replayable event log, and seeded randomization for tests.
- Responsive client table, power overlays, scoring inspector, reference and hand builder.
- A local four-seat test harness or simple legal-action bots for playtesting; stronger computer opponents are a later feature unless already supported by the project.

Suggested milestones:
1. MCR tiles, turn/claim engine, legal wins, full scoring and baseline tests.
2. Four-hand match, seat rotation, shared discard history, mystic selection and guardian selection.
3. Twelve personal powers with isolated tests; then sixteen guardian rules and interaction tests.
4. Multiplayer synchronization, hidden-information tests and reconnect/replay support.
5. Table UX, power interfaces, score breakdown, visual reference and optional hints.
6. End-to-end playtests and balance telemetry; retain a record of provisional rulings and designer feedback.

## 11. Acceptance criteria and test plan

- Standard MCR fixtures validate all 81 fan, representative exclusions, special hands, flower thresholds, winning provenance, seat/prevailing winds and both payment methods.
- Match always ends after four hands; every player deals once, even on exhaustive draws. Only one guardian rule per hand; all four guardians appear in order.
- Selection deals twelve distinct offers, three per player; choices are private until simultaneous reveal. Powers refresh between hands and cannot be used twice except the specified second stage of Reserve.
- Tile conservation holds after every action, power, discard claim, flower replacement, kong, win and hand transition. Validate ordinary hand sizes at phase boundaries; never allow a negative wall or duplicate ID.
- Prophecy preserves chosen top-four order; Deep Sight puts exactly seven unchosen candidates at the tail; no arbitrary intermediate placement. Recall removes only an available older discard.
- Transmutation commits all outgoing tiles before replacement visibility; Abundance chooses after drawing; Reserve holds one extra tile privately and redeems at most once.
- Reclamation verifies exactly three exchanges, required two recovered tiles in a legal new meld, and no ordinary draw/discard under the provisional correction.
- Confluence requires two of the last six available discards in one meld and exactly two sequential public discards; test competing claims on the second only.
- Treasure Hunt stops on first match, or eight misses then normal draw; test success at positions one and eight, failure, and short wall. Swift Wind grants one normal turn only when discard unclaimed. Illusion rejects out-of-range ranks, forbidden tiles and invalid virtual wins.
- Each of the sixteen guardian rules has positive and negative tests. Test every mystic/guardian pair (192 pairings) where legal, including draw modifiers, restrictions, scoring additions, opening effects and competing claims. Explicitly verify powers do not recurse or amplify each other.
- Guardian bonus points count toward the minimum where specified; Long Winter requires twelve qualifying points. Patience, Trial by Combat and Still Waters constrain actions and win validation consistently.
- Hidden information does not appear in opponent payloads, hints, replay views or UI state. Simultaneous selections and claim arbitration do not depend on network timing.
- Scoring reference examples, hand builder and live game produce consistent results from the same scoring definitions. Optional hints can be disabled without affecting legal play.
- Automated randomized/legal-play simulations check invariants and reach match completion without deadlocks. Record seeds for reproducible failures.

## 12. Designer decisions still open

The following are explicit defaults to allow implementation to proceed, not final approved game rules. Keep them centralized and easy to revise; surface them in the prototype notes.

| Decision | Proposed default / issue |
|---|---|
| Original mixed-chow exception | Any player can claim a legal same-suit chow; exact intended exception needs confirmation. |
| Mystic offering and visibility | Three unique private choices per player, choose after opening hand, simultaneous public reveal. |
| Reclamation tile count | Three-for-three, no draw and no discard. Designer explicitly removed the draw; omitting the discard is the proposed correction. |
| Reweaving and concealment | No kong dismantling initially; preserve exposure history. Clarify if full concealment can be restored. |
| Reserve | One private reserve tile, one later redemption before normal draw, then empty. |
| Confluence claim window | Two discards; only second immediately claimable. |
| Recovered-tile wins | Treat qualifying own-turn acquisitions as self-drawn, not a historical discarder payment. |
| Illusion scope | One concealed numbered tile, no wrapping, legal virtual multiplicity. |
| Flower and wall-edge rules | Use documented deterministic prototype policies in section 7.3; verify against intended MCR behavior and designer preferences. |
| Opening dealer timing | No normal draw on East's initial 14-tile turn; draw-replacing powers wait for a normal draw. |
| Match ties | Shared victory; no extra hand. |
| Additional guardian cards and balance | All drafted for playtesting; do not treat numerical balance as established. |

Do not reopen settled creative decisions merely to simplify development: keep the shared discard pool, four-hand match, all twelve mystic powers, all sixteen guardian rules, and complete MCR scoring catalogue. If a power conflicts with a rules invariant or cannot be implemented as written, document the conflict and use the explicit provisional ruling or request a designer decision. Do not silently remove a power or change its strength.
