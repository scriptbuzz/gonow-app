import { execSync } from 'node:child_process';
import { platform } from 'node:os';

const isWindows = platform() === 'win32';
const args = process.argv.slice(2).join(' ');

let command = `npx cypress ${args}`;

if (isWindows) {
    // Inject Windows PowerShell path only on Windows to fix ENOENT issue
    const psPath = 'C:\\Windows\\System32\\WindowsPowerShell\\v1.0';
    process.env.PATH = `${process.env.PATH};${psPath}`;
    console.log('--- Windows: Injected PowerShell path for Cypress ---');
}

try {
    execSync(command, { stdio: 'inherit', env: process.env });
} catch (error) {
    process.exit(1);
}
