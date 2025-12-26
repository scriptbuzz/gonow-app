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
        waitAppReady();

        // Ensure logged in as manager
        cy.get('body').then(($body) => {
            if ($body.find('input[type="email"]').length > 0) {
                cy.get('input[type="email"]').type('manager@thewarehouse.com');
                cy.get('input[type="password"]').type('Felfel7elo');
                cy.contains('button', 'Sign In').click();
            }
        });

        // Ensure we are in the main app
        cy.contains('button', 'Sign Out', { timeout: 15000 }).should('be.visible');
    });

    it('Creates a new delivery route with one stop', () => {
        // Go to Calendar
        cy.contains('button', 'Delivery Calendar').click();

        // Start new route
        cy.contains('button', 'New Delivery Route', { timeout: 10000 }).should('be.visible').click();

        // Verify Route Editor
        cy.contains('h2', 'New Delivery Route').should('be.visible');

        // Select a driver - using a more robust way to find the select
        cy.get('select').first().should('be.visible').then(($select) => {
            // Find an option that looks like a name (not the default "Select Driver...")
            const options = $select.find('option');
            let valueToSelect = '';
            for (let i = 0; i < options.length; i++) {
                if (options[i].text.includes('Fahad') || options[i].text.includes('Kuwari')) {
                    valueToSelect = options[i].value;
                    break;
                }
            }
            if (valueToSelect) {
                cy.get('select').first().select(valueToSelect);
            } else {
                // Fallback to second option if Fahad not found
                cy.get('select').first().select(1);
            }
        });

        // Add a customer
        // Seeding creates "Global Logistics" or similar? No, wait.
        // Seeding CUSTOMERS has: "Al Meera", "Lulu Hypermarket", "Family Food Centre", etc.
        // Let's use "Lulu" as it's common.
        cy.get('input[placeholder*="Search customers"]').type('Lulu');
        // Wait for results in the dropdown
        cy.contains('button', 'Lulu Hypermarket', { timeout: 10000 }).should('be.visible').click();

        // Verify stop added
        cy.get('.space-y-3').contains('Lulu Hypermarket').should('be.visible');

        // Save
        cy.contains('button', 'Save').click();

        // Verify success
        cy.contains('Success', { timeout: 15000 }).should('be.visible');
        cy.contains('Delivery route saved successfully').should('be.visible');

        // Verify displayed in Day view
        cy.contains('Lulu Hypermarket').should('be.visible');
    });

    it('Deletes an existing route', () => {
        // Ensure we are in Day view and can see the route
        cy.contains('Lulu Hypermarket').first().should('be.visible').click();

        // Click Delete 
        cy.contains('button', 'Delete').click();

        // Confirm
        cy.contains('button', 'Delete').click();

        // Verify success
        cy.contains('Success', { timeout: 15000 }).should('be.visible');
        cy.contains('Route deleted successfully').should('be.visible');
        cy.contains('Lulu Hypermarket').should('not.exist');
    });
});
