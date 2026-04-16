import { version } from '../../package.json';

describe('App Status & Login History', () => {
    const adminEmail = 'admin@thewarehouse.com';
    const waitingTimeout = 15000;

    const waitAppReady = () => {
        cy.visit('/');
        cy.get('body').then(($body) => {
            if ($body.text().includes('Loading application...')) {
                cy.contains('Loading application...', { timeout: 20000 }).should('not.exist');
            }
        });
    };

    beforeEach(() => {
        waitAppReady();
    });

    it('Verifies Admin Login, Version, and Login History', () => {
        // 1. Login with admin
        cy.get('body').then(($body) => {
            if ($body.find('button:contains("Sign Out")').length > 0) {
                cy.contains('button', 'Sign Out').click();
            }
        });

        cy.get('input[type="email"]', { timeout: waitingTimeout }).should('be.visible').clear().type(adminEmail);
        cy.get('input[type="password"]').clear().type(Cypress.env('TEST_USER_PASSWORD')); // Current standard password from reseed logic
        cy.contains('button', 'Sign In').click();

        // Wait for dashboard
        cy.contains('button', 'Sign Out', { timeout: waitingTimeout }).should('be.visible');

        // 2. Check Version
        // The version is displayed in the sidebar footer or bottom of the page
        // "v0.1.787" for example. 
        cy.contains(`v${version}`).should('be.visible');

        // 3. Click App Status menu option
        cy.contains('button', 'App Status').click();

        // 4. Click Login History
        cy.contains('Login History').click();

        // 5. Verify entry in log for admin
        // The table should be visible
        cy.get('table').should('be.visible');

        // Find the row with the admin email and "SUCCESS" status
        cy.contains('tr', adminEmail).within(() => {
            cy.contains('Success').should('be.visible');
            // Optionally check that it's recent (e.g. contains current date or "AM/PM")
            // cy.get('td').contains(new Date().getFullYear().toString()); 
        });
    });
});
