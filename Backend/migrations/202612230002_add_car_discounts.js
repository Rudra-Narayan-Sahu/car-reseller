/**
 * Adds car discount columns (`original_price`, `discount_amount`, `discount_percent`)
 * so SuperAdmin can manage flat or percentage discounts while keeping `selling_price`
 * as the live effective price across search, filters, and recommendations.
 * Written without `.after()` on sibling columns for full TiDB Cloud compatibility.
 */
export async function up(knex) {
  await knex.schema.alterTable('cars', (table) => {
    table.decimal('original_price', 12, 2).nullable().defaultTo(null);
    table.decimal('discount_amount', 12, 2).notNullable().defaultTo('0.00');
    table.decimal('discount_percent', 5, 2).notNullable().defaultTo('0.00');
  });

  await knex.schema.alterTable('cars', (table) => {
    table.index(
      ['publication_status', 'availability_status', 'deleted_at', 'discount_amount'],
      'idx_cars_discount_active'
    );
  });
}

export async function down(knex) {
  await knex.schema.alterTable('cars', (table) => {
    table.dropIndex(
      ['publication_status', 'availability_status', 'deleted_at', 'discount_amount'],
      'idx_cars_discount_active'
    );
  });

  await knex.schema.alterTable('cars', (table) => {
    table.dropColumn('discount_percent');
    table.dropColumn('discount_amount');
    table.dropColumn('original_price');
  });
}
