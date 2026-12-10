# AETHER — Universal Intelligence Platform

AETHER is the planned Android-first, cross-platform intelligent workspace. This repository is its staged implementation home.

## Product direction
- Responsive web application first, installable Progressive Web App (PWA) on Android.
- Cloud-ready architecture designed for future native Android and desktop clients.
- Browser development workspace: project explorer, editor, terminal/preview integration, and GitHub workflows.
- AI coding agent with plan → inspect → edit → verify workflow.
- Secure sandboxed execution, pre-execution static checks, runtime testing, and deployment safeguards.
- Modular intelligence domains, including learning/self-development and animal biology/behavior research.

## Current status
This first milestone establishes the frontend application shell and PWA/build foundation. A visible module is not considered implemented until its backend, security controls, tests, and documentation exist.

## Development
```bash
npm install
npm run dev
npm run typecheck
npm run build
```

## Milestones
1. App shell, responsive UI, PWA foundation, accessibility.
2. Authentication, project storage, and user settings.
3. Browser IDE and secure execution service.
4. AI coding agent, tool permissions, and task history.
5. Static pre-execution verification plus runtime tests.
6. GitHub integration, deployment pipeline, monitoring, and security hardening.
7. Expandable intelligence modules.

## Security principles
Never execute untrusted code on the application server without isolation. Keep secrets server-side, validate inputs, apply least-privilege permissions, and distinguish static analysis from actual runtime verification.
