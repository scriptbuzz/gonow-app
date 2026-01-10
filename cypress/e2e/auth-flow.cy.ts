describe('Authentication Flow', () => {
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
        cy.wait(1000); // Slow down for demo
    });

    it('Successful Login as Manager', () => {
        // If already logged in, log out first
        cy.get('body').then(($body) => {
            if ($body.find('button:contains("Sign Out")').length > 0) {
                cy.contains('button', 'Sign Out').click();
                cy.wait(1000);
            }
        });

        // Now we should be at login screen
        cy.get('input[type="email"]', { timeout: 15000 }).should('be.visible').type('manager@thewarehouse.com');
        cy.wait(500);
        cy.get('input[type="password"]').type(Cypress.env('TEST_USER_PASSWORD'));
        cy.wait(500);
        cy.contains('button', 'Sign In').click();
        cy.wait(1000);

        // Verify successful login
        cy.contains('button', 'Sign Out', { timeout: 15000 }).should('be.visible');
        cy.contains('button', 'Team').should('be.visible');
        cy.wait(1000);
    });

    it('Successful Logout', () => {
        // Ensure logged in
        cy.get('body').then(($body) => {
            if ($body.find('input[type="email"]').length > 0) {
                cy.get('input[type="email"]').type('manager@thewarehouse.com');
                cy.get('input[type="password"]').type(Cypress.env('TEST_USER_PASSWORD'));
                cy.contains('button', 'Sign In').click();
                cy.wait(1000);
            }
        });

        // Use the Sign Out widget at the bottom left
        cy.contains('button', 'Sign Out', { timeout: 15000 }).should('be.visible').click();
        cy.wait(1000);

        // Verify redirected back to login page
        cy.get('input[type="email"]', { timeout: 15000 }).should('be.visible');
        cy.contains('h2', 'Welcome Back').should('be.visible');
        cy.wait(1000);
    });
});
