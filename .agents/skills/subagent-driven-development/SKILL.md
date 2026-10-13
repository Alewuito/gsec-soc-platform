---
name: subagent-driven-development
description: Use when delegating complex, isolated engineering tasks to specialized subagents with strict review gates.
---

# Subagent-Driven Development Skill

## Overview
Decomposes large implementation plans across independent subagents. Each subagent operates within a strictly defined scope and workspace, executing its task and reporting back for review.

## Subagent Lifecycle
1. **Scope Definition**: The coordinator agent specifies exact files, interfaces, and expected test suites for the subagent.
2. **Context Isolation**: Only relevant contracts, models, and specifications are dispatched to the subagent to prevent context degradation.
3. **Execution Gate**: The subagent executes using `superpowers:test-driven-development`.
4. **Verification & Audit**: The coordinator reviews the subagent's changes via diff inspection before committing the work into the main branch.
