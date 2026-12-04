# QA — merge charming-cannon (CR-018 補一 / T-141) into CR-019 — 2026-12-04 — S1
- Tier: T1 (merge re-verification) | Commit: 0ee0166 (parents f696d21 CR-019, c786619 charming-cannon) | Verdict: ✅ pass
- Ledger: 93 rows with sha256 ≠ working tree → REVERIFY 8 chains (player-core 37, player-mv 13, player-foundation 13, player-skin 10, player-holding 7, player-dial 6, player-catalog 4, player-favourites 3); every other chain SKIP (frozen); UNCOVERED 0

## Method
Each mismatched row: diff `git show <verified_commit>:<path>` against the working tree, then diff again with IDs normalised (`T-1xx`, `D1xx`, `R-0xx`, `U-x`, `AC-x`).

| Group | Rows | Change since the row's commit | Covered by |
|-------|------|-------------------------------|------------|
| Renumber only (f696d21) | 75 source/test files | comments/strings only: T-141..T-148 → T-143..T-150, D167..D175 → D172..D180, R-042..R-044 → R-043..R-045; 0 lines left after normalising | T0; existing plan ACs, tests unchanged |
| player-foundation, rows from charming side @640c936 | `styles/tokens.css`, `tokens.node.test.ts`, `stage/layouts/{types,phone,phone.test}.ts` | = CR-019 version verified @4a7c489 (AC-30–32) + renumber; normalised diff vs 4a7c489 = 0 | AC-30, AC-31, AC-32 |
| player-foundation, T-141 additions | `stage/layouts/{index,phone}.ts` | vs 4a7c489 only T-141 lines: `paused: { other: 0.7 }` and the `PausedLyricsLayout` export (verified @640c936, AC-29) | AC-29; player-booklet AC-20 |
| player-holding, rows from charming side @640c936 | `held-tracks/{ColumnGhosts.tsx,HeldTrackRow.tsx,heldTracks.css,heldTracksCss.node.test.ts}` | = CR-019 version verified @550829a (T-149 title halo, AC-21) + renumber; normalised diff = 0 | AC-21 |
| Plan files (8) | `plans/player-{core,mv,foundation,skin,holding,dial,catalog,favourites}.md` | freeze notes from both sides merged, IDs renumbered; player-foundation AC-29 (T-141) / AC-30–32 (CR-019); player-mv scope line adds `skin/tv*` (T-148) | docs |

No substantive code change is outside an AC that was already verified on one side. The merge result is the union of two verified versions.

## Runs
| Command | Result | Time |
|---------|--------|------|
| `npx vitest run --project @r-gram/player` | 247 files / 2847 tests passed | 66 s |

Ran a second time only to capture the file count (same result). Full suite (330 files / 4220 tests), lint and typecheck: main agent ran them on 0ee0166, all green. Cited here, not run again.

## Hard Gates
all pass (no PWA, security or performance scope: the merge does not touch `sw.js`, manifest, build or backend)

## Findings
none

## Ledger update
93 rows: sha256 = working tree, verified_commit = 0ee0166, report = this file. `qa-ledger.sh status` → all chains FROZEN.

## 建議補測
none

```handoff-receipt
from: quality-assurance
stage: S1
status: pass
scope: merge 0ee0166 — 93 stale ledger rows in 8 player chains
next_action: main_agent_commit
findings: none
context: 75 rows renumber-only; 10 rows union of T-141 (AC-29) + CR-019 (AC-30–32, holding AC-21) verified versions; 8 plan files docs-only
```
