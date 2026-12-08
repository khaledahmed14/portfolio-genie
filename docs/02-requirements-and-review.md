# 2. Literature Review & Requirements Gathering

## 2.1 Literature Review & Context
- **Existing Approaches:**
  1. *Manual Static Coding:* Offers full control but requires HTML/CSS/JS expertise and significant setup time.
  2. *Generic Website Builders:* Often bloated or poorly tailored to software developers and GitHub repositories.
  3. *Raw Prompting in General AI Chats:* Produces inconsistent structure, broken links, or hallucinated experience when not fed structured context.
- **PortfolioGenie Advantage:** Combines guided structured intake, verified GitHub repository metadata, explicit theme/section constraints, and strict JSON schema generation (`html`, `css`, `js`, `summary`) with safe fallback rendering.

---

## 2.2 Stakeholder Analysis

| Stakeholder | Role / Interest | Key Needs |
| :--- | :--- | :--- |
| **Developers (End Users)** | Primary users building portfolios | Fast setup, GitHub repo sync, customizable theme/sections, reliable portfolio output |
| **Recruiters / Visitors** | Viewers of generated portfolios | Clean, responsive, accessible portfolio pages with working project and contact links |
| **DEPI Instructors & Evaluators** | Academic & technical reviewers | Clear architecture, modular code, complete documentation, live deployment, and infographic|
| **Development Team** | Builders and maintainers | Clear module boundaries, GitHub collaboration, environment isolation, and error logging |

---

## 2.3 User Stories & Use Cases

- **US-01 (Authentication):** As a developer, I want to register, log in, and recover my password so my portfolio data is securely associated with my account.
- **US-02 (Profile Intake):** As a developer, I want to enter my name, title, bio, skills, avatar, and social links in a guided form.
- **US-03 (GitHub Sync):** As a developer, I want to fetch my GitHub repositories automatically so my projects, languages, and star counts appear accurately.
- **US-04 (Customization):** As a developer, I want to reorder sections, toggle dark/light mode, choose colors, and control visible badges/stars/contact form options.
- **US-05 (AI Generation & Preview):** As a developer, I want the system to generate and preview my portfolio cleanly, falling back smoothly if AI services are busy.
- **US-06 (Portfolio Management):** As a developer, I want to save and revisit my generated portfolios from my account.

---

## 2.4 Functional Requirements
- **FR-01:** User registration, login, logout, session validation, and password recovery.
- **FR-02:** Intake form persistence and validation for profile fields and external/social URLs.
- **FR-03:** GitHub API integration to retrieve public repository details (name, description, language, stars, URL).
- **FR-04:** Configuration state management for theme colors (`primaryColor`, `secondaryColor`, `backgroundColor`), `darkByDefault`, `projectCount`, and section toggles.
- **FR-05:** Backend AI generation endpoint producing validated JSON (`html`, `css`, `js`, `summary`) with avatar enforcement and fallback template generation.
- **FR-06:** CRUD/retrieval operations for saved user portfolios in MongoDB Atlas.

---

## 2.5 Non-Functional Requirements
- **NFR-01 (Performance & Timeout Tolerance):** Support long-running AI generation requests up to 10 minutes (`600,000 ms`) without premature connection drops.
- **NFR-02 (Reliability):** Automatic failover across primary Gemini model, secondary Gemini model, and built-in HTML/CSS/JS template.
- **NFR-03 (Security):** Input sanitization against XSS/unsafe URLs (`escapeHtml`, `toSafeUrl`), prompt injection guardrails, and secret isolation via environment variables.
- **NFR-04 (Usability & Responsiveness):** Responsive UI built with Tailwind CSS supporting both light and dark themes.