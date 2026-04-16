import { execSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const run = (cmd: string) => {
    console.log(`\n🚀 Executing: ${cmd}`);
    execSync(cmd, { stdio: 'inherit' });
};

try {
    // 1. Increment Version (updates package.json, locales, changelog)
    run('npm run increment-version');

    // 2. Build Cloud Functions (since we removed predeploy)
    run('npm --prefix functions run build');

    // 3. Build production assets
    run('npm run build');

    // 3. Get the updated version for the git tag
    const pkgPath = resolve(process.cwd(), 'package.json');
    const pkg = JSON.parse(readFileSync(pkgPath, 'utf-8'));
    const version = pkg.version;
    const tagName = `v${version}`;

    // 4. Create Git Tag
    console.log(`\n🏷️  Tagging version: ${tagName}`);
    try {
        execSync(`git tag ${tagName}`, { stdio: 'inherit' });
    } catch (e: any) {
        console.warn(`⚠️  Warning: Could not create git tag (it may already exist): ${e.message}`);
    }

    // 5. Deploy to Firebase
    // Using npx firebase to ensure it works without global installation
    run('npx firebase deploy');

    console.log('\n✨ Deployment complete!');
} catch (error: any) {
    console.error('\n❌ Deployment failed:', error.message);
    process.exit(1);
}
