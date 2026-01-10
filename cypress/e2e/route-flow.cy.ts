describe('Route Management Flow', () => {
    const waitAppReady = () => {
        cy.visit('/');
        cy.get('body').then(($body) => {
            if ($body.text().includes('Loading application...')) {
                cy.contains('Loading application...', { timeout: 20000 }).should('not.exist');
            }
        });
    };

    beforeEach(() => {
        cy.clearAllLocalStorage();
        cy.clearAllSessionStorage();

        waitAppReady();

        // Ensure logged in as manager (Force login since we cleared session)
        cy.get('body').then(($body) => {
            if ($body.find('input[type="email"]').length > 0) {
                cy.get('input[type="email"]').type('manager@thewarehouse.com');
                cy.get('input[type="password"]').type(Cypress.env('TEST_USER_PASSWORD'));
                cy.contains('button', 'Sign In').click();
                cy.wait(3000); // Wait for full login and profile fetch
            } else {
                // If by some miracle we are logged in (Firebase persistence?), log out first
                cy.contains('button', 'Sign Out').click();
                cy.get('input[type="email"]').should('be.visible').type('manager@thewarehouse.com');
                cy.get('input[type="password"]').type(Cypress.env('TEST_USER_PASSWORD'));
                cy.contains('button', 'Sign In').click();
                cy.wait(3000);
            }
        });

        // Ensure we are in the main app
        cy.contains('button', 'Sign Out', { timeout: 20000 }).should('be.visible');
    });

    it('Creates and Deletes a delivery route', () => {
        // --- Create ---
        cy.contains('button', 'Delivery Calendar').click();
        cy.wait(1000);

        // Start new route
        cy.contains('button', 'New Delivery Route', { timeout: 10000 }).should('be.visible').click();

        // Verify Route Editor
        cy.contains('h2', 'New Delivery Route').should('be.visible');
        cy.wait(1000);

        // Select a driver - Wait for options to load
        cy.get('select').first().should('be.visible').find('option').should('have.length.gt', 1);
        cy.get('select').first().select(1); // Select the first real user
        cy.wait(500);

        // Add a customer
        const customerName = 'Lulu Hypermarket';
        // Placeholder is "Select customer to add..." based on en.json
        cy.get('input[placeholder="Select customer to add..."]').type('Lulu');
        // Wait for results and click
        cy.contains('button', customerName, { timeout: 10000 }).should('be.visible').click();
        cy.wait(500);

        // Verify stop added
        cy.get('.space-y-3').contains(customerName).should('be.visible');

        // DEBUG: Check if we are in "Edit Mode" (Cancel button) or "Read Only" (Close button)
        //This helps determine if canSave is true or false
        cy.get('button').contains(/Cancel|Close/).then($btn => {
            cy.log(`Found button: ${$btn.text()}`);
            if ($btn.text().includes('Close')) {
                throw new Error("RouteEditor is in Read-Only mode (Close button found). canSave is false.");
            }
        });

        // Ensure form is scrolled to bottom
        cy.get('form').scrollTo('bottom');

        // Save/Create
        // Using force: true just in case it's slightly covered, but it should be visible.
        cy.get('button[type="submit"]').should('exist').click({ force: true });

        // Verify success
        cy.contains('Success', { timeout: 15000 }).should('be.visible');
        cy.contains('Delivery route saved successfully').should('be.visible');
        cy.wait(1000);

        // Verify displayed in Day view
        // The title usually contains the customer name if generated from customers
        cy.contains(customerName).should('be.visible');
        cy.wait(1000);

        // --- Delete ---
        // Click the route card to open editor
        cy.contains(customerName).first().click();

        // Verify Editor Open
        cy.contains('h2', 'Edit Delivery Route', { timeout: 10000 }).should('be.visible');
        cy.wait(1000);

        // Click Delete in Editor
        cy.contains('button', 'Delete').should('be.visible').click();
        cy.wait(500);

        // Verify Confirmation Modal
        cy.contains('h3', 'Delete Route').should('be.visible');

        // Click Delete in Modal (Targeting the specific confirmation button)
        // We can look for the button inside the modal to be specific
        cy.get('div[role="dialog"] button').contains('Delete').click();

        // Verify success
        cy.contains('Success', { timeout: 15000 }).should('be.visible');
        cy.contains('Route deleted successfully').should('be.visible');
        cy.wait(1000);

        // Verify removed
        cy.contains(customerName).should('not.exist');
    });
});
