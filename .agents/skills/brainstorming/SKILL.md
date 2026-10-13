---
name: brainstorming
description: Use before any creative work - creating features, designing components, adding functionality, or planning new architecture before touching code.
---

# Brainstorming Skill

## Overview
This skill discovers what the user actually wants and why before anything gets built. Agents often assume requirements are simple; this skill teases out the real intent, non-goals, and constraints.

## The Conversation Protocol
1. **Initial Assessment**:
   - If the request is trivial and 100% specified ("change button color to blue"), execute immediately.
   - If non-trivial design or architecture choices exist, initiate the brainstorming dialogue.
2. **One Question at a Time**:
   - End each turn with a single, clear, focused question.
   - Do not overwhelm the user with multi-bullet lists of questions.
3. **Core Areas to Uncover**:
   - **Goals**: What does success look like?
   - **Anti-goals**: What must this NOT do?
   - **Prior Art & Existing Conventions**: What tech stack or existing patterns are we adhering to?
   - **Edge Cases**: What could go wrong under stress?
4. **Deliverable**:
   - Once aligned, summarize the design into a concise specification document saved to `docs/superpowers/specs/<feature-name>.md`.
   - Never write production code during the brainstorming phase.
