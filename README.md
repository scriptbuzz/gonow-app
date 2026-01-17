<div align="center">
<img width="1200" height="475" alt="GHBanner" src="https://github.com/scriptbuzz/GoNow/assets/0aa67016-6eaf-458a-adb2-6e31a0763ed6" />
</div>

# GoNow — Delivery Planner (Vite + React + Firebase)

GoNow is a comprehensive delivery management and route planning application. It features role-based access control, real-time task tracking, customer management, and detailed reporting.

## ✨ Key Features

-   **Smart Delivery Planning**: Create routes, auto-assign tasks, and manage stop-specific details.
-   **Interactive Calendar**: Month, Week, and Day views with drag-and-drop support.
-   **Team Management**: Role-based access (Manager, Administrator, Employee, Viewer).
-   **Route Management**: Centralized database with geo-location and bulk route creation.
-   **Verified Photo Proofs**: Enforced limits (3 photos/stop) with watermarking and Hive-style storage organization.
-   **Analytics & Reporting**: Track delivery performance, visit history, and export data.
-   **App Status & Security**: Enterprise-grade hardened security with strict RBAC rules, system health monitoring, and **Login History** logging.
-   **Multi-language Support**: Full support for Arabic and English.

## 📚 Documentation

**For detailed architecture, roadmap, and development logs, please refer to:**
👉 **[ARCHITECTURE_AND_ROADMAP.md](./ARCHITECTURE_AND_ROADMAP.md)**


## 🚀 Quick Start

### Prerequisites
- Node.js (**v22**)
- Firebase Project Credentials

### Installation

1.  **Install dependencies:**
    ```bash
    npm install
    ```

2.  **Configure Environment:**
    Create a `.env` file with your Firebase credentials (see `SETUP_GUIDE.md` for details).

3.  **Deploy to Firebase:**
    ```bash
    npm run deploy
    ```

## 🛠️ Tech Stack
- **Frontend:** React 18, TypeScript, Vite
- **Styling:** Tailwind CSS
- **Backend:** Firebase (Authentication, Firestore)

## 💻 Development Workflow (Windows & Mac)

To ensure smooth collaboration across different operating systems, please follow these guidelines:

### 1. Zero-Config Environments
The project is configured with `.gitattributes`, `.nvmrc`, and `cross-env` to ensure that line endings, Node.js versions, and environment variables are handled automatically on both Windows and macOS. No manual Git configuration is required.

### 2. Mac Deployment Preparation (One-time Setup)
If you are deploying from a new Mac, ensure you optimize the build configuration to avoid long build times:

1.  **Optimize Tailwind Config**:
    Ensure `tailwind.config.js` excludes `node_modules` and `dist` to prevent unnecessary scanning:
    ```javascript
    content: [
      "./index.html",
      "./components/**/*.{js,ts,jsx,tsx}",
      "./contexts/**/*.{js,ts,jsx,tsx}",
      "./app/**/*.{js,ts,jsx,tsx}",
      "./*.{js,ts,jsx,tsx}",
      "!./node_modules/**",
      "!./dist/**"
    ],
    ```

2.  **Secure Sensitive Files**:
    Add `service-account.json` to your `.gitignore` to prevent accidental commits of credentials.

3.  **Install Firebase Configuration**:
    - Ensure `firebase-tools` is accessible.
    - **CRITICAL**: The `service-account.json` file contains sensitive keys. It is ignored by Git. You must obtain this file securely from the project administrator and place it in the root directory. **NEVER commit this file.**
    - If using AI-assisted tools, install the **Firebase MCP** server to ensure the agent can correctly interact with the database and deployment services.

### 3. Node.js & Package Management
- Ensure you are using **Node.js v22** (see `.nvmrc`).
- Use `npm run dev-sync` instead of `npm install` when pulling changes to ensure your environment is fully synchronized including Node versions and Git state.

### 4. Running Scripts
- The project uses `tsx` and `cross-env` for all scripts. 
- **Cypress**: Use `npm run test:e2e` (it handles Windows-specific PowerShell paths automatically).
- **Deployment**: Use `npm run deploy` (it handles versioning, builds, and tagging in a platform-agnostic way).

### 5. Daily Sync Routine (All Platforms)
To keep your local environment in sync with the team, run this **single command** every time you start working:

```bash
npm run dev-sync
```

This script will automatically:
1.  Switch to the `main` branch.
2.  Pull the latest code from Git.
3.  Install/Update any new dependencies.

### 6. Deployment & Testing
Since this project relies on Firebase services, we recommend testing directly on the deployed environment.

To build and deploy your latest changes:
```bash
npm run deploy
```
*This will output the hosting URL where you can verify your changes.*

---
*Note: This README provides a high-level overview. All detailed technical documentation has been consolidated into `ARCHITECTURE_AND_ROADMAP.md`.*

