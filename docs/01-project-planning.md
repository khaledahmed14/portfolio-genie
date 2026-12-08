# 1. Project Planning & Management

## 1.1 Project Proposal
- **Project Name:** PortfolioGenie (VenomAi)
- **Overview:** An interactive web application designed to automate and simplify the creation of personal developer portfolios using structured user intake, GitHub repository synchronization, live customization, and AI-driven code generation.
- **Objectives:**
  - Eliminate the barrier for non-web developers to launch a clean, responsive portfolio.
  - Provide real-time visual customization before final code generation.
  - Ensure reliable portfolio delivery even during external AI service spikes through multi-model fallback and built-in templates.
- **Scope:** Full-stack web platform covering user authentication, profile/GitHub intake, theme and section customization, AI generation, live preview, and cloud persistence.

---

## 1.2 Project Plan & Milestones

| Phase | Key Activities | Deliverables |
| :--- | :--- | :--- |
| **1. Planning & Management** | Scope definition, task allocation, risk identification, KPI setup | Project proposal, role matrix, milestone plan|
| **2. Literature Review & Requirements** | Evaluating portfolio tools, gathering user stories, functional & non-functional specs | Requirements specification & stakeholder matrix|
| **3. System Analysis & Design** | Architecture design, database schema (ERD), UML diagrams, UI/UX design | Architecture & UML documentation, UI wireframes|
| **4. Implementation & Integration** | Frontend (React/TS/Tailwind), Backend (Node.js), MongoDB Atlas, Gemini AI service | Working source code on GitHub, integrated APIs |
| **5. Testing & QA** | End-to-end flow testing, AI timeout/fallback validation, session/auth verification | Test cases, bug resolution report |
| **6. Deployment & Final Presentation** | Production hosting on Vercel & Railway, documentation, DEPI infographic & slides | Live deployed web app, README/docs, 16:9 infographic |

---

## 1.3 Task Assignment & Roles

| Member | Role | Assigned Responsibilities |
| :--- | :--- | :--- |
| **Khaled** | Team Leader & Full-Stack Lead | Core project architecture, routing/guards, theme setup, MongoDB Atlas database & saved portfolios management, Vercel/Railway deployment, and cross-module integration |
| **Amr** | Frontend / Auth Lead | Sign-in, sign-up, password recovery flow, session/token handling, and user profile management |
| **Heba** | Intake & Data Integration Lead | Developer data intake forms, validation, social link utilities, and live GitHub repository fetching |
| **Mayar** | Customization & Preview Lead | Section ordering, repository count controls, theme/color customization, content toggles, and live preview |
| **Lujain** | AI Generation & Presentation Lead | AI portfolio generation integration, generated portfolio rendering/preview, and demo presentation |

---

## 1.4 Risk Assessment & Mitigation Plan

| Identified Risk | Impact | Mitigation Strategy |
| :--- | :--- | :--- |
| **AI Model High Demand (`503`) or Rate Limits (`429`)** | High | Implemented primary (`gemini-4-hydrogen`) + fallback (`gemini-3.5-flash-lite`) model chain plus a built-in responsive HTML/CSS/JS template fallback (`buildFallback`). |
| **Long AI Generation Duration (6–10 minutes)** | High | Configured 10-minute (`600,000 ms`) dispatcher and fetch timeouts on the backend and aligned frontend status/polling expectations. |
| **Invalid or Unsafe User Links / Avatars** | Medium | Added URL and base64/HTTP avatar sanitization (`sanitizeAvatar`, `toSafeUrl`, `toSocialUrl`, `toMailto`) and HTML escaping (`escapeHtml`). |
| **Session Expiration During Testing** | Low | Documented session refresh/re-login behavior and separated manual database cleanup from active user sessions. |

---

## 1.5 Key Performance Indicators (KPIs)
- **Generation Reliability:** 100% completion rate via AI models or automatic fallback template without user-facing crashes.
- **API Resilience:** Backend handles transient upstream errors with controlled retry attempts (`maxAttempts = 2`) and graceful fallback.
- **Deployment Uptime:** Continuous availability of frontend on Vercel and backend on Railway connected to MongoDB Atlas.
- **User Flow Completion:** Seamless progression from Login → Intake → Customization → Preview/Save.