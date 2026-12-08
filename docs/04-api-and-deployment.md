# 4. API Documentation & Deployment Strategy

## 4.1 Core REST API Overview

| Module | Method | Endpoint (Representative) | Description |
| :--- | :--- | :--- | :--- |
| **Auth** | `POST` | `/api/auth/register` | Register a new user account |
| **Auth** | `POST` | `/api/auth/login` | Authenticate user and issue session/token |
| **Auth** | `GET` | `/api/users/me` | Retrieve current authenticated user profile |
| **Portfolios** | `POST` | `/api/portfolios/generate` | Generate portfolio code via AI service (with fallback) |
| **Portfolios** | `GET` | `/api/portfolios` | List saved portfolios for the authenticated user |
| **Portfolios** | `GET / DELETE` | `/api/portfolios/:id` | Retrieve or delete a specific saved portfolio |

### Generation Payload & Response Structure
- **Request Body:** `{ intake, config, repositories }`
- **Response Body:**
  ```json
  {
    "html": "<header>...</header><main>...</main>",
    "css": "body { ... }",
    "js": "...",
    "summary": "Generated portfolio summary",
    "isFallback": false,
    "usesThemeColors": true
  }