---
name: verification-before-completion
description: Use before claiming any task is complete, fixed, or passing - requires executing full verification commands and reviewing evidence before asserting success.
---

# Verification Before Completion Skill

## The Iron Law
```
NO COMPLETION CLAIMS WITHOUT FRESH VERIFICATION EVIDENCE.
```
Never say "it should work now" or "the tests probably pass". Run the actual command and check the exit code.

## The Gate Protocol
Before stating that a task, bug fix, or feature is complete:

1. **IDENTIFY**: What exact terminal command or test suite proves the system works?
2. **RUN**: Execute the complete command in the current environment.
3. **READ**: Inspect the terminal output, check exit codes, verify zero test failures.
4. **ASSERT WITH EVIDENCE**: Present the raw output or status summary to the user alongside your completion statement.

## Verification Checklist
- [ ] Unit & Integration Tests: Exit code 0, 0 failures.
- [ ] Build & Type Checking: `tsc` / `go build` succeeds without warnings.
- [ ] Linting & Formatting: Linter passes cleanly.
- [ ] Requirements Fulfillment: Each line item of the original specification is validated.
