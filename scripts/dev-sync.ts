import { execSync } from 'child_process';

console.log('🔄 Starting workstation sync...');

try {
    // 1. Checkout Main Branch
    console.log('\n🌿 Checking out main branch...');
    execSync('git checkout main', { stdio: 'inherit' });

    // 2. Git Pull
    console.log('\n📥 Pulling latest changes from git...');
    execSync('git pull origin main', { stdio: 'inherit' });

    // 3. Install Dependencies
    console.log('\n📦 Installing/Updating dependencies...');
    execSync('npm install', { stdio: 'inherit' });

    console.log('\n✅ Workstation updated successfully!');
    console.log('🚀 You are now on the "main" branch and up to date.');
    console.log('👉 To deploy your changes, run: npm run deploy');

} catch (error) {
    console.error('\n❌ Sync failed. Please check the errors above.');
    // Check if it was a git error
    if (error.message && error.message.includes('git')) {
        console.error('💡 Tip: You might have local changes that conflict with the remote. Try stashing them with "git stash" first.');
    }
    process.exit(1);
}
