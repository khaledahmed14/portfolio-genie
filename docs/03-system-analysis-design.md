# 3. System Analysis & Design

## 3.1 Problem Statement & Objectives
- **Problem Statement:** Non-web developers (Mobile, Flutter, Cybersecurity, Embedded, AI) often lack the web frontend skills or time needed to design, code, and deploy a personal portfolio, while raw AI tools struggle without structured context.
- **Objectives:** Deliver a guided web application that collects structured developer data and GitHub repos, applies user theme/layout preferences, and generates a clean, deployable portfolio.

---

## 3.2 High-Level Software Architecture

```mermaid
flowchart LR
    User[Developer / User] --> FE[React + TypeScript Frontend\nVercel]
    FE -->|REST APIs| BE[Node.js Backend\nRailway]
    BE -->|Read/Write| DB[(MongoDB Atlas)]
    FE -->|Fetch Repos| GH[GitHub API]
    BE -->|Primary / Fallback| AI[Google Gemini API]
    AI -->|Fallback on Failure| FB[Built-in Template Engine]