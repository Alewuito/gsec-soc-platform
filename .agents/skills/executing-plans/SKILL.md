---
name: executing-plans
description: Use when executing an implementation plan task-by-task with strict checkpoint tracking.
---

# Executing Plans Skill

## Overview
Guides the sequential execution of a verified implementation plan. Ensures each task is completed, tested, and checked off before moving to the next.

## Execution Rules
1. **Load Plan**: Read the designated plan file in `docs/superpowers/plans/`.
2. **Sequential Focus**: Work strictly on the current unchecked task. Do NOT look ahead or combine tasks.
3. **Enforce TDD**: Every code change in a task must follow `superpowers:test-driven-development`.
4. **Checkpoint Updating**:
   - Once a task's tests pass and verification succeeds, mark its checkboxes (`- [x]`).
   - Emit a concise progress summary to the operator.
5. **Branch/Commit Discipline**: Commit changes at task boundaries with clear semantic messages.
