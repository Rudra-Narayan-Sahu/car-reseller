import { db } from '../../config/database.js';

export const dashboardRepository = {
  async getInventoryCounts(executor = db) {
    return executor('cars')
      .select('publication_status', 'availability_status', 'is_featured')
      .count('id as count')
      .whereNull('deleted_at')
      .groupBy('publication_status', 'availability_status', 'is_featured');
  },

  async getRecentCars(executor = db, { orderBy = 'created_at', limit = 5 } = {}) {
    const safeCol = orderBy === 'updated_at' ? 'c.updated_at' : 'c.created_at';
    return executor('cars as c')
      .innerJoin('car_brands as b', 'c.brand_id', 'b.id')
      .select(
        'c.id',
        'c.slug',
        'c.name',
        'c.selling_price',
        'c.publication_status',
        'c.availability_status',
        'c.is_featured',
        'c.created_at',
        'c.updated_at',
        'b.name as brand_name'
      )
      .whereNull('c.deleted_at')
      .orderBy(safeCol, 'desc')
      .orderBy('c.id', 'desc')
      .limit(limit);
  },

  async getInquiryMetrics(executor = db) {
    const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
    const [totalRow, recentRow] = await Promise.all([
      executor('customer_inquiries').count('id as total').first(),
      executor('customer_inquiries').where('created_at', '>=', sevenDaysAgo).count('id as total').first(),
    ]);

    return {
      totalInquiries: Number(totalRow?.total || 0),
      inquiriesLast7Days: Number(recentRow?.total || 0),
    };
  },

  async getShowroomQueryMetrics(executor = db) {
    const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
    const [totalRow, newRow, recentRow] = await Promise.all([
      executor('showroom_queries').count('id as total').first(),
      executor('showroom_queries').where({ status: 'NEW' }).count('id as total').first(),
      executor('showroom_queries').where('created_at', '>=', sevenDaysAgo).count('id as total').first(),
    ]);

    return {
      totalQueries: Number(totalRow?.total || 0),
      newQueries: Number(newRow?.total || 0),
      queriesLast7Days: Number(recentRow?.total || 0),
    };
  },
};
