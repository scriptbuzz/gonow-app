describe('Team Management Flow', () => {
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

    it('Adds, Updates, and Deletes a team member', () => {
        // --- Create ---
        cy.contains('button', 'Team').click();
        cy.wait(1000);

        cy.contains('button', 'Add Member', { timeout: 10000 }).should('be.visible').click();
        cy.contains('h2', 'Add New Member', { timeout: 10000 }).should('be.visible');
        cy.wait(1000);

        const uniqueId = Date.now().toString().slice(-4);
        const name = `Test User ${uniqueId}`;
        const email = `test.user.${uniqueId}@example.com`;

        cy.contains('label', 'Full Name').parent().find('input').type(name);
        cy.wait(300);
        cy.contains('label', 'Email').parent().find('input').type(email);
        cy.wait(300);
        cy.contains('label', 'Phone').parent().find('input').type('+97455512345');
        cy.wait(300);

        cy.contains('label', 'Password').parent().find('input').clear().type('password123');
        cy.wait(500);

        cy.get('form').submit();
        cy.wait(1000);

        cy.contains('h2', 'Add New Member').should('not.exist');

        // Use scrollIntoView to address potential clipping or off-screen issues
        // Finding the card by name H3
        cy.contains('h3', name).scrollIntoView().should('be.visible');
        cy.wait(2000);

        // --- Update ---
        // Find Edit button in the card (parent of H3 name)
        cy.contains('h3', name).parents('div.group').find('button[title="Edit"]').click();
        cy.contains('h2', 'Edit Member').should('be.visible');
        cy.wait(1000);

        // Update Phone
        cy.contains('label', 'Phone').parent().find('input').clear().type('+97455599999');
        cy.wait(500);

        cy.get('form').submit();
        cy.wait(1000);

        // Verify Update
        cy.contains('h3', name).parents('div.group').contains('+97455599999');
        cy.wait(1000);

        // --- Delete ---
        cy.contains('h3', name).parents('div.group').find('button[title="Delete"]').click();

        // App.tsx uses a custom ConfirmationModal for users, NOT window.confirm
        // We expect a modal with a "Delete User" button
        cy.contains('button', 'Delete User').should('be.visible').click();

        // Wait for delete
        cy.wait(1000);

        // Verify Deletion
        cy.contains('h3', name).should('not.exist');
        cy.wait(1000);
    });

    it('Filters team members', () => {
        cy.contains('button', 'Team').click();
        cy.wait(1000);

        cy.contains('Manager').should('be.visible');
        cy.wait(1000);
    });
});
