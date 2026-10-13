---
name: test-driven-development
description: Use when implementing any feature, bugfix, or refactoring, before writing any implementation code.
---

# Test-Driven Development (TDD) Skill

## The Iron Law
```
NO PRODUCTION CODE WITHOUT A FAILING TEST FIRST.
```
If you wrote implementation code before writing a test that failed as expected, delete that implementation code immediately and start over.

## The Red-Green-Refactor Cycle

1. **RED (Write Failing Test)**:
   - Write one focused test demonstrating the expected behavior or reproducing the bug.
   - Run the test suite and confirm it **fails** specifically due to the missing functionality (not a syntax error or broken import).
2. **GREEN (Minimal Implementation)**:
   - Write the simplest, most minimal production code necessary to pass the test.
   - Run the test suite and confirm it **passes** cleanly.
3. **REFACTOR (Clean Up)**:
   - Clean up code, remove duplication, and improve architecture while keeping all tests passing.
4. **Repeat**:
   - Move to the next test or task in the plan.
