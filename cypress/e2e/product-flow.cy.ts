describe('Product Management Flow', () => {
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

    it('Creates, Updates, and Deletes a product', () => {
        // --- Create ---
        cy.contains('button', 'Product Management').click();
        cy.wait(1000);

        cy.contains('button', 'Add Product').click();
        cy.contains('h3', 'Add Product', { timeout: 10000 }).should('be.visible');
        cy.wait(1000);

        const uniqueId = Date.now().toString().slice(-4);
        const name = `Test Prod ${uniqueId}`;

        cy.get('input[placeholder="e.g. Premium Paper"]').type(name);
        cy.wait(300);
        cy.get('input[placeholder="OFF-001"]').type(`SKU-${uniqueId}`);
        cy.wait(300);
        cy.contains('label', 'Price').parent().find('input').type('99.99');
        cy.wait(300);
        cy.contains('label', 'Quantity').parent().find('input').type('50');
        cy.wait(500);

        cy.contains('button', 'Create Product').click();
        cy.wait(1000);

        cy.contains('Product created successfully', { timeout: 10000 }).should('be.visible');

        // Search
        cy.get('input[data-testid="search-input"]').type(name);
        cy.wait(1000);
        cy.contains(name, { timeout: 10000 }).should('be.visible');
        cy.wait(1000);

        // --- Update ---
        // Find row by product name, then click Edit button (title="Edit")
        cy.contains('div', name).parents('tr').find('button[title="Edit"]').click();
        cy.contains('h3', 'Edit Product').should('be.visible');
        cy.wait(1000);

        // Update Price
        cy.contains('label', 'Price').parent().find('input').clear().type('199.99');
        cy.wait(500);

        // Save ("Save Changes" translation usually? Button says "Save" or "Update"? Logic says "products.form.save")
        cy.contains('button', 'Save').click();
        cy.wait(1000);

        cy.contains('Product updated successfully').should('be.visible');

        // Verify Update
        cy.contains('div', name).parents('tr').contains('199.99');
        cy.wait(1000);

        // --- Delete ---
        cy.contains('div', name).parents('tr').find('button[title="Delete"]').click();
        // Respond to window confirm
        cy.on('window:confirm', () => true);

        cy.wait(1000);
        cy.contains('Product deleted').should('be.visible');

        // Verify Deletion
        cy.get('input[data-testid="search-input"]').clear().type(name);
        cy.wait(1000);
        cy.contains(name).should('not.exist');
        cy.wait(1000);
    });

    it('Filters products by stock', () => {
        cy.contains('button', 'Product Management').click();
        cy.wait(1000);

        cy.get('[data-testid=stock-filter]').select('Out of Stock');
        cy.wait(1000);

        cy.get('[data-testid=stock-filter]').should('have.value', 'OUT_OF_STOCK');

        cy.get('[data-testid=stock-filter]').select('All Stock');
        cy.wait(1000);
    });
});
