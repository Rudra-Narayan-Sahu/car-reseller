import argon2 from 'argon2';

export async function seed(knex) {
  const email = process.env.ADMIN_SEED_EMAIL?.trim().toLowerCase();
  const password = process.env.ADMIN_SEED_PASSWORD;
  const fullName = process.env.ADMIN_SEED_NAME?.trim() || 'Autoza Super Admin';

  if (!email || !password || password.length < 12) {
    // Skip silently unless explicit seed credentials are supplied
    return;
  }

  const existing = await knex('admins').where({ email }).first('id');
  if (existing) return;

  const passwordHash = await argon2.hash(password, {
    type: argon2.argon2id,
    memoryCost: 65536,
    timeCost: 3,
    parallelism: 1,
  });

  await knex('admins').insert({
    email,
    full_name: fullName,
    password_hash: passwordHash,
    role: 'SUPER_ADMIN',
    is_active: true,
  });
}
