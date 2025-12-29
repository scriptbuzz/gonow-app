import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const root = path.resolve(__dirname, '..');

const paths = {
    packageJson: path.join(root, 'package.json'),
    enJson: path.join(root, 'locales/en.json'),
    arJson: path.join(root, 'locales/ar.json'),
    projectStatus: path.join(root, 'PROJECT_STATUS.md')
};

try {
    // 1. Update package.json
    const packageJson = JSON.parse(fs.readFileSync(paths.packageJson, 'utf-8'));
    const oldVersion = packageJson.version;
    const [major, minor, patch] = oldVersion.split('.').map(Number);
    const newVersion = `${major}.${minor}.${patch + 1}`;
    packageJson.version = newVersion;
    fs.writeFileSync(paths.packageJson, JSON.stringify(packageJson, null, 2) + '\n');
    console.log(`✅ package.json: ${oldVersion} -> ${newVersion}`);

    // 2. Update locales/en.json
    if (fs.existsSync(paths.enJson)) {
        let en = fs.readFileSync(paths.enJson, 'utf-8');
        en = en.replace(/"footer": "GoNow v[^"]+"/, `"footer": "GoNow v${newVersion}"`);
        fs.writeFileSync(paths.enJson, en);
        console.log(`✅ locales/en.json updated to v${newVersion}`);
    }

    // 3. Update locales/ar.json
    if (fs.existsSync(paths.arJson)) {
        let ar = fs.readFileSync(paths.arJson, 'utf-8');
        ar = ar.replace(/"footer": "GoNow v[^"]+"/, `"footer": "GoNow v${newVersion}"`);
        fs.writeFileSync(paths.arJson, ar);
        console.log(`✅ locales/ar.json updated to v${newVersion}`);
    }

    // 4. Update PROJECT_STATUS.md
    if (fs.existsSync(paths.projectStatus)) {
        let status = fs.readFileSync(paths.projectStatus, 'utf-8');
        const now = new Date();
        const dateStr = now.toISOString().split('T')[0];
        const timeStr = now.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true });

        // Update version and timestamp
        status = status.replace(/\*\*Version:\*\* v[^ ]+/, `**Version:** v${newVersion}`);
        status = status.replace(/\*\*Last Updated:\*\* [^|]+/, `**Last Updated:** ${dateStr} ${timeStr} (Asia/Doha) `);

        fs.writeFileSync(paths.projectStatus, status);
        console.log(`✅ PROJECT_STATUS.md updated to v${newVersion}`);
    }

} catch (error) {
    console.error('❌ Error during version sync:', error);
    process.exit(1);
}
