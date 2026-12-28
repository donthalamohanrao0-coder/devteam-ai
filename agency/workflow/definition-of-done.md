# Definition of Done

## A task

- Its acceptance criteria are met and the evidence in the task plan exists.
- Only owned files were changed (or an explicit transfer).
- `npm run typecheck` and `npm run lint` show no errors from your files. Report errors in others' files to their owner.
- Loading, empty, error and keyboard behaviour handled where there is UI.
- No fixtures, stray logs or commented-out code.
- Anyone depending on it has been told, in handoff format.
- Marked completed in the native task list only now.

## A defect

Reproduced → fixed by the owner → retested by Sophia → result recorded. Regression test added where practical.

## The build

All tasks complete; `lint`, `typecheck`, `test`, `build`, `test:e2e` run and pass on the integrated code; app verified running with seeded data; persistence checked after restart; acceptance criteria reviewed one by one; limitations written down.
