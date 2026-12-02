import { getPool, runMigrations, closeDb } from '../src/db';
import { buildServer } from '../src/server';
import { FastifyInstance } from 'fastify';

export async function setupTestEnvironment(): Promise<{
  server: FastifyInstance;
}> {
  await runMigrations();

  const pool = getPool();
  const client = await pool.connect();

  try {
    // Truncate category-centric & auth tables (never truncates ad_settings/custom_banners)
    await client.query(`
      TRUNCATE TABLE
        issue_reports,
        category_entries,
        categories,
        sessions,
        users,
        admin_allowlist
      CASCADE;
    `);

    await client.query(`
      INSERT INTO admin_allowlist (email_normalized)
      VALUES ('admin@mobimatch.local')
      ON CONFLICT DO NOTHING;
    `);
  } finally {
    client.release();
  }

  const server = buildServer();
  await server.ready();

  return { server };
}

export async function cleanupTestEnvironment(): Promise<void> {
  await closeDb();
}
