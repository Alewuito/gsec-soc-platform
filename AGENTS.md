# Agent Engineering Directives & Superpowers

This repository adheres to the **Superpowers Engineering Methodology** and the **GSEC SOC Platform Architecture**.
All AI coding agents (Gemini in Antigravity, OpenCode, Cursor, and Codex) must comply with these guidelines.

## 1. Skill Discovery & Execution
The canonical skills for this workspace reside in:
`file:///.agents/skills/`

Before taking any action, creating features, fixing bugs, or writing code, you **MUST** consult and invoke the corresponding skill:
- **Starting any task:** Consult `.agents/skills/using-superpowers/SKILL.md`
- **Designing features / requirements:** Consult `.agents/skills/brainstorming/SKILL.md`
- **Architectural & task planning:** Consult `.agents/skills/writing-plans/SKILL.md`
- **Executing tasks:** Consult `.agents/skills/executing-plans/SKILL.md`
- **Writing any code:** Consult `.agents/skills/test-driven-development/SKILL.md` (Red-Green-Refactor)
- **Debugging & fixing errors:** Consult `.agents/skills/systematic-debugging/SKILL.md`
- **Verifying completion:** Consult `.agents/skills/verification-before-completion/SKILL.md`
- **Frontend Showstopper & Visual Perfection:** Consult `.agents/skills/tactical-soc-frontend/SKILL.md`
- **GSEC SOC Platform (Go DuckDB + React DVR/Cilium/SOAR):** Consult `.agents/skills/gsec-soc-platform/SKILL.md`

## 2. Non-Negotiable Engineering Rules
1. **No Code Without Tests**: Production code is never written without a preceding failing test demonstrating the behavior.
2. **No Speculative Fixes**: In case of bugs, investigate the root cause first before changing any code.
3. **Evidence Before Assertions**: Never claim a task or bug is resolved without executing the test suite and reviewing the fresh terminal output.
4. **Adherence to Data Contracts**: All communication between the Go backend and React frontend must strictly match the schemas defined in `.agents/skills/gsec-soc-platform/references/api-contracts.md`.
