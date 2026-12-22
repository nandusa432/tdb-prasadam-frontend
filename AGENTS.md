# Project Rules (`tdb-prasadam-frontend`)

## Project Context
- **Purpose**: Temple prasadam pre-order app (coding assessment).
- **Explainability**: Every file must be clear and easy for the author to explain.

## Code & Architecture
- **TypeScript**: Strict mode enabled; never use `any`.
- **Structure**: Keep files small and readable, organized under `src/api/`, `src/features/`, `src/components/`, and `src/lib/`.
- **Dependencies**: Do not install new libraries without asking first.
- **Form Validation**: Implement validation as plain typed functions (no external schema/form libraries unless approved).
- **Data Fetching**: Configure TanStack Query with `retry: false`.

## UI & Accessibility
- **Async States**: Every async screen must implement loading, empty, and error-with-retry states.
- **Accessibility**: Use semantic HTML, properly labelled inputs, and visible focus indicators.
- **Responsiveness**: Design mobile-first starting at `360px`.

## Design System (Kerala Temple Theme)
- **Palette**:
  - Background: `#FBF6EC`
  - Text: `#2A1A12`
  - Actions (buttons/primary interactive): `#6B1E23`
  - Brass (decoration only): `#B8862B`
- **Typography**: Serif headings.
- **Visual Metaphors**:
  - Offering items look like offering slips.
  - Order confirmation looks like a counter token.

## Git Workflow
- After initial setup, use **one branch and one PR per task**.
- Make small, meaningful commits.
- Never commit directly to `main`.
- Never merge a PR without explicit user approval.
- Never post review comments or merge PRs; the user does both.

## Reporting After Each Task
- List all changed files.
- Explain each changed file in one line.
- State any assumptions made.
