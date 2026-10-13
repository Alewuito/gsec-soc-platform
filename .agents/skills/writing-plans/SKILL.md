---
name: writing-plans
description: Use when you have a specification or requirements for a multi-step task, before touching code or making changes.
---

# Writing Plans Skill

## Overview
Deconstructs approved specifications into bite-sized, atomic implementation tasks. The plan must be actionable for an engineer or subagent who has zero previous context about the conversation.

## Plan Guidelines
1. **Target Document**: Save plans to `docs/superpowers/plans/YYYY-MM-DD-<feature-name>.md`.
2. **Decomposition Principles**:
   - **DRY & YAGNI**: Eliminate speculative features; stick strictly to the spec.
   - **File-First Mapping**: Explicitly state which files will be created or modified.
   - **Atomic Tasks**: Each task must have its own standalone test cycle.
3. **Task Structure**:
   Each task in the plan must contain checkable steps:
   - `- [ ] Step 1: Write failing test (TDD RED)`
   - `- [ ] Step 2: Verify test fails as expected`
   - `- [ ] Step 3: Implement minimal code to pass (TDD GREEN)`
   - `- [ ] Step 4: Run full test suite (TDD REFACTOR)`
   - `- [ ] Step 5: Verification check and commit`
4. **Header Format**:
   ```markdown
   # [Feature Name] Implementation Plan
   **Goal:** [One sentence describing the objective]
   **Architecture:** [2-3 sentences about approach]
   **Tech Stack:** [Languages, frameworks, libraries]
   **Spec Reference:** [Link to spec document]
   ```
