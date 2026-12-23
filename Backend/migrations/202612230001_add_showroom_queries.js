/**
 * Adds `showroom_queries` table for Pandara Showroom homepage enquiries
 * (Test Drive, Re-Finance, Car Spa, Sell/Exchange, and Vehicle Enquiries).
 */
export async function up(knex) {
  await knex.schema.createTable('showroom_queries', (table) => {
    table.engine('InnoDB');
    table.charset('utf8mb4');
    table.collate('utf8mb4_unicode_ci');

    table.specificType('id', 'BIGINT UNSIGNED NOT NULL AUTO_INCREMENT').primary();
    table.specificType('car_id', 'BIGINT UNSIGNED NULL DEFAULT NULL');
    table.string('customer_name', 100).notNullable();
    table.string('customer_phone_masked', 32).notNullable();
    table.string('service_interest', 64).notNullable().defaultTo('Buy / Test Drive a Car');
    table.string('message', 500).nullable().defaultTo(null);
    table.string('status', 24).notNullable().defaultTo('NEW');
    table.dateTime('created_at', { precision: 3 }).notNullable().defaultTo(knex.raw('CURRENT_TIMESTAMP(3)'));
    table
      .dateTime('updated_at', { precision: 3 })
      .notNullable()
      .defaultTo(knex.raw('CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3)'));

    table.index(['status', 'created_at'], 'idx_showroom_queries_status_time');
    table.index(['car_id', 'created_at'], 'idx_showroom_queries_car_time');
    table.index(['created_at', 'id'], 'idx_showroom_queries_time');

    table
      .foreign('car_id', 'fk_showroom_queries_car')
      .references('id')
      .inTable('cars')
      .onDelete('SET NULL')
      .onUpdate('RESTRICT');
  });
}

export async function down(knex) {
  await knex.schema.dropTableIfExists('showroom_queries');
}
