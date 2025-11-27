#!/usr/bin/env node
/**
 * scripts/createTestUser.js
 *
 * Creates a Firebase Authentication user and a corresponding Firestore `users/<uid>`
 * document with role `MANAGER` for testing.
 *
 * Usage (from project root):
 *
 * 1) Create a Firebase service account JSON in the project (download from Firebase Console)
 *    and set an env var pointing to it, or pass the path as the first argument.
 *
 *    Example using env var:
 *      set SERVICE_ACCOUNT=./serviceAccountKey.json
 *      node scripts/createTestUser.js test@example.com password123 "Test Manager"
 *
 *    Example using arg for service account path:
 *      node scripts/createTestUser.js ./serviceAccountKey.json test@example.com password123 "Test Manager"
 *
 * The script will:
 * - initialize the Admin SDK with the provided service account
 * - create an auth user (if not existing) with the provided email and password
 * - create a Firestore document at `users/<uid>` with fields { name, email, role: 'MANAGER' }
 */

import admin from 'firebase-admin';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { dirname } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

async function main() {
  const args = process.argv.slice(2);

  let serviceAccountPath = process.env.SERVICE_ACCOUNT || args[0];
  let email, password, name;

  if (serviceAccountPath && args.length >= 3) {
    // invoked: node scripts/createTestUser.js <serviceAccountPath> <email> <password> [name]
    email = args[1];
    password = args[2];
    name = args[3] || 'Test Manager';
  } else if (process.env.SERVICE_ACCOUNT && args.length >= 2) {
    // invoked: set SERVICE_ACCOUNT=... & node scripts/createTestUser.js <email> <password> [name]
    email = args[0];
    password = args[1];
    name = args[2] || 'Test Manager';
  } else if (args.length >= 2) {
    // invoked: node scripts/createTestUser.js <email> <password> [name]
    email = args[0];
    password = args[1];
    name = args[2] || 'Test Manager';
  } else {
    console.error('Usage: node scripts/createTestUser.js [serviceAccountPath] <email> <password> [name]');
    console.error('Or set SERVICE_ACCOUNT env var and run: node scripts/createTestUser.js <email> <password> [name]');
    process.exit(1);
  }

  if (serviceAccountPath) {
    try {
      const resolved = path.resolve(serviceAccountPath);
      if (!fs.existsSync(resolved)) {
        console.error('Service account JSON not found at', resolved);
        process.exit(1);
      }
      const serviceAccountJson = fs.readFileSync(resolved, 'utf8');
      const serviceAccount = JSON.parse(serviceAccountJson);
      admin.initializeApp({ credential: admin.credential.cert(serviceAccount) });
    } catch (err) {
      console.error('Failed to initialize Firebase Admin with service account:', err.message);
      process.exit(1);
    }
  } else {
    console.error('No service account provided. Set SERVICE_ACCOUNT env var or pass path as first arg.');
    process.exit(1);
  }

  const auth = admin.auth();
  const db = admin.firestore();

  try {
    // Check if user exists by email
    let userRecord;
    try {
      userRecord = await auth.getUserByEmail(email);
      console.log('User already exists:', userRecord.uid);
    } catch (err) {
      if (err.code === 'auth/user-not-found' || err.code === 'USER_NOT_FOUND') {
        // create the user
        userRecord = await auth.createUser({ email, password, displayName: name });
        console.log('Created user:', userRecord.uid);
      } else {
        throw err;
      }
    }

    // Create/overwrite Firestore users doc with role MANAGER
    const userDocRef = db.collection('users').doc(userRecord.uid);
    await userDocRef.set({ name, email, role: 'MANAGER' }, { merge: true });
    console.log('Created/updated Firestore users doc with MANAGER role for UID:', userRecord.uid);

    console.log('Done. You can now sign in with:', email, 'password:', password);
    process.exit(0);
  } catch (err) {
    console.error('Error creating test user:', err);
    process.exit(1);
  }
}

main();
