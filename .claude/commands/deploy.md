Deploy the GoNow app to Firebase production.

## Pre-deploy checklist
1. Confirm all changes are committed (`git status` should be clean)
2. Confirm `.env.production` exists locally with valid Firebase credentials
3. Confirm `service-account.json` is in the project root (gitignored)
4. Confirm Firebase CLI is authenticated (`firebase login`)

## Run deployment
```bash
npm run deploy
```

This script automatically:
- Increments the version in `package.json`
- Compiles Cloud Functions (`functions/src/` → `functions/lib/`)
- Runs Vite production build (`dist/`)
- Creates an annotated git tag `v{version}`
- Deploys to Firebase: Firestore rules, Storage rules, Hosting, Cloud Functions

## Deploy specific targets only
```bash
npx firebase deploy --only hosting          # Frontend only
npx firebase deploy --only functions        # Cloud Functions only
npx firebase deploy --only firestore:rules  # Firestore rules only
npx firebase deploy --only storage          # Storage rules only
```

## Verify deployment
After deploy, Firebase CLI prints the Hosting URL. Open it and:
- Confirm login works
- Check the version number in the About section matches the new version
- Test a key flow (e.g., open Calendar, view a route)

## Rollback
If a deploy causes a regression, redeploy the previous version:
```bash
git checkout v{previous-version}
npm run build
npx firebase deploy --only hosting
git checkout main
```
