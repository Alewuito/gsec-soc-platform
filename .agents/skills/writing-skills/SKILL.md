---
name: writing-skills
description: Use when authoring or refining new skills for AI agents following the standardized SKILL.md format.
---

# Writing Skills Skill

## Overview
Applies disciplined engineering practices to writing skills for AI agents. A skill is a repeatable operational procedure, runbook, or domain cheatsheet.

## Standard Skill Directory Structure
```
skills/<skill-name>/
├── SKILL.md          # Required: Frontmatter (name, description) and instructions
├── references/       # Optional: Bulky specs, manuals, contracts (progressive disclosure)
├── scripts/          # Optional: Helper validation scripts
└── examples/         # Optional: Code patterns and fixtures
```

## Frontmatter Requirements
```yaml
---
name: my-skill-name
description: >-
  Action-oriented description of WHAT the skill does and EXACTLY WHEN the agent must trigger it.
---
```

## Core Principles
1. **Progressive Disclosure**: Keep `SKILL.md` under 500-800 words. Place large reference manuals in `references/`.
2. **Actionable Runbooks**: Provide concrete step-by-step instructions rather than philosophical generalizations.
3. **Iron Laws & Red Flags**: State unequivocal rules that prevent the model from cutting corners or guessing.
