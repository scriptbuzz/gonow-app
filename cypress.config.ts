import { defineConfig } from "cypress";

// Load environment variables locally (Node 20.6+)
if (process.loadEnvFile) {
    try {
        process.loadEnvFile();
    } catch (e) {
        // .env might not exist in CI
    }
}

export default defineConfig({
    env: {
        SEED_USER_PASSWORD: process.env.SEED_USER_PASSWORD,
        TEST_USER_PASSWORD: process.env.TEST_USER_PASSWORD
    },
    e2e: {
        baseUrl: 'http://localhost:3000',
        setupNodeEvents(on, config) {
            // implement node event listeners here
        },
        supportFile: false,
        viewportWidth: 1280,
        viewportHeight: 800,
    },
});
