import { configureCloudinary } from '../src/config/cloudinary.js';
import { closeDatabaseConnection, db } from '../src/config/database.js';

async function main() {
  const confirm = process.argv.includes('--confirm');
  const client = configureCloudinary();
  if (!client) {
    throw new Error('Cloudinary credentials are not configured.');
  }

  const dbRows = await db('car_images').select('storage_public_id');
  const knownPublicIds = new Set(dbRows.map((row) => row.storage_public_id));

  const orphans = [];
  let nextCursor = undefined;

  do {
    const res = await client.api.resources({
      type: 'upload',
      resource_type: 'image',
      prefix: 'autoza/cars/',
      max_results: 100,
      ...(nextCursor ? { next_cursor: nextCursor } : {}),
    });

    for (const asset of res.resources || []) {
      if (!knownPublicIds.has(asset.public_id)) {
        orphans.push(asset.public_id);
      }
    }
    nextCursor = res.next_cursor;
  } while (nextCursor);

  console.log(`Found ${orphans.length} orphaned Cloudinary image(s).`);
  if (orphans.length === 0) return;

  if (!confirm) {
    console.log('Dry-run mode. Pass --confirm to delete:', orphans);
    return;
  }

  for (const publicId of orphans) {
    await client.uploader.destroy(publicId, { resource_type: 'image', invalidate: true });
    console.log(`Deleted orphan: ${publicId}`);
  }
}

main()
  .catch((err) => {
    console.error('Orphan cleanup failed:', err.message);
    process.exitCode = 1;
  })
  .finally(async () => {
    await closeDatabaseConnection();
  });
