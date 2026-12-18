import knex from 'knex';
import { describe, expect, it } from 'vitest';
import { carsRepository, escapeLikePattern } from '../../src/modules/cars/cars.repository.js';

const mockKnex = knex({ client: 'mysql2' });

describe('carsRepository SQL generation (Phase 7)', () => {
  it('enforces public visibility gate, parameterized filters, and whitelisted sort', () => {
    const qb = carsRepository.buildPublicListQuery(
      mockKnex,
      {
        minPrice: 500000,
        maxPrice: 1500000,
        fuelCode: 'petrol',
        q: "Creta' OR 1=1 --",
      },
      { sort: 'price_asc', limit: 12, offset: 0 }
    );

    const { sql, bindings } = qb.toSQL();

    expect(sql).toContain("`c`.`publication_status` = ?");
    expect(sql).toContain("`c`.`availability_status` = ?");
    expect(sql).toContain("`c`.`deleted_at` is null");
    expect(sql).toContain("order by `c`.`selling_price` asc, `c`.`id` asc");
    expect(sql).not.toContain('select *');
    expect(sql).not.toContain('created_by_admin_id');
    expect(bindings).toContain('PUBLISHED');
    expect(bindings).toContain('AVAILABLE');
    expect(bindings).toContain('PETROL');
    expect(bindings).toContain("%Creta' OR 1=1 --%");
  });

  it('falls back to newest sort when unknown sort key is supplied', () => {
    const qb = carsRepository.buildPublicListQuery(mockKnex, {}, { sort: 'DROP TABLE cars;--' });
    const { sql } = qb.toSQL();
    expect(sql).toContain('order by `c`.`published_at` desc, `c`.`id` desc');
  });

  it('escapes SQL LIKE wildcards and filters featured cars when requested', () => {
    expect(escapeLikePattern('100%_test\\car')).toBe('100\\%\\_test\\\\car');
    const qb = carsRepository.buildPublicListQuery(mockKnex, {
      featured: true,
      q: '100%_SUV',
    });
    const { sql, bindings } = qb.toSQL();
    expect(sql).toContain('`c`.`is_featured` = ?');
    expect(bindings).toContain(true);
    expect(bindings).toContain('%100\\%\\_SUV%');
  });
});
