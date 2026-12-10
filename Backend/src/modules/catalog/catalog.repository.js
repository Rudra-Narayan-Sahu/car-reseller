import { db } from '../../config/database.js';

export const catalogRepository = {
  async findAllCategories(executor = db, { activeOnly = true } = {}) {
    const qb = executor('car_categories').select('id', 'name', 'slug', 'display_order', 'is_active');
    if (activeOnly) {
      qb.where('is_active', true);
    }
    return qb.orderBy('display_order', 'asc').orderBy('name', 'asc');
  },

  async findAllBrands(executor = db, { activeOnly = true, withCounts = false } = {}) {
    if (!withCounts) {
      const qb = executor('car_brands').select('id', 'name', 'slug', 'logo_url', 'is_active');
      if (activeOnly) {
        qb.where('is_active', true);
      }
      return qb.orderBy('name', 'asc');
    }

    const qb = executor('car_brands as b')
      .leftJoin('cars as c', function joinPublishedAvailable() {
        this.on('c.brand_id', '=', 'b.id')
          .andOnVal('c.publication_status', '=', 'PUBLISHED')
          .andOnVal('c.availability_status', '=', 'AVAILABLE')
          .andOnNull('c.deleted_at');
      })
      .select('b.id', 'b.name', 'b.slug', 'b.logo_url', 'b.is_active')
      .count('c.id as available_count')
      .groupBy('b.id', 'b.name', 'b.slug', 'b.logo_url', 'b.is_active');

    if (activeOnly) {
      qb.where('b.is_active', true);
    }

    return qb.orderBy('b.name', 'asc');
  },

  async findAllFuelTypes(executor = db) {
    return executor('fuel_types').select('id', 'code', 'name').orderBy('id', 'asc');
  },

  async findAllTransmissionTypes(executor = db) {
    return executor('transmission_types').select('id', 'code', 'name').orderBy('id', 'asc');
  },
};
