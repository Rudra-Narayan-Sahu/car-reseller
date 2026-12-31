/**
 * Performance optimization indexes for audit log pagination, warning filtering,
 * and customer inquiry chronological views.
 */
export async function up(knex) {
  await knex.schema.alterTable('audit_logs', (table) => {
    table.index(['created_at', 'id'], 'idx_audit_created_id');
    table.index(['action', 'created_at'], 'idx_audit_action_created');
  });

  await knex.schema.alterTable('customer_inquiries', (table) => {
    table.index(['created_at', 'id'], 'idx_inquiries_created_id');
  });
}

export async function down(knex) {
  await knex.schema.alterTable('customer_inquiries', (table) => {
    table.dropIndex(['created_at', 'id'], 'idx_inquiries_created_id');
  });

  await knex.schema.alterTable('audit_logs', (table) => {
    table.dropIndex(['action', 'created_at'], 'idx_audit_action_created');
    table.dropIndex(['created_at', 'id'], 'idx_audit_created_id');
  });
}
