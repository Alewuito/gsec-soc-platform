---
name: using-superpowers
description: Use when starting any conversation or task - establishes how to discover, prioritize, and invoke skills before taking any action or generating code.
---

# Using Superpowers

This skill establishes the foundational engineering discipline for AI agents across Antigravity, OpenCode, and Cursor.

## The Iron Rule
**Invoke relevant skills BEFORE any response, exploration, or code generation.**
If there is even a 1% chance a skill applies to what you are doing, you must load and execute that skill.

## Skill Priority Matrix
When multiple skills apply, process skills take precedence over implementation skills:

1. **New Feature / Creative Idea:**
   `superpowers:brainstorming` -> `superpowers:writing-plans` -> `superpowers:executing-plans` (or `subagent-driven-development`)
2. **Bug Fix / Failure:**
   `superpowers:systematic-debugging` -> `superpowers:test-driven-development` -> `superpowers:verification-before-completion`
3. **Writing Code:**
   `superpowers:test-driven-development` (Strict Red-Green-Refactor)
4. **Finishing a Task:**
   `superpowers:verification-before-completion` (Evidence before assertions)

## Red Flags (Things to Stop Immediately)
- Writing code before clarifying requirements.
- Writing code before writing a failing test.
- Attempting to fix a bug without isolating the root cause first.
- Claiming a task is complete without running the verification commands and showing fresh terminal output.
