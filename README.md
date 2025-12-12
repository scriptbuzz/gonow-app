<div align="center">
<img width="1200" height="475" alt="GHBanner" src="https://github.com/scriptbuzz/GoNow/assets/0aa67016-6eaf-458a-adb2-6e31a0763ed6" />
</div>

# GoNow — Delivery Planner (Vite + React + Firebase)

GoNow is a comprehensive delivery management and route planning application. It features role-based access control, real-time task tracking, customer management, and detailed reporting.

## ✨ Key Features

-   **Smart Delivery Planning**: Create routes, auto-assign tasks, and use AI for task descriptions.
-   **Interactive Calendar**: Month, Week, and Day views with drag-and-drop support.
-   **Team Management**: Role-based access (Manager, Administrator, Employee, Viewer).
-   **Customer Management**: Centralized database with geo-location and bulk route creation.
-   **Verified Photo Proofs**: Enforced limits (3 photos/stop) with watermarking and Hive-style storage organization.
-   **Analytics & Reporting**: Track delivery performance, visit history, and export data.
-   **App Status & Security**: Enterprise-grade hardened security with strict RBAC rules, system health monitoring, and **Login History** logging.
-   **Multi-language Support**: Full support for Arabic and English.

## 📚 Documentation

**For detailed project status, features, and development workflow, please refer to:**
👉 **[PROJECT_STATUS.md](./PROJECT_STATUS.md)** 👈

This file serves as the master documentation and active development log for the project.

## 🚀 Quick Start

### Prerequisites
- Node.js (v16+)
- Firebase Project Credentials

### Installation

1.  **Install dependencies:**
    ```bash
    npm install
    ```

2.  **Configure Environment:**
    Create a `.env` file with your Firebase credentials (see `PROJECT_STATUS.md` for details).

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

### 1. Git Configuration
To prevent line-ending issues (CRLF vs LF), run the following command on your machine **before** cloning or working on the repo:

**For Windows:**
```powershell
git config --global core.autocrlf true
```

**For Mac / Linux:**
```bash
git config --global core.autocrlf input
```
*This ensures that files are checked out with OS-specific line endings but committed with standard LF line endings.*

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
    - If using AI-assisted tools, install the **Firebase MCP** server to ensure the agent can correctly interact with the database and deployment services.

### 3. Node.js & Package Management
- Ensure you are using the same Node.js version (v16+ recommended).
- Use `npm ci` instead of `npm install` when pulling changes to ensure you get the exact dependencies listed in `package-lock.json`.

### 4. Running Scripts
- The project uses cross-platform compatible scripts.
- If you encounter issues with shell commands, ensure you are using a compatible terminal (e.g., PowerShell on Windows, Terminal/Zsh on Mac).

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
*Note: This README provides a high-level overview. All detailed documentation has been consolidated into `PROJECT_STATUS.md`.*

