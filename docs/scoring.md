# Scoring sources and verification

Baseline: *Mahjong Competition Rules*, World Mahjong Organization / World Mahjong Contest Center, second edition, first printing, December 2014, ISBN 962-8785-33-8. The colophon in the [Chinese/English scan](https://mahjongclublausanne.ch/wp-content/uploads/2024/03/Greenbook2021_Chinese-EN.pdf) identifies that edition, despite the scan's 2021 filename. Printed pp. 19–23 cover winning forms, minimum points, payments and combination principles; Appendix 1, printed pp. 30–55, defines the 81 fan and exclusions. The supernatural rules are the explicit prototype-v1 extensions in the project specification.

The pinned TypeScript implementation is masaue's [jan-js-lib](https://github.com/masaue/jan-js-lib), upstream commit `a09921865554cdd216b562b676a8a2f2e891753e`, package 2.0.0, Copyright 2021 masaue, Apache-2.0. It is vendored with its license and copyright headers. The 446 upstream regression cases remain in `tests/vendor`; imports were adapted to Bun and the local source paths. These tests include scoring combinations and helper-level negative cases. They are useful evidence, not a substitute for application fixtures and rule review.

Local changes to upstream files:

- Type-only imports satisfy the project's strict TypeScript module configuration.
- `Hand.completableList` uses a structural rejection filter before its original completeness check. This avoids repeatedly exploring impossible waits, especially with kongs. All original regressions remain passing.

The project adapter adds unique physical identity and hand-size validation, flower handling, explicit context validation, one-rank Illusion and virtual multiplicity checks, prototype exposure-history policy, guardian restrictions and bonuses, and zero-sum payments. It evaluates candidate decompositions separately and applies guardian chow bonuses to the same decomposition being scored. A highest-chow grouping is never combined with another grouping's base fan.

`tests/engine/scoring-fixtures.json` preserves 35 full-hand input/expected-output fixtures extracted from the Apache-licensed upstream MCR tests. One upstream example contains five copies of 6-circles. The application regression explicitly rejects it and supplies a valid independent All Even Pungs fixture instead. Other project fixtures fill the remaining catalogue coverage: every one of the 81 fan has a complete-hand expected-award case, with additional checks for invalid identity, virtual rank, thresholds, payments, and guardian restrictions.

`src/lib/scoring/examples.json` is generated from those reviewed fixtures using `GENERATE_SCORING_EXAMPLES=1 bun test tests/engine/scoring.test.ts`. Generation is explicit; normal tests do not modify it. The reference displays these example hands and links them into the hand builder. They demonstrate the named fan and may also award other compatible patterns. Do not confuse a named fan's value with the whole hand's final score.

The summaries in `descriptions.ts` are original concise descriptions, not copied rulebook pages. Tile-combination examples, source citations, current exclusions, and final score explanations must be reviewed when changing scoring rules. Keep the original regression interpretation stable or version the engine before altering a persisted game's scoring.

Reference edge cases: printed p. 4 / §3.4.6 (also §3.6.3) define South as the seat to East’s right, so Passing Flame transfers to the next seat in normal East→South→West→North order. Appendix 1, printed p. 55 / Flower Tiles, distinguishes a flower replacement from a kong replacement: flower-mediated wins do not earn Out with Replacement Tile. The engine records this provenance separately and tests final-wall draws both with and without intervening flowers.

[The source-reference index](scoring-references.json) maps every catalogue ID and full-hand fixture pattern to its numbered Appendix 1 fan and the printed two-page spread containing its definition. The index records the pinned edition and source URL; a test checks all 81 mappings. Printed page numbers differ from the PDF viewer’s page index because the scan contains multiple languages and two printed pages per PDF page.
