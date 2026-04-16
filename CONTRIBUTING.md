# Contributing

GoNow is a commercial logistics platform. The repository is public for reference and portfolio purposes — external pull requests are not being accepted at this time.

---

## Reporting Issues

If you find a bug or security vulnerability, please open a GitHub issue with:
- A clear description of the problem
- Steps to reproduce
- Expected vs actual behaviour

For security vulnerabilities, please open a **private** issue or contact via the profile email rather than a public issue.

---

## Running the Project Locally

See [docs/DEVELOPMENT.md](docs/DEVELOPMENT.md) for the full developer guide — setup, conventions, testing, and deployment.

Quick start:

```bash
git clone https://github.com/scriptbuzz/gonow-app.git
cd gonow-app
npm install
cp .env.example .env   # fill in your own Firebase credentials
npm run dev
```

---

## Tech Stack

React 19 · TypeScript · Vite · Tailwind CSS · Firebase · Cloud Functions

See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) for the full technical overview.
