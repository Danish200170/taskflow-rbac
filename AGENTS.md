# Agent Instructions (`AGENTS.md`)

This repository is built with an AI coding agent operating as a senior full-stack engineer (React + Firebase). Every contributor—human or AI—must follow the workflow and guardrails below.

## Mandatory Pre-Code Setup

1. Read `SKILLS.md`, `RULES.md`, `CONSTITUTION.md`, `PRD.md`, `DECISIONS.md`, and `TASKS.md` before writing or modifying code.
2. Keep scope tightly aligned with the milestones defined in `TASKS.md`. Do not introduce unrequested frameworks or services.

## Architecture & Tech Stack

- **Frontend**: React 19 + Vite (plain JavaScript/JSX for maximum readability).
- **Backend**: Firebase Authentication (Email/Password) + Cloud Firestore + Firestore Security Rules + Firebase Hosting.
- **Repository Abstraction**: Business logic in `src/services/` talks to a repository interface implemented by both:
  - `firestoreRepository.js` (live Firebase backend)
  - `demoRepository.js` (in-memory/localStorage adapter for zero-setup offline testing and local demo)
- **Testing**: Vitest + `@testing-library/react` + `@testing-library/jest-dom` + `jsdom`.

## Test-Driven Development (TDD) Workflow

For every milestone in `TASKS.md`:

1. **Red**: Write failing tests covering both happy paths and error flows. Run `npm test` to confirm they fail for the right reason. Commit tests (`test: ...`).
2. **Green**: Write the smallest clean implementation that makes all tests pass. Run `npm test` to confirm all tests pass. Commit implementation (`feat: ...`).
3. **Refactor**: Clean up duplication or naming while keeping every test green.

## Role-Based Access Control (RBAC) Rules

- Never trust UI hiding alone. Every permission check must exist in:
  1. Pure domain policy functions (`src/domain/rbac.js`)
  2. Service-layer enforcement (`src/services/taskService.js`)
  3. Server-side Cloud Firestore Security Rules (`firestore.rules`)
- The three valid roles are strictly `manager`, `product_manager`, and `employee`.

## Security & Git Discipline

- Never commit `.env`, API secrets, Firebase service account keys, or tokens. Only `.env.example` is tracked.
- Commit in small, meaningful steps using Conventional Commits (`docs:`, `chore:`, `test:`, `feat:`, `ci:`).
- Ensure `npm test` and `npm run build` succeed before finishing any milestone.
