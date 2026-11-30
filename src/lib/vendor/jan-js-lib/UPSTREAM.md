# Upstream scoring implementation

Source: https://github.com/masaue/jan-js-lib, commit a09921865554cdd216b562b676a8a2f2e891753e (package 2.0.0).
Copyright 2021 masaue. Apache-2.0; original headers and LICENSE retained.
This is the scoring implementation only, not this project's game engine.
Upstream regression tests are retained in tests/vendor with Bun test imports and local paths.
Local changes are documented in docs/scoring.md; the application adapter additionally validates shape, physical multiplicity, and variant eligibility before accepting awards.
