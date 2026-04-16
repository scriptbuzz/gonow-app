describe('Customer Management Flow', () => {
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
                cy.get('input[type="password"]').type(Cypress.env('TEST_USER_PASSWORD'));
                cy.contains('button', 'Sign In').click();
                cy.wait(1000);
            }
        });
        cy.contains('button', 'Sign Out', { timeout: 15000 }).should('be.visible');
    });

    it('Creates, Updates, and Deletes a customer', () => {
        // --- Create ---
        cy.contains('button', 'Route Management').click();
        cy.wait(1000);

        cy.contains('button', 'Add New Customer').click();
        cy.contains('h2', 'Add New Customer', { timeout: 10000 }).should('be.visible');
        cy.wait(1000);

        const uniqueId = Date.now().toString().slice(-4);
        const name = `Test Customer ${uniqueId}`;

        cy.contains('label', 'Customer Name').parent().find('input').type(name);
        cy.wait(300);
        cy.contains('label', 'City').parent().find('input').type('Doha');
        cy.wait(300);
        cy.contains('label', 'Region').parent().find('input').type('West Bay');
        cy.wait(300);
        cy.contains('label', 'Contact Person').parent().find('input').type('Mr. Test');
        cy.wait(300);
        cy.contains('label', 'Phone 1').parent().find('input').type('+97433334444');
        cy.wait(500);

        cy.contains('button', 'Add Customer').click();
        cy.wait(1000);

        cy.contains('Customer created', { timeout: 10000 }).should('be.visible');

        // Search
        cy.get('input[placeholder*="Search customers"]').type(name);
        cy.wait(1000);
        cy.contains(name, { timeout: 10000 }).should('be.visible');
        cy.wait(1000);

        // --- Update ---
        // Find the edit button for this customer.
        // The list row contains the name. We can find the row containing the name, then find the edit button within it.
        cy.contains('h4', name).parents('div.group').find('button[title="Edit Customer"]').click();
        cy.contains('h2', 'Edit Customer').should('be.visible');
        cy.wait(1000);

        // Edit City
        cy.contains('label', 'City').parent().find('input').clear().type('Updated City');
        cy.wait(500);

        cy.contains('button', 'Save').click();
        cy.wait(1000);

        cy.contains('Customer updated').should('be.visible');

        // Verify Update in List
        cy.contains('Updated City').should('be.visible');
        cy.wait(1000);

        // --- Delete ---
        cy.contains('h4', name).parents('div.group').find('button[title="Delete Customer"]').click();
        // Respond to window confirm
        cy.on('window:confirm', () => true);

        cy.wait(1000);
        cy.contains('Customer deleted').should('be.visible');

        // Verify Deletion
        cy.get('input[placeholder*="Search customers"]').clear().type(name);
        cy.wait(1000);
        cy.contains(name).should('not.exist');
        cy.wait(1000);
    });

    it('Searches for an existing customer', () => {
        cy.contains('button', 'Route Management').click();
        cy.wait(1000);

        const searchName = 'Lulu';
        cy.get('input[placeholder*="Search customers"]').type(searchName);
        cy.wait(1000);
        cy.contains('Lulu Hypermarket', { timeout: 10000 }).should('be.visible');
        cy.wait(1000);
    });
});
