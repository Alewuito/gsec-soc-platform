---
name: using-git-worktrees
description: Use when developing features or experiments in clean, isolated git worktrees without disrupting the active branch.
---

# Using Git Worktrees Skill

## Overview
Git worktrees allow an agent to develop features or run tests on isolated branches in distinct directories, avoiding messy stashes, accidental overwrites, or broken workspace state.

## Worktree Lifecycle
1. **Creation**:
   ```bash
   git worktree add -b feature/<name> ../worktrees/<name> main
   ```
2. **Execution**:
   Navigate into the dedicated worktree directory, install dependencies if needed, and execute tasks.
3. **Completion & Cleanup**:
   After merging or PR submission:
   ```bash
   git worktree remove ../worktrees/<name>
   ```
