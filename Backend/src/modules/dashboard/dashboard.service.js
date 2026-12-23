import { CACHE_NAMESPACES, CACHE_TTLS, cacheKeys } from '../../cache/cacheKeys.js';
import { cacheManager as defaultCacheManager } from '../../cache/cacheManager.js';
import { db as defaultDb } from '../../config/database.js';
import { dashboardRepository as defaultDashboardRepository } from './dashboard.repository.js';

function aggregateCounts(rows = []) {
  const summary = {
    totalListed: 0,
    available: 0,
    sold: 0,
    draft: 0,
    featured: 0,
  };

  for (const row of rows) {
    const count = Number(row.count || 0);
    summary.totalListed += count;

    if (row.publication_status === 'DRAFT') {
      summary.draft += count;
    }
    if (row.availability_status === 'SOLD') {
      summary.sold += count;
    }
    if (row.publication_status === 'PUBLISHED' && row.availability_status === 'AVAILABLE') {
      summary.available += count;
      if (row.is_featured) {
        summary.featured += count;
      }
    }
  }

  return summary;
}

function mapRecentCar(row) {
  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    brandName: row.brand_name,
    sellingPrice: String(row.selling_price),
    publicationStatus: row.publication_status,
    availabilityStatus: row.availability_status,
    isFeatured: Boolean(row.is_featured),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function createDashboardService({
  db = defaultDb,
  dashboardRepo = defaultDashboardRepository,
  cache = defaultCacheManager,
} = {}) {
  return {
    async getSummary() {
      // Strictly isolated admin cache namespace (never exposed publicly)
      const adminNs = await cache.getNamespaceVersion(CACHE_NAMESPACES.ADMIN_DASH);
      const cacheKey = adminNs ? cacheKeys.adminDashboard(adminNs) : null;

      return cache.getOrSet(cacheKey, CACHE_TTLS.ADMIN_DASHBOARD, async () => {
        const [countRows, recentAdditions, recentUpdates, inquiryMetrics, showroomQueryMetrics] = await Promise.all([
          dashboardRepo.getInventoryCounts(db),
          dashboardRepo.getRecentCars(db, { orderBy: 'created_at', limit: 5 }),
          dashboardRepo.getRecentCars(db, { orderBy: 'updated_at', limit: 5 }),
          dashboardRepo.getInquiryMetrics(db),
          typeof dashboardRepo.getShowroomQueryMetrics === 'function'
            ? dashboardRepo.getShowroomQueryMetrics(db)
            : Promise.resolve({ totalQueries: 0, newQueries: 0, queriesLast7Days: 0 }),
        ]);

        return {
          inventory: aggregateCounts(countRows),
          inquiries: inquiryMetrics,
          showroomQueries: showroomQueryMetrics,
          recentAdditions: recentAdditions.map(mapRecentCar),
          recentUpdates: recentUpdates.map(mapRecentCar),
        };
      });
    },
  };
}

export const dashboardService = createDashboardService();
