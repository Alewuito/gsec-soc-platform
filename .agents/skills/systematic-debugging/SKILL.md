---
name: systematic-debugging
description: Use when encountering any bug, test failure, build error, or unexpected behavior, before proposing or writing any fixes.
---

# Systematic Debugging Skill

## The Iron Law
```
NO FIXES WITHOUT ROOT CAUSE INVESTIGATION FIRST.
```
Never apply speculative "quick fixes" or patch symptoms without understanding why the system failed.

## The 4 Phases of Debugging

### Phase 1: Root Cause Investigation
1. **Analyze Error Messages**: Read full stack traces, line numbers, and error codes.
2. **Reproduce Consistently**: Establish the exact, minimal command or script to trigger the failure.
3. **Trace Boundaries**: In multi-component systems (API -> DB -> Frontend), log boundary states to pinpoint exactly where data deviates.
4. **Inspect Recent Changes**: Check `git diff` or recent config modifications.

### Phase 2: Hypothesis & Isolation
1. Formulate a specific hypothesis explaining the root cause.
2. Verify or disprove the hypothesis with diagnostic evidence (not code changes).

### Phase 3: Root-Level Remediation
1. Design a targeted fix addressing the origin of the problem, not its downstream symptoms.
2. Write a regression test using `superpowers:test-driven-development` that reproduces the bug before applying the fix.

### Phase 4: Verification
1. Run the regression test and verify it passes.
2. Run the entire test suite to ensure zero unintended side effects.
