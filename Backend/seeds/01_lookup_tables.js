export async function seed(knex) {
  const fuelTypes = [
    { code: 'PETROL', name: 'Petrol' },
    { code: 'DIESEL', name: 'Diesel' },
    { code: 'CNG', name: 'CNG' },
    { code: 'ELECTRIC', name: 'Electric' },
    { code: 'HYBRID', name: 'Hybrid' },
  ];

  const transmissionTypes = [
    { code: 'MANUAL', name: 'Manual' },
    { code: 'AUTOMATIC', name: 'Automatic' },
    { code: 'AMT', name: 'AMT' },
    { code: 'CVT', name: 'CVT' },
    { code: 'DCT', name: 'DCT' },
  ];

  const categories = [
    { name: 'Hatchback', slug: 'hatchback', display_order: 1, is_active: true },
    { name: 'Sedan', slug: 'sedan', display_order: 2, is_active: true },
    { name: 'SUV', slug: 'suv', display_order: 3, is_active: true },
    { name: 'MUV', slug: 'muv', display_order: 4, is_active: true },
    { name: 'Luxury', slug: 'luxury', display_order: 5, is_active: true },
  ];

  const brands = [
    { name: 'Maruti Suzuki', slug: 'maruti-suzuki', is_active: true },
    { name: 'Hyundai', slug: 'hyundai', is_active: true },
    { name: 'Tata', slug: 'tata', is_active: true },
    { name: 'Mahindra', slug: 'mahindra', is_active: true },
    { name: 'Honda', slug: 'honda', is_active: true },
    { name: 'Toyota', slug: 'toyota', is_active: true },
    { name: 'Kia', slug: 'kia', is_active: true },
    { name: 'Volkswagen', slug: 'volkswagen', is_active: true },
    { name: 'Skoda', slug: 'skoda', is_active: true },
    { name: 'MG', slug: 'mg', is_active: true },
  ];

  await knex('fuel_types').insert(fuelTypes).onConflict('code').ignore();
  await knex('transmission_types').insert(transmissionTypes).onConflict('code').ignore();
  await knex('car_categories').insert(categories).onConflict('slug').ignore();
  await knex('car_brands').insert(brands).onConflict('slug').ignore();
}
