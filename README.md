# PortfolioGenie (VenomAi)

An AI-assisted developer portfolio builder that enables developers to create, customize, preview, generate, and manage personal portfolios using structured profile data, live GitHub repository sync, real-time layout/theme customization, and multi-stage AI code generation.

![PortfolioGenie Project Infographic](./src/assets/project-infographic.jpeg)

---

## Table of Contents

- [Project Overview](#project-overview)
- [Core Features](#core-features)
- [System Architecture & Tech Stack](#system-architecture--tech-stack)
- [Documentation Index (DEPI Guidelines)](#documentation-index-depi-guidelines)
- [Project Structure](#project-structure)
- [Installation & Local Setup](#installation--local-setup)
- [Team & Track](#team--track)

---

## Project Overview

**PortfolioGenie (VenomAi)** bridges the gap for developers—especially those outside traditional web development (Mobile, Embedded, Cybersecurity, AI, Data)—who need a production-ready portfolio without building one from scratch or relying on unguided AI prompts.

## Core Features

1. **Authentication & Account Management:** Sign-up, sign-in, session/token handling, password recovery, and user profile management.
2. **Smart Data Intake & GitHub Integration:** Guided collection of developer bio, skills, avatar, and social links, paired with automatic GitHub repository fetching.
3. **Real-Time Customization & Live Preview:** Section ordering, repository count controls, light/dark themes, custom colors, and display toggles with live preview.
4. **AI Portfolio Generation & Fallback:** Generates structured `html`, `css`, `js`, and `summary` outputs via Gemini models with automatic fallback to a built-in responsive template.
5. **Saved Portfolios & Persistence:** Stores user profiles, configurations, and generated portfolios in MongoDB Atlas.

---

## System Architecture & Tech Stack

- **Frontend:** React, TypeScript, Vite, Tailwind CSS — hosted on **Vercel**
- **Backend:** Node.js, REST APIs, `undici` — hosted on **Railway**
- **Database:** **MongoDB Atlas**
- **AI & External Services:** Google Gemini API (`gemini-4-hydrogen`, `gemini-3.5-flash-lite`), OpenAI API (optional), GitHub API

---

## Documentation Index (DEPI Guidelines)

Complete project documentation organized according to the DEPI Project Documentation Guidelines:

1. **[Project Planning & Management](./docs/01-project-planning.md)** — Proposal, timeline & milestones, team roles, risk assessment, and KPIs.
2. **[Literature Review & Requirements Gathering](./docs/02-requirements-and-review.md)** — Domain context, stakeholder analysis, user stories, and functional/non-functional requirements.
3. **[System Analysis & Design](./docs/03-system-analysis-design.md)** — Problem statement, architecture, ERD, database schema, DFD, Sequence, Activity, State, and Class diagrams.
4. **[API Documentation & Deployment Strategy](./docs/04-api-and-deployment.md)** — REST endpoints, AI pipeline details, environment variables, and Vercel/Railway deployment setup.
5. **[Testing, Quality Assurance & User Manual](./docs/05-testing-and-user-manual.md)** — Test plan, test cases, bug resolution log, and end-user guide.

---

## Project Structure

```text
├── assets/
│   └── project-infographic.png
├── docs/
│   ├── 01-project-planning.md
│   ├── 02-requirements-and-review.md
│   ├── 03-system-analysis-design.md
│   ├── 04-api-and-deployment.md
│   └── 05-testing-and-user-manual.md
├── frontend/                   # React + TypeScript + Vite application
├── backend/                    # Node.js + Express/REST API & AI generation service
└── README.md