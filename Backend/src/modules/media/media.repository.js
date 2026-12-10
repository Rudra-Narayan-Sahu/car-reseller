import { db } from '../../config/database.js';

export const mediaRepository = {
  async findImagesByCarId(executor = db, carId) {
    return executor('car_images')
      .select('id', 'car_id', 'image_url', 'width', 'height', 'is_primary', 'display_order')
      .where({ car_id: carId })
      .orderBy('is_primary', 'desc')
      .orderBy('display_order', 'asc')
      .orderBy('id', 'asc');
  },

  async findPrimaryImagesByCarIds(executor = db, carIds) {
    if (!carIds || carIds.length === 0) return [];
    return executor('car_images')
      .select('car_id', 'image_url', 'width', 'height')
      .whereIn('car_id', carIds)
      .andWhere('is_primary', true);
  },

  async countImagesByCarId(executor = db, carId) {
    const row = await executor('car_images').where({ car_id: carId }).count('id as total').first();
    return Number(row?.total || 0);
  },

  async hasPrimaryImage(executor = db, carId) {
    const row = await executor('car_images').where({ car_id: carId, is_primary: true }).first('id');
    return Boolean(row);
  },

  async insertCarImages(trx, rows) {
    if (!rows || rows.length === 0) return [];
    const [firstId] = await trx('car_images').insert(rows);
    return trx('car_images')
      .select('id', 'car_id', 'storage_public_id', 'image_url', 'width', 'height', 'is_primary', 'display_order')
      .where('id', '>=', firstId)
      .andWhere('car_id', rows[0].car_id)
      .orderBy('id', 'asc');
  },

  async findImageByIdForUpdate(trx, imageId) {
    return trx('car_images').where({ id: imageId }).forUpdate().first();
  },

  async setPrimaryImageAtomic(trx, { carId, imageId }) {
    const target = await trx('car_images').where({ id: imageId, car_id: carId }).forUpdate().first();
    if (!target) return null;

    await trx('car_images').where({ car_id: carId, is_primary: true }).update({ is_primary: false });
    await trx('car_images').where({ id: imageId, car_id: carId }).update({ is_primary: true });

    return trx('car_images')
      .select('id', 'car_id', 'image_url', 'width', 'height', 'is_primary', 'display_order')
      .where({ id: imageId })
      .first();
  },

  async deleteImageAndPromoteNext(trx, imageId) {
    const existing = await trx('car_images').where({ id: imageId }).forUpdate().first();
    if (!existing) return null;

    await trx('car_images').where({ id: imageId }).del();

    if (existing.is_primary) {
      const nextCandidate = await trx('car_images')
        .where({ car_id: existing.car_id })
        .orderBy('display_order', 'asc')
        .orderBy('id', 'asc')
        .forUpdate()
        .first('id');

      if (nextCandidate) {
        await trx('car_images').where({ id: nextCandidate.id }).update({ is_primary: true });
      }
    }

    return existing;
  },
};
