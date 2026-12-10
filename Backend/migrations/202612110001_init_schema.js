/**
 * Autoza TiDB Cloud / MySQL 8 Normalized 3NF Initial Schema
 * - UTC DATETIME(3) timestamps across all tables
 * - No SQL triggers, stored procedures, or FULLTEXT indexes (TiDB compatible)
 * - Explicit foreign key constraints & Phase 7 composite indexes
 */
export async function up(knex) {
  const applyTableDefaults = (table) => {
    table.engine('InnoDB');
    table.charset('utf8mb4');
    table.collate('utf8mb4_unicode_ci');
  };

  // 1. admins
  await knex.schema.createTable('admins', (table) => {
    applyTableDefaults(table);
    table.specificType('id', 'BIGINT UNSIGNED NOT NULL AUTO_INCREMENT').primary();
    table.string('email', 255).notNullable();
    table.string('full_name', 120).notNullable();
    table.string('password_hash', 255).notNullable();
    table.string('role', 32).notNullable().defaultTo('SUPER_ADMIN');
    table.boolean('is_active').notNullable().defaultTo(true);
    table.specificType('failed_login_attempts', 'SMALLINT UNSIGNED NOT NULL DEFAULT 0');
    table.dateTime('locked_until', { precision: 3 }).nullable().defaultTo(null);
    table.dateTime('last_login_at', { precision: 3 }).nullable().defaultTo(null);
    table.dateTime('password_changed_at', { precision: 3 }).notNullable().defaultTo(knex.raw('CURRENT_TIMESTAMP(3)'));
    table.dateTime('created_at', { precision: 3 }).notNullable().defaultTo(knex.raw('CURRENT_TIMESTAMP(3)'));
    table
      .dateTime('updated_at', { precision: 3 })
      .notNullable()
      .defaultTo(knex.raw('CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3)'));

    table.unique(['email'], { indexName: 'uq_admins_email' });
  });

  // 2. admin_refresh_tokens
  await knex.schema.createTable('admin_refresh_tokens', (table) => {
    applyTableDefaults(table);
    table.specificType('id', 'BIGINT UNSIGNED NOT NULL AUTO_INCREMENT').primary();
    table.specificType('admin_id', 'BIGINT UNSIGNED NOT NULL');
    table.specificType('token_hash', 'CHAR(64) NOT NULL');
    table.specificType('token_family_id', 'CHAR(36) NOT NULL');
    table.string('user_agent', 512).nullable().defaultTo(null);
    table.string('ip_address', 45).nullable().defaultTo(null);
    table.dateTime('expires_at', { precision: 3 }).notNullable();
    table.dateTime('revoked_at', { precision: 3 }).nullable().defaultTo(null);
    table.specificType('replaced_by_token_id', 'BIGINT UNSIGNED NULL DEFAULT NULL');
    table.dateTime('created_at', { precision: 3 }).notNullable().defaultTo(knex.raw('CURRENT_TIMESTAMP(3)'));

    table.unique(['token_hash'], { indexName: 'uq_refresh_token_hash' });
    table.index(['admin_id', 'revoked_at', 'expires_at'], 'idx_refresh_admin_active');
    table.index(['token_family_id'], 'idx_refresh_family');
    table
      .foreign('admin_id', 'fk_refresh_admin')
      .references('id')
      .inTable('admins')
      .onDelete('CASCADE')
      .onUpdate('RESTRICT');
  });

  // 3. car_brands
  await knex.schema.createTable('car_brands', (table) => {
    applyTableDefaults(table);
    table.specificType('id', 'INT UNSIGNED NOT NULL AUTO_INCREMENT').primary();
    table.string('name', 80).notNullable();
    table.string('slug', 100).notNullable();
    table.string('logo_url', 500).nullable().defaultTo(null);
    table.boolean('is_active').notNullable().defaultTo(true);
    table.dateTime('created_at', { precision: 3 }).notNullable().defaultTo(knex.raw('CURRENT_TIMESTAMP(3)'));
    table
      .dateTime('updated_at', { precision: 3 })
      .notNullable()
      .defaultTo(knex.raw('CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3)'));

    table.unique(['name'], { indexName: 'uq_brands_name' });
    table.unique(['slug'], { indexName: 'uq_brands_slug' });
    table.index(['is_active', 'name'], 'idx_brands_active_name');
  });

  // 4. car_categories
  await knex.schema.createTable('car_categories', (table) => {
    applyTableDefaults(table);
    table.specificType('id', 'INT UNSIGNED NOT NULL AUTO_INCREMENT').primary();
    table.string('name', 80).notNullable();
    table.string('slug', 100).notNullable();
    table.specificType('display_order', 'SMALLINT UNSIGNED NOT NULL DEFAULT 0');
    table.boolean('is_active').notNullable().defaultTo(true);
    table.dateTime('created_at', { precision: 3 }).notNullable().defaultTo(knex.raw('CURRENT_TIMESTAMP(3)'));
    table
      .dateTime('updated_at', { precision: 3 })
      .notNullable()
      .defaultTo(knex.raw('CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3)'));

    table.unique(['name'], { indexName: 'uq_categories_name' });
    table.unique(['slug'], { indexName: 'uq_categories_slug' });
    table.index(['is_active', 'display_order'], 'idx_categories_active_order');
  });

  // 5. fuel_types
  await knex.schema.createTable('fuel_types', (table) => {
    applyTableDefaults(table);
    table.specificType('id', 'TINYINT UNSIGNED NOT NULL AUTO_INCREMENT').primary();
    table.string('code', 32).notNullable();
    table.string('name', 50).notNullable();

    table.unique(['code'], { indexName: 'uq_fuel_code' });
    table.unique(['name'], { indexName: 'uq_fuel_name' });
  });

  // 6. transmission_types
  await knex.schema.createTable('transmission_types', (table) => {
    applyTableDefaults(table);
    table.specificType('id', 'TINYINT UNSIGNED NOT NULL AUTO_INCREMENT').primary();
    table.string('code', 32).notNullable();
    table.string('name', 50).notNullable();

    table.unique(['code'], { indexName: 'uq_transmission_code' });
    table.unique(['name'], { indexName: 'uq_transmission_name' });
  });

  // 7. cars
  await knex.schema.createTable('cars', (table) => {
    applyTableDefaults(table);
    table.specificType('id', 'BIGINT UNSIGNED NOT NULL AUTO_INCREMENT').primary();
    table.specificType('brand_id', 'INT UNSIGNED NOT NULL');
    table.specificType('category_id', 'INT UNSIGNED NOT NULL');
    table.specificType('fuel_type_id', 'TINYINT UNSIGNED NOT NULL');
    table.specificType('transmission_type_id', 'TINYINT UNSIGNED NOT NULL');
    table.specificType('created_by_admin_id', 'BIGINT UNSIGNED NOT NULL');

    table.string('slug', 180).notNullable();
    table.string('name', 150).notNullable();
    table.string('model', 100).notNullable();
    table.string('variant', 100).nullable().defaultTo(null);

    table.specificType('manufacturing_year', 'SMALLINT UNSIGNED NOT NULL');
    table.specificType('registration_year', 'SMALLINT UNSIGNED NULL DEFAULT NULL');
    table.decimal('mileage_kmpl', 5, 2).nullable().defaultTo(null);
    table.specificType('engine_cc', 'SMALLINT UNSIGNED NULL DEFAULT NULL');
    table.specificType('kilometers_driven', 'INT UNSIGNED NOT NULL');

    table.decimal('selling_price', 12, 2).notNullable();
    table.boolean('is_negotiable').notNullable().defaultTo(true);

    table.string('color', 50).nullable().defaultTo(null);
    table.specificType('ownership_count', 'TINYINT UNSIGNED NOT NULL DEFAULT 1');
    table.string('registration_state', 60).nullable().defaultTo(null);
    table.string('registration_city', 60).nullable().defaultTo(null);
    table.text('description').nullable();

    table.string('publication_status', 20).notNullable().defaultTo('DRAFT');
    table.string('availability_status', 20).notNullable().defaultTo('AVAILABLE');
    table.boolean('is_featured').notNullable().defaultTo(false);

    table.dateTime('published_at', { precision: 3 }).nullable().defaultTo(null);
    table.dateTime('sold_at', { precision: 3 }).nullable().defaultTo(null);
    table.dateTime('created_at', { precision: 3 }).notNullable().defaultTo(knex.raw('CURRENT_TIMESTAMP(3)'));
    table
      .dateTime('updated_at', { precision: 3 })
      .notNullable()
      .defaultTo(knex.raw('CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3)'));
    table.dateTime('deleted_at', { precision: 3 }).nullable().defaultTo(null);

    table.unique(['slug'], { indexName: 'uq_cars_slug' });

    // Composite indexes justified in Phase 7
    table.index(
      ['publication_status', 'availability_status', 'deleted_at', 'published_at', 'id'],
      'idx_cars_pub_avail_pubat'
    );
    table.index(
      ['publication_status', 'availability_status', 'deleted_at', 'is_featured', 'published_at', 'id'],
      'idx_cars_pub_avail_featured_pubat'
    );
    table.index(
      ['publication_status', 'availability_status', 'deleted_at', 'selling_price', 'id'],
      'idx_cars_pub_avail_price'
    );
    table.index(
      ['publication_status', 'availability_status', 'deleted_at', 'brand_id', 'selling_price'],
      'idx_cars_pub_avail_brand_price'
    );
    table.index(
      ['publication_status', 'availability_status', 'deleted_at', 'category_id', 'transmission_type_id'],
      'idx_cars_pub_avail_cat_trans'
    );
    table.index(
      ['publication_status', 'availability_status', 'deleted_at', 'fuel_type_id', 'selling_price'],
      'idx_cars_pub_avail_fuel_price'
    );
    table.index(
      ['publication_status', 'availability_status', 'deleted_at', 'manufacturing_year', 'kilometers_driven'],
      'idx_cars_pub_avail_year_km'
    );
    table.index(
      ['deleted_at', 'publication_status', 'availability_status', 'updated_at'],
      'idx_cars_admin_status_updated'
    );

    table
      .foreign('brand_id', 'fk_cars_brand')
      .references('id')
      .inTable('car_brands')
      .onDelete('RESTRICT')
      .onUpdate('RESTRICT');
    table
      .foreign('category_id', 'fk_cars_category')
      .references('id')
      .inTable('car_categories')
      .onDelete('RESTRICT')
      .onUpdate('RESTRICT');
    table
      .foreign('fuel_type_id', 'fk_cars_fuel')
      .references('id')
      .inTable('fuel_types')
      .onDelete('RESTRICT')
      .onUpdate('RESTRICT');
    table
      .foreign('transmission_type_id', 'fk_cars_transmission')
      .references('id')
      .inTable('transmission_types')
      .onDelete('RESTRICT')
      .onUpdate('RESTRICT');
    table
      .foreign('created_by_admin_id', 'fk_cars_admin')
      .references('id')
      .inTable('admins')
      .onDelete('RESTRICT')
      .onUpdate('RESTRICT');
  });

  // 8. car_images
  await knex.schema.createTable('car_images', (table) => {
    applyTableDefaults(table);
    table.specificType('id', 'BIGINT UNSIGNED NOT NULL AUTO_INCREMENT').primary();
    table.specificType('car_id', 'BIGINT UNSIGNED NOT NULL');
    table.string('storage_provider', 32).notNullable().defaultTo('CLOUDINARY');
    table.string('storage_public_id', 255).notNullable();
    table.string('image_url', 600).notNullable();
    table.specificType('width', 'SMALLINT UNSIGNED NULL DEFAULT NULL');
    table.specificType('height', 'SMALLINT UNSIGNED NULL DEFAULT NULL');
    table.specificType('file_size_bytes', 'INT UNSIGNED NULL DEFAULT NULL');
    table.string('mime_type', 64).notNullable();
    table.boolean('is_primary').notNullable().defaultTo(false);
    table.specificType('display_order', 'SMALLINT UNSIGNED NOT NULL DEFAULT 0');
    table.dateTime('created_at', { precision: 3 }).notNullable().defaultTo(knex.raw('CURRENT_TIMESTAMP(3)'));

    table.unique(['storage_public_id'], { indexName: 'uq_car_images_public_id' });
    table.index(['car_id', 'is_primary', 'display_order'], 'idx_car_images_car_primary_order');
    table
      .foreign('car_id', 'fk_car_images_car')
      .references('id')
      .inTable('cars')
      .onDelete('CASCADE')
      .onUpdate('RESTRICT');
  });

  // 9. audit_logs
  await knex.schema.createTable('audit_logs', (table) => {
    applyTableDefaults(table);
    table.specificType('id', 'BIGINT UNSIGNED NOT NULL AUTO_INCREMENT').primary();
    table.specificType('admin_id', 'BIGINT UNSIGNED NOT NULL');
    table.string('action', 64).notNullable();
    table.string('entity_type', 48).notNullable();
    table.specificType('entity_id', 'BIGINT UNSIGNED NULL DEFAULT NULL');
    table.json('changes_json').nullable();
    table.string('ip_address', 45).nullable().defaultTo(null);
    table.string('request_id', 64).nullable().defaultTo(null);
    table.dateTime('created_at', { precision: 3 }).notNullable().defaultTo(knex.raw('CURRENT_TIMESTAMP(3)'));

    table.index(['entity_type', 'entity_id', 'created_at'], 'idx_audit_entity');
    table.index(['admin_id', 'created_at'], 'idx_audit_admin_time');
    table
      .foreign('admin_id', 'fk_audit_admin')
      .references('id')
      .inTable('admins')
      .onDelete('RESTRICT')
      .onUpdate('RESTRICT');
  });

  // 10. customer_inquiries
  await knex.schema.createTable('customer_inquiries', (table) => {
    applyTableDefaults(table);
    table.specificType('id', 'BIGINT UNSIGNED NOT NULL AUTO_INCREMENT').primary();
    table.specificType('car_id', 'BIGINT UNSIGNED NULL DEFAULT NULL');
    table.string('channel', 32).notNullable().defaultTo('WHATSAPP_CLICK');
    table.string('external_message_id', 128).nullable().defaultTo(null);
    table.string('customer_name', 100).nullable().defaultTo(null);
    table.string('customer_phone_masked', 32).nullable().defaultTo(null);
    table.string('message_preview', 500).nullable().defaultTo(null);
    table.string('status', 32).notNullable().defaultTo('INITIATED');
    table.dateTime('created_at', { precision: 3 }).notNullable().defaultTo(knex.raw('CURRENT_TIMESTAMP(3)'));

    table.unique(['external_message_id'], { indexName: 'uq_inquiry_external_msg' });
    table.index(['car_id', 'created_at'], 'idx_inquiries_car_time');
    table.index(['status', 'created_at'], 'idx_inquiries_status_time');
    table
      .foreign('car_id', 'fk_inquiries_car')
      .references('id')
      .inTable('cars')
      .onDelete('SET NULL')
      .onUpdate('RESTRICT');
  });
}

export async function down(knex) {
  await knex.schema.dropTableIfExists('customer_inquiries');
  await knex.schema.dropTableIfExists('audit_logs');
  await knex.schema.dropTableIfExists('car_images');
  await knex.schema.dropTableIfExists('cars');
  await knex.schema.dropTableIfExists('transmission_types');
  await knex.schema.dropTableIfExists('fuel_types');
  await knex.schema.dropTableIfExists('car_categories');
  await knex.schema.dropTableIfExists('car_brands');
  await knex.schema.dropTableIfExists('admin_refresh_tokens');
  await knex.schema.dropTableIfExists('admins');
}
