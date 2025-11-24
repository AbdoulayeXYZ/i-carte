exports.up = function (knex) {
    return knex.schema
        .createTable('wallets', function (table) {
            table.string('id').primary(); // UUID
            table.string('user_id').notNullable().unique(); // Lien vers i-ticket user
            table.decimal('balance', 10, 2).defaultTo(0).notNullable();
            table.string('currency').defaultTo('XOF');
            table.string('status').defaultTo('active'); // active, suspended
            table.timestamps(true, true);
        })
        .createTable('transactions', function (table) {
            table.string('id').primary(); // UUID
            table.string('wallet_id').notNullable().references('id').inTable('wallets');
            table.string('type').notNullable(); // credit, debit, refund
            table.decimal('amount', 10, 2).notNullable();
            table.string('currency').defaultTo('XOF');
            table.decimal('previous_balance', 10, 2);
            table.decimal('new_balance', 10, 2);
            table.string('transaction_id').notNullable().unique(); // External ID (PayDunya) or Internal
            table.string('provider'); // paydunya, wave, internal
            table.string('status').defaultTo('pending');
            table.string('description');
            table.text('metadata'); // JSON
            table.timestamps(true, true);
        });
};

exports.down = function (knex) {
    return knex.schema
        .dropTable('transactions')
        .dropTable('wallets');
};
