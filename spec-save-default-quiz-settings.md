# Spec: Save default quiz settings per certification

Baseline: commit `66e7003`, branch `feat/explain-with-ai-on-submit`. Date: 2026-12-09.

## At a Glance

- A "Save as default" button on the configure view stores the full form state for the current certification.
- Defaults live in a new persisted Pinia store `userQuizDefaults`, keyed by `exam.code`. Local to the browser, no sync.
- On opening the view or switching certification, the saved snapshot is sanitized and applied. Without a snapshot, every field returns to the built-in defaults.
- Controls: Save (becomes a disabled "Saved" state when the form equals the snapshot), Reset (reload the snapshot), Clear (delete it).

## Problem

Quiz configuration lives in component-local refs in `src/composables/useQuizConfiguration.ts` (l.33-45). Nothing is persisted, so every visit starts from hard-coded defaults and the user has to re-select mode, replay mode, count, timer and filters each time.

## Goals and Non-Goals

Goals
- Persist the configure-view settings per certification, restored on the next visit.
- Explicit user control: save, reset to saved, clear.

Non-goals
- No sync with accounts, no lambda, validator, `useAccount` or export/import changes (D1, D6). Sync is deferred, not rejected (D18). Open questions for that later work: whether clearing a snapshot syncs as a deletion (tombstone), and whether a merge keeps the newest snapshot per certification or per field. D1 and D9 would then be revisited, since the guest stash would remove the carry-over between accounts.
- No automatic saving on Start or on change (D2).
- No clearing of defaults by progress reset, reset-all, or sign-out (D9).
- No notice when stale values are dropped (D7).

## "User" scope

AGENTS.md says "no accounts", but the code has optional Cognito accounts with sync (`useAccount.ts`, `src/services/remoteSync.ts`, lambdas). AGENTS.md is stale on this point (flagged, not fixed here). Decision: "user" means whoever uses this browser. Defaults carry over between accounts signing in and out in the same browser (accepted, D1, D9). Data is non-sensitive UI preferences, so no security hard block applies.

## Data Model

New store `src/stores/userQuizDefaults.ts`: `persist: true`, state `byExamCode: Record<string, QuizDefaultsSnapshot>`. Actions: `save(examCode, snapshot)`, `clear(examCode)`. No format/version/export/import.

`QuizDefaultsSnapshot` (type in `src/types.ts`, reusing the existing mode, replay and match types):

| Field | Source ref in `useQuizConfiguration.ts` |
|---|---|
| `mode` | `mode` |
| `replayMode` | `replayMode` |
| `count` (`number \| 'all'`) | `count` |
| `timerEnabled`, `timerMinutes` | `timerEnabled`, `timerMinutes` |
| `includeMatchMode` | `includeMatchMode` |
| `includeGroups`, `excludeGroups` (`Record<group, {values, match}>`) | same names |
| `selectedTopics` | `selectedTopics` |

The snapshot is the whole form, including preparation fields hidden in exam mode (D4, D15).

Each stored entry also carries `updatedAt` (epoch ms, set by `save`). It is the only sync-ready element in this spec (D18): it lets a later sync keep the newest snapshot per certification. It is not part of the form, so it is excluded from `normalizeForm` and ignored by `sanitizeSnapshot`.

## Technical Design

### Pure module (new, e.g. `src/utils/quizDefaults.ts`)

- `sanitizeSnapshot(raw: unknown, context): FormState`. Treats `raw` as untrusted (D16): every field is shape-checked and falls back to its built-in default when invalid or missing. Then (D7, D11):
  - drop theme groups and values not declared in `cert.themes`, and topics not in `availableTopics`;
  - clamp `timerMinutes` to [1, 9999];
  - clamp `count` against the filtered pool (`matchingCount`), not the whole pool, using the shared pure function `clampCount` (`src/utils/clampCount.ts`, rule taken from `CountPicker.vue` l.18-40). After step 2, `clampCount` is the only place the count is clamped (D19);
  - fall back to replay `'all'` whenever the saved replay mode has an empty pool, in preparation and in exam mode (the exam rule is the existing `examReplayAvailability` logic).
- `normalizeForm(form, context)`: sorted theme values, fixed key set per `cert.themes`, count clamped as above. Used for equality only (D12).
- `buildDefaults(cert)`: built-in defaults recomputed per cert (`count` from `exam.totalQuestions`, `timerMinutes` from `exam.timeLimitMinutes`).

### Composable `useQuizConfiguration`

- One `applyDefaults(certCode)` function replaces the body of the current `watch(certCode)` (l.47-57) and the initial state setup. It is called at setup and on every `certCode` change (D8, D13). With a snapshot: `sanitizeSnapshot`. Without: `buildDefaults` for all fields, including mode, replay and match mode (behavior change: today these carry over between certs).
- The exam-mode replay watch (l.235-239) is not immediate and can override apply. Ordering must be settled in this step and covered by tests (D14).
- Apply relies on the router guard having awaited `ensureCertLoaded` before the view is created (`src/router/index.ts` l.39-45). `cert` is defined at setup.
- New exposed state and actions: `hasSnapshot`, `isSaved` (normalized form equals `normalizeForm(sanitizeSnapshot(snapshot))`, D12), `saveDefaults()`, `resetToDefaults()`, `clearDefaults()`.
- Consequence of D12: when sanitizing dropped a stale value, Save reads "Saved" although storage still holds it, until the user changes something and saves.

### View `QuizConfigureView.vue` (D5)

- Save button: enabled when the form differs from the snapshot or no snapshot exists. When `isSaved`, it shows a disabled "Saved" label. No separate toast.
- Reset: shown only when a snapshot exists and the form differs. Reloads the sanitized snapshot into the form.
- Clear: secondary text action, shown only when a snapshot exists. Deletes the snapshot. The form is left as is.
- Rules from AGENTS.md: texts in `src/texts/en.ts`, colors from `tokens.css` custom properties, icons in `src/components/icons/`, no source comments. If a dynamic class family is introduced, safelist its prefix in `src/vite/purgecss.ts`. Extract the controls into their own component if they have their own state or styling.

## Edge Cases

| Case | Behavior |
|---|---|
| Saved replay `wrong`/`flagged`/`unattempted` now matches 0 (progress reset, sign-in) | Apply uses `'all'` (D11) |
| Theme value/group or topic removed from the bundle | Dropped on apply, stored snapshot untouched (D7) |
| Saved count above the filtered pool | Clamped (D7) |
| Hand-edited or older snapshot shape | Per-field fallback, never throws (D16) |
| Save clicked in exam mode | Whole form saved, hidden prep fields included (D4) |
| Switching cert with no snapshot | All fields return to built-ins (D13) |
| Different account in the same browser | Inherits defaults (D1, D9) |

## Testing Strategy (D10, D14)

Table-driven, with fixtures in dedicated files (not inline literals); behavior only, no copy assertions.
- `userQuizDefaults.test.ts`: save, clear, per-cert isolation, persistence round-trip into a fresh Pinia.
- `quizDefaults.test.ts` (pure): sanitize cases (unknown themes/topics, clamps, replay fallback, invalid and missing shapes), normalized equality.
- `useQuizConfiguration.test.ts`: apply on init, apply on cert switch with and without a snapshot, `isSaved` flag, replay fallback ordering with the exam-mode watch.
- One Playwright e2e: configure, save, reload, same settings (helpers in `e2e/helpers/quiz.ts`).
- Not required: a `QuizConfigureView` test.
- Run `npm run lint && npm run typecheck && npm run test` before considering a step done.

## Decisions Log

| ID | Topic | Decision | Rationale | Source | Date |
|---|---|---|---|---|---|
| D1 | User scope | Per browser, local only, no sync | Avoids a 4th sync document (types, validator, lambdas, `useAccount`) | Interview | 2026-12-09 |
| D2 | Save trigger | Explicit "Save as default" button | User keeps control, one-off tweaks do not overwrite defaults | Interview | 2026-12-09 |
| D3 | Saved fields | Everything: mode, replay, count, timer, filters, match mode, topics | User choice | Interview | 2026-12-09 |
| D4 | Exam-mode save | Save the full form state, hidden prep values included | One rule: the snapshot is the form | Interview | 2026-12-09 |
| D5 | Controls | Save becomes disabled "Saved"; Reset only when snapshot exists and form differs; Clear only when snapshot exists; no toast | Removes overlap between confirmation and disabled state | Interview | 2026-12-09 |
| D6 | Storage | New store `userQuizDefaults`, `byExamCode`, persisted, no format/version/export | Same keying as progress; nothing consumes export while sync is out of scope | Interview | 2026-12-09 |
| D7 | Staleness | Sanitize silently per field on apply, stored snapshot untouched | Matches existing clamping behavior, no extra UI | Interview | 2026-12-09 |
| D8 | Apply timing | Apply at init and on every cert change; no snapshot means built-in defaults for all fields | Per-cert settings. Equality part superseded by D12 | Interview | 2026-12-09 |
| D9 | Lifecycle | Nothing else clears defaults (no progress reset, reset-all, sign-out coupling) | Defaults are preferences, not progress | Interview | 2026-12-09 |
| D10 | Tests | Store + pure sanitize unit tests and one Playwright e2e | Behavior-focused. Amended by D14 | Interview | 2026-12-09 |
| D11 | Replay fallback | Fall back to `'all'` whenever the saved replay pool is empty, in both modes | Avoids a dead-end form with Start disabled | Red Team | 2026-12-09 |
| D12 | Equality | Compare `sanitize(snapshot)` with a normalized form (sorted values, fixed keys, count clamped by `clampCount`) | Child components rewrite the form after apply, so a raw comparison would not converge. Supersedes the raw-snapshot part of D8 | Red Team | 2026-12-09 |
| D13 | Cert switch | Without a snapshot, reset all fields including mode, replay and match mode | User: "settings should be saved by certification". Interpreted as no carry-over between certs | Red Team | 2026-12-09 |
| D14 | Composable tests | Add table-driven tests in `useQuizConfiguration.test.ts` | The risky logic (apply, equality, watcher ordering) lives there. Amends D10 | Red Team | 2026-12-09 |
| D15 | Hidden fields | Accept: "Saved" and dirty state include hidden prep fields in exam mode | Simplest rule, hidden values are visible and editable in preparation mode | Red Team | 2026-12-09 |
| D16 | Hydration | Sanitize validates each field of the persisted snapshot, no version field | localStorage is a trust boundary; old or edited shapes must not throw | Red Team | 2026-12-09 |
| D17 | Apply before cert load | Discarded: apply relies on the router guard awaiting `ensureCertLoaded` | Guard behavior verified in the code analysis; documented in a test assumption | Red Team | 2026-12-09 |
| D18 | Sync | Local now, sync later. Snapshots carry `updatedAt` now; format/version/export/import, payload type, validator, lambdas and `useAccount` integration wait for the sync work | Adding `updatedAt` costs almost nothing in step 1; the rest has no consumer yet (YAGNI) | Interview | 2026-12-12 |
| D19 | Count clamp | One rule (`clampCount`), applied only in `useQuizConfiguration`; CountPicker's `watch` is removed in step 2 and it becomes a plain input | Avoids two runtime places correcting the same value, and keeps the hidden exam-mode count clamped, since CountPicker is not mounted there | Interview | 2026-12-12 |


## Dependency Graph & Implementation Order

```
[1 Store + sanitize module] -> [2 Composable apply/save/reset/clear] -> [3 View controls + texts] -> [4 e2e]
                                                                                                   \-> [5 AGENTS.md update]
```

Each step is one atomic commit with its tests and implementation together.

1. Store `userQuizDefaults` (entries stamped with `updatedAt`), `QuizDefaultsSnapshot` type, pure module (`sanitizeSnapshot`, `normalizeForm`, `buildDefaults`), `clampCount` extracted as a pure function (CountPicker itself is untouched in this step). Tests: store, sanitize, normalized equality.
2. `useQuizConfiguration`: single `applyDefaults`, `hasSnapshot`, `isSaved`, `saveDefaults`, `resetToDefaults`, `clearDefaults`. The composable also clamps `count` itself whenever `matchingCount` changes, using `clampCount`; the `watch` and inline clamps are removed from `CountPicker.vue`, which becomes a plain input (D19). Tests: apply on init and cert switch, `isSaved`, replay fallback ordering, count clamped when filters shrink the pool, CountPicker tests updated.
3. `QuizConfigureView`: Save, Reset and Clear controls, texts in `en.ts`, theme tokens. Verify manually in both themes and on mobile width.
4. Playwright e2e: configure, save, reload, same settings.
5. AGENTS.md: document the store, the per-cert apply rule, and flag the stale "no accounts" statement.

## Open Flags

- AGENTS.md "no accounts" contradicts the optional-account code. Not fixed by this spec.
- D13 is my reading of a free-text answer ("settings should be saved by certification"). Confirm it.
- Step 2 removes the clamping `watch` from `CountPicker.vue` and moves it into the composable (D19). This touches an existing component and its tests.

## Task Checklist

- [ ] 1. Store `userQuizDefaults` (entries stamped with `updatedAt`), snapshot type, pure module (sanitize, normalize, buildDefaults), `clampCount` extracted; tests
- [ ] 2. `useQuizConfiguration`: `applyDefaults`, `hasSnapshot`, `isSaved`, save/reset/clear; count clamp moved from CountPicker into the composable; composable and CountPicker tests
- [ ] 3. `QuizConfigureView`: Save, Reset and Clear controls, texts in `en.ts`, theme tokens
- [ ] 4. Playwright e2e: configure, save, reload, same settings
- [ ] 5. AGENTS.md: document the store and the per-cert apply rule, flag the stale "no accounts" statement
