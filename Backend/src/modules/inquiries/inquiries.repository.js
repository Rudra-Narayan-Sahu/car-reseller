import { db } from '../../config/database.js';

export const inquiriesRepository = {
  async createInquiry(executor = db, data) {
    const [insertedId] = await executor('customer_inquiries').insert({
      car_id: data.carId ?? null,
      channel: data.channel || 'WHATSAPP_CLICK',
      external_message_id: data.externalMessageId ?? null,
      customer_name: data.customerName ?? null,
      customer_phone_masked: data.customerPhoneMasked ?? null,
      message_preview: data.messagePreview ?? null,
      status: data.status || 'INITIATED',
    });

    return executor('customer_inquiries').where({ id: insertedId }).first();
  },

  async findInquiries(executor = db, { carId = undefined, offset = 0, limit = 20 } = {}) {
    const applyFilter = (qb) => {
      if (carId !== undefined) qb.where('ci.car_id', carId);
      return qb;
    };

    const countPromise = applyFilter(executor('customer_inquiries as ci')).count('ci.id as total').first();
    const rowsPromise = applyFilter(
      executor('customer_inquiries as ci').leftJoin('cars as c', 'ci.car_id', 'c.id')
    )
      .select(
        'ci.id',
        'ci.car_id',
        'ci.channel',
        'ci.customer_name',
        'ci.customer_phone_masked',
        'ci.message_preview',
        'ci.status',
        'ci.created_at',
        'c.name as car_name',
        'c.slug as car_slug'
      )
      .orderBy('ci.created_at', 'desc')
      .limit(limit)
      .offset(offset);

    const [countRow, rows] = await Promise.all([countPromise, rowsPromise]);
    return { rows, total: Number(countRow?.total || 0) };
  },
};
