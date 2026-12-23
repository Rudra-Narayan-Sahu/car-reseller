import { db } from '../../config/database.js';
import { escapeLikePattern } from '../cars/cars.repository.js';

export const showroomQueriesRepository = {
  async createQuery(executor = db, data) {
    const [insertedId] = await executor('showroom_queries').insert({
      car_id: data.carId ?? null,
      customer_name: data.customerName,
      customer_phone_masked: data.customerPhoneMasked,
      service_interest: data.serviceInterest,
      message: data.message ?? null,
      status: data.status || 'NEW',
    });

    return this.findById(executor, insertedId);
  },

  async findById(executor = db, queryId) {
    return executor('showroom_queries as sq')
      .leftJoin('cars as c', 'sq.car_id', 'c.id')
      .select(
        'sq.id',
        'sq.car_id',
        'sq.customer_name',
        'sq.customer_phone_masked',
        'sq.service_interest',
        'sq.message',
        'sq.status',
        'sq.created_at',
        'sq.updated_at',
        'c.name as car_name',
        'c.slug as car_slug'
      )
      .where('sq.id', queryId)
      .first();
  },

  async updateStatus(executor = db, queryId, status) {
    await executor('showroom_queries').where({ id: queryId }).update({ status });
    return this.findById(executor, queryId);
  },

  async findQueries(executor = db, { status = 'all', search = '', offset = 0, limit = 20 } = {}) {
    const applyFilter = (qb) => {
      if (status && status !== 'all') {
        qb.where('sq.status', status);
      }
      if (search) {
        const escaped = escapeLikePattern(search);
        if (escaped) {
          const pattern = `%${escaped}%`;
          qb.andWhere(function searchShowroomQueries() {
            this.where('sq.customer_name', 'like', pattern)
              .orWhere('sq.service_interest', 'like', pattern)
              .orWhere('sq.message', 'like', pattern)
              .orWhere('c.name', 'like', pattern);
          });
        }
      }
      return qb;
    };

    const [countRow, rows, summaryRows] = await Promise.all([
      applyFilter(executor('showroom_queries as sq').leftJoin('cars as c', 'sq.car_id', 'c.id'))
        .count('sq.id as total')
        .first(),
      applyFilter(executor('showroom_queries as sq').leftJoin('cars as c', 'sq.car_id', 'c.id'))
        .select(
          'sq.id',
          'sq.car_id',
          'sq.customer_name',
          'sq.customer_phone_masked',
          'sq.service_interest',
          'sq.message',
          'sq.status',
          'sq.created_at',
          'sq.updated_at',
          'c.name as car_name',
          'c.slug as car_slug'
        )
        .orderBy('sq.created_at', 'desc')
        .orderBy('sq.id', 'desc')
        .limit(limit)
        .offset(offset),
      executor('showroom_queries').select('status').count('id as count').groupBy('status'),
    ]);

    const summary = { totalQueries: 0, newCount: 0, contactedCount: 0, resolvedCount: 0 };
    for (const s of summaryRows || []) {
      const cnt = Number(s.count || 0);
      summary.totalQueries += cnt;
      if (s.status === 'NEW') summary.newCount += cnt;
      if (s.status === 'CONTACTED') summary.contactedCount += cnt;
      if (s.status === 'RESOLVED') summary.resolvedCount += cnt;
    }

    return {
      rows,
      total: Number(countRow?.total || 0),
      summary,
    };
  },
};
