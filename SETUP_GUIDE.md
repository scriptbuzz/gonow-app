# GoNow Application - Development Setup Guide

This guide details the steps to provision and configure development environments for **Mac** and **Windows** laptops. By following these steps, you ensure that the application context is consistent across machines.

**Core Concept:** The development workflow relies on the current state of the **Git Repository**. To keep the environment updated on both machines, you must regularly commit and push changes from one machine and pull them on the other.

---

## 1. Prerequisites (Both Platforms)

Before cloning the code, install the following core tools.

### 🍎 Mac Setup
1.  **Install Homebrew** (if not installed):
    ```bash
    /bin/bash -c "$(curl -fsSL https://raw.githubusercontent.com/Homebrew/install/HEAD/install.sh)"
    ```
2.  **Install Node.js (LTS), Git, and VS Code**:
    ```bash
    brew install node git
    brew install --cask visual-studio-code
    ```
3.  **Install Playwright Browsers** (for E2E testing):
    *   *Run this after cloning the repo and installing dependencies (step 3).*

### 🪟 Windows Setup
1.  **Install Node.js**:
    *   Download and install the **LTS version** from [nodejs.org](https://nodejs.org/).
2.  **Install Git**:
    *   Download and install [Git for Windows](https://git-scm.com/download/win).
    *   *Recommended:* Select "Use Visual Studio Code as Git's default editor" during installation if prompted.
3.  **Install VS Code**:
    *   Download and install from [code.visualstudio.com](https://code.visualstudio.com/).
4.  **PowerShell Execution Policy** (Important):
    *   Open PowerShell as Administrator and run:
        ```powershell
        Set-ExecutionPolicy RemoteSigned -Scope CurrentUser
        ```
    *   This allows you to run npm scripts and tools.

---

## 2. Cloning & Project Setup

Follow these steps on **BOTH** machines.

1.  **Clone the Repository**:
    ```bash
    git clone https://github.com/scriptbuzz/GoNow.git
    cd GoNow
    ```
    *   *Note:* Ensure you have access to the private repository. You may need to set up SSH keys or use a Personal Access Token.
    *   "Pro Tip:** Keep this local path simple (e.g., `~/development/gonow` on Mac, `C:\development\gonow` on Windows).

2.  **Install Dependencies**:
    ```bash
    npm install
    ```

3.  **Install Test Browsers (Cypress)**:
    ```bash
    npx cypress install
    ```

---

## 3. Environment Configuration

The application requires specific environment variables to connect to Firebase.

1.  Create a file named `.env` in the root directory.
2.  Add the following keys (obtain values from the Firebase Console Project Settings):

    ```env
    VITE_FIREBASE_API_KEY=your_api_key
    VITE_FIREBASE_AUTH_DOMAIN=your_project_id.firebaseapp.com
    VITE_FIREBASE_PROJECT_ID=your_project_id
    VITE_FIREBASE_STORAGE_BUCKET=your_project_id.firebasestorage.app
    VITE_FIREBASE_MESSAGING_SENDER_ID=your_sender_id
    VITE_FIREBASE_APP_ID=your_app_id
    SEED_USER_PASSWORD=your_secure_seeding_password
    TEST_USER_PASSWORD=your_secure_testing_password
    ```
    *   **Security Note:** Never commit `.env` to Git (it is already ignored in `.gitignore`). You must manually create this file on both laptops.
    
3.  **Service Account Key**:
    *   Obtain the `service-account.json` file from a secure channel (e.g., Password Manager).
    *   Place it in the **root** directory.
    *   **Verify**: Ensure it is grayed out in VS Code (ignored by `.gitignore`).

---

## 4. Running the Application

*   **Development Server**:
    ```bash
    npm run dev
    ```
    *   Access at: `http://localhost:3000` (or the port shown in terminal).

*   **Running Tests**:
    *   Unit/Component: `npm run test`
    *   End-to-End: `npm run test:e2e`

---

## 5. Syncing Development Context

To ensure the development environment states are aligned on each laptop:

1.  **Commit Often**: When you finish a task on Laptop A, commit and push.
    ```bash
    git add .
    git commit -m "Finished feature X"
    git push origin main
    ```
2.  **Pull Before Starting**: When you switch to Laptop B, **always** pull first.
    ```bash
    git pull origin main
    ```
3.  **Branching**: If working on experimental features, use branches (e.g., `gonow-testing` or `feature/login-redesign`) to avoid breaking the main code on the other machine.

### Troubleshooting OS Differences
*   **Line Endings**: Git usually handles this, but if you see weird diffs, ensure `core.autocrlf` is set appropriately (usually `true` on Windows, `input` on Mac).
*   **Port Conflicts**: Mac AirPlay Receiver uses port 5000, and sometimes 3000 is taken. If `npm run dev` fails, try specifying a port: `npm run dev -- --port 3001`.

---

## 6. Daily Workflow: Picking Up Development
When switching from your Windows machine to your Mac (or vice versa), we have automated the transition. Run this single command every time you start your session:

```bash
npm run dev-sync
```

**This command automatically:**
1.  Verifies your **Node.js version** matches the project standard (v22).
2.  Checks for your local **.env** configuration.
3.  Examines your **Git status** for uncommitted changes.
4.  Switches to the **main** branch.
5.  **Pulls** the latest codes from the repository.
6.  **Installs/Updates** all dependencies to match the latest `package-lock.json`.

### 💻 OS Detection
The project is configured to be **OS-Aware**. Scripts like `npm run test:e2e` and `npm run deploy` detect if you are on Windows or macOS and automatically handle shell-specific paths (like PowerShell) or built-in tools without any manual input from you.
