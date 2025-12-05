import { execSync } from 'child_process';

console.log('🔄 Starting workstation sync...');

try {
    // 0. Pre-flight Checks
    console.log('🔍 Running pre-flight checks...');

    // Check Node Version
    const nodeVersion = process.version;
    const majorVersion = parseInt(nodeVersion.substring(1).split('.')[0], 10);
    if (majorVersion < 16) {
        console.warn(`⚠️  Warning: You are using Node.js ${nodeVersion}. Version 16+ is recommended.`);
    } else {
        console.log(`   ✅ Node.js ${nodeVersion} detected.`);
    }

    // Check for .env file
    try {
        execSync('ls .env', { stdio: 'pipe' });
        console.log('   ✅ .env configuration found.');
    } catch (e) {
        console.warn('   ⚠️  No .env file found. You may need it for Firebase credentials.');
    }

    // Check for git status
    let hasLocalChanges = false;
    try {
        const status = execSync('git status --porcelain').toString();
        if (status.trim()) {
            hasLocalChanges = true;
            console.log('⚠️  You have uncommitted local changes.');
        }
    } catch (e) {
        // Ignore status check error
    }

    // 1. Checkout Main Branch
    console.log('\n🌿 Ensuring we are on main branch...');
    try {
        execSync('git checkout main', { stdio: 'pipe' }); // Pipe stdio to avoid noise if already on main
        console.log('   ✅ On main branch');
    } catch (error) {
        console.log('   ✅ Already on main (or checkout output suppressed)');
        // If git checkout returned non-zero, it usually means conflict or invalid ref, 
        // but often we are just already on main. git pull will reveal real issues.
    }

    // 2. Git Pull
    console.log('\n📥 Pulling latest changes from git...');
    execSync('git pull origin main', { stdio: 'inherit' });

    // 3. Install Dependencies
    console.log('\n📦 Installing/Updating dependencies...');
    execSync('npm install', { stdio: 'inherit' });

    console.log('\n✅ Workstation updated successfully!');
    if (hasLocalChanges) {
        console.log('⚠️  Note: You had local changes before syncing. They are still preserved.');
    }
    console.log('🚀 You are now on the "main" branch and up to date.');
    console.log('👉 To deploy your changes, run: npm run deploy');

} catch (error: any) {
    console.error('\n❌ Sync failed.');
    if (error.message && error.message.includes('git')) {
        console.error('🛑 Git Error: You may have conflicting changes.');
        console.error('💡 Recommendation:');
        console.error('   1. Run: git stash');
        console.error('   2. Run: npm run dev-sync');
        console.error('   3. Run: git stash pop');
    } else {
        console.error(error.message);
    }
    process.exit(1);
}
