
## 2026-08-14 — Gate chained after commit with `;` (again)
Ran `check-pool | tail ; git add ; git commit ; git push` as one command. `;` runs every
step regardless of exit code, so a FAILED gate (ledger-missing escalated to hard) still got
committed AND pushed to prod. The img swaps were correct, but shipping with a red gate is the
violation. RULE: run `node scripts/check-pool.mjs` as its OWN Bash call, READ "✅ PASS" in the
output, and only THEN run a separate commit call. Never join gate and commit with `;` or `&&`
in the same invocation. (Reinforces memory gesso-gate-before-commit.)

## 2026-12-23: checking a release the way a player meets it
- Open a shared link (`/?w=…`) as well as a round. Lessons load on demand, so a page can look finished and still miss its lesson.
- Try a round with each question missing. The round screen once assumed every work asks for a date.
- A new test goes in both `test` and `test:ci`; they are separate lists in `package.json`.
- Place means where the work was made. Never fill it from the artist's nationality or the museum's country.
- Read the role beside a museum credit ("Close to", "Seal of", "Poet"). A name alone is not the maker.
- Run the checks on the Node version GitHub uses (20, see `.github/workflows/ci.yml`). A newer local Node hides failures.
