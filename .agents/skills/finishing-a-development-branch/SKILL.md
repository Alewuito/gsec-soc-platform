---
name: finishing-a-development-branch
description: Use when wrapping up work on a git branch before merging, opening a PR, or cleaning up worktrees.
---

# Finishing a Development Branch Skill

## Overview
Guarantees that a completed branch is clean, fully verified, and ready for integration into the main codebase.

## Checklist
1. **Fresh Full Verification**: Run all linters, compilers, and test suites via `superpowers:verification-before-completion`.
2. **Git Status Hygiene**: Verify no untracked files, debug logs, or commented-out code remain.
3. **Commit Cleanliness**: Ensure commits are organized with clear descriptive messages.
4. **Integration**: Merge or submit a Pull Request following project standards.
