# 5. Testing, Quality Assurance & User Manual

## 5.1 Test Plan & Test Cases

| Test ID | Scenario | Input / Action | Expected Result | Status |
| :--- | :--- | :--- | :--- | :--- |
| **TC-01** | User Registration & Login | Valid email and password | Account created/authenticated and redirected to dashboard | Pass |
| **TC-02** | GitHub Repository Fetch | Valid GitHub username | Public repositories, languages, and star counts loaded | Pass |
| **TC-03** | Theme & Section Customization | Toggle dark mode, reorder sections, update colors | Live preview reflects changes immediately | Pass |
| **TC-04** | AI Portfolio Generation | Submit intake + config + repos | Returns structured `html`, `css`, `js`, `summary` | Pass |
| **TC-05** | AI Outage / `503` Fallback | Primary & fallback Gemini models return `503` | System smoothly falls back to `buildFallback` template | Pass |
| **TC-06** | Saved Portfolios Persistence | Reload page and open saved portfolios | Previously generated portfolio persists from MongoDB Atlas | Pass |

---

## 5.2 Bug Reports & Resolutions

| Issue ID | Issue Description | Root Cause | Resolution |
| :--- | :--- | :--- | :--- |
| **BUG-01** | Upstream Gemini `503 UNAVAILABLE` during peak demand | Temporary model overload and excessive retry loops | Set `maxAttempts = 2` per model with automatic failover to `gemini-3.5-flash-lite` and built-in template fallback. |
| **BUG-02** | Premature timeout on long portfolio generation (6–10 min) | Default HTTP client timeout shorter than generation window | Configured `undici.Agent` (`headersTimeout: 600_000`, `bodyTimeout: 600_000`) and `AbortSignal.timeout(600_000)`. |
| **BUG-03** | `Session expired` notice during database testing | Deleting active test accounts in MongoDB Atlas while logged in | Documented session lifecycle and verified clean re-login flow. |

---

## 5.3 End-User Manual

1. **Create an Account / Sign In:** Open the deployed web app, register a new account or sign in with existing credentials.
2. **Enter Your Developer Profile (Intake):** Fill in your name, job title, bio, skills, profile photo URL, and social links, then enter your GitHub username to import repositories.
3. **Customize Your Portfolio:** Choose your primary, secondary, and background colors, switch between dark and light defaults, and toggle or reorder sections.
4. **Generate & Preview:** Click **Generate** to build your portfolio. Review the live preview and inspect or export your generated portfolio.
5. **Manage Saved Portfolios:** Access your saved portfolios anytime from your account dashboard.