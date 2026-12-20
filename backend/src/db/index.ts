import { Pool, PoolClient } from 'pg';
import { drizzle, NodePgDatabase } from 'drizzle-orm/node-postgres';
import fs from 'fs';
import path from 'path';
import { config } from '../config';
import * as schema from './schema';

let pool: Pool | null = null;
let dbInstance: NodePgDatabase<typeof schema> | null = null;

const FALLBACK_SCHEMA_SQL = `
DO $$
BEGIN
    CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
EXCEPTION
    WHEN OTHERS THEN
        RAISE NOTICE 'uuid-ossp extension skipped or already exists';
END $$;

-- 1. Users
CREATE TABLE IF NOT EXISTS users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    google_sub TEXT UNIQUE NOT NULL,
    email TEXT NOT NULL,
    name TEXT NOT NULL,
    phone TEXT NOT NULL,
    shop_name TEXT NOT NULL,
    city TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'active',
    terms_accepted_at TIMESTAMPTZ NOT NULL,
    privacy_accepted_at TIMESTAMPTZ NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    deleted_at TIMESTAMPTZ
);
CREATE INDEX IF NOT EXISTS users_email_idx ON users(email);
CREATE UNIQUE INDEX IF NOT EXISTS users_google_sub_idx ON users(google_sub);

-- 2. Admin Allowlist
CREATE TABLE IF NOT EXISTS admin_allowlist (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email_normalized TEXT UNIQUE NOT NULL,
    added_by_admin_id UUID REFERENCES users(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE UNIQUE INDEX IF NOT EXISTS admin_allowlist_email_normalized_idx ON admin_allowlist(email_normalized);

-- 3. Sessions
CREATE TABLE IF NOT EXISTS sessions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    refresh_token_hash TEXT UNIQUE NOT NULL,
    device_label TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    last_used_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    expires_at TIMESTAMPTZ NOT NULL,
    revoked_at TIMESTAMPTZ
);
CREATE INDEX IF NOT EXISTS sessions_user_id_idx ON sessions(user_id);
CREATE UNIQUE INDEX IF NOT EXISTS sessions_refresh_token_hash_idx ON sessions(refresh_token_hash);

-- 4. Categories
CREATE TABLE IF NOT EXISTS categories (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    normalized_name TEXT UNIQUE NOT NULL,
    description TEXT,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    deactivated_at TIMESTAMPTZ
);
CREATE UNIQUE INDEX IF NOT EXISTS categories_normalized_name_idx ON categories(normalized_name);
CREATE INDEX IF NOT EXISTS categories_is_active_idx ON categories(is_active);

-- 4B. Optional Subcategories (unique per parent category)
CREATE TABLE IF NOT EXISTS subcategories (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    category_id UUID NOT NULL REFERENCES categories(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    normalized_name TEXT NOT NULL,
    description TEXT,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    deactivated_at TIMESTAMPTZ,
    UNIQUE (category_id, normalized_name)
);
CREATE UNIQUE INDEX IF NOT EXISTS subcategories_cat_normalized_name_idx ON subcategories(category_id, normalized_name);
CREATE INDEX IF NOT EXISTS subcategories_cat_active_idx ON subcategories(category_id, is_active);

-- 5. Category Entries
CREATE TABLE IF NOT EXISTS category_entries (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    category_id UUID NOT NULL REFERENCES categories(id) ON DELETE CASCADE,
    subcategory_id UUID REFERENCES subcategories(id) ON DELETE CASCADE,
    content TEXT NOT NULL,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    display_order INTEGER NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS category_entries_cat_active_order_idx ON category_entries(category_id, is_active, display_order);
ALTER TABLE category_entries ADD COLUMN IF NOT EXISTS subcategory_id UUID REFERENCES subcategories(id) ON DELETE CASCADE;
CREATE INDEX IF NOT EXISTS category_entries_subcat_active_order_idx ON category_entries(subcategory_id, is_active, display_order);

-- 6. Issue Reports
CREATE TABLE IF NOT EXISTS issue_reports (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES users(id) ON DELETE SET NULL,
    type TEXT NOT NULL,
    category_id UUID REFERENCES categories(id) ON DELETE SET NULL,
    entry_id UUID REFERENCES category_entries(id) ON DELETE SET NULL,
    description TEXT,
    status TEXT NOT NULL DEFAULT 'open',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS issue_reports_user_id_idx ON issue_reports(user_id);
CREATE INDEX IF NOT EXISTS issue_reports_status_idx ON issue_reports(status);
`;

export function getPool(): Pool {
  if (!pool) {
    const isProd = config.nodeEnv === 'production';
    const isLocalHost =
      config.databaseUrl.includes('localhost') ||
      config.databaseUrl.includes('127.0.0.1');

    pool = new Pool({
      connectionString: config.databaseUrl,
      max: 20,
      idleTimeoutMillis: 30000,
      connectionTimeoutMillis: 10000,
      ssl: isProd && !isLocalHost ? { rejectUnauthorized: false } : undefined,
    });
  }
  return pool;
}

export function getDb(): NodePgDatabase<typeof schema> {
  if (!dbInstance) {
    dbInstance = drizzle(getPool(), { schema });
  }
  return dbInstance;
}

export async function withTransaction<T>(
  callback: (client: PoolClient) => Promise<T>
): Promise<T> {
  const client = await getPool().connect();
  try {
    await client.query('BEGIN');
    const result = await callback(client);
    await client.query('COMMIT');
    return result;
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}

export async function runMigrations(): Promise<void> {
  const client = await getPool().connect();
  try {
    // 1. Cleanly remove obsolete model-centric tables (never touches users, sessions, allowlist, or ads tables)
    await client.query(`
      DROP TABLE IF EXISTS compatibility_group_members CASCADE;
      DROP TABLE IF EXISTS compatibility_groups CASCADE;
      DROP TABLE IF EXISTS model_requests CASCADE;
      DROP TABLE IF EXISTS mobile_models CASCADE;
      DROP TABLE IF EXISTS brands CASCADE;
      DROP TABLE IF EXISTS spare_part_categories CASCADE;
    `);

    // 2. Apply Category-Centric Schema
    const possiblePaths = [
      path.resolve(__dirname, '../../migrations/0001_initial_schema.sql'),
      path.resolve(__dirname, '../../../migrations/0001_initial_schema.sql'),
      path.resolve(process.cwd(), 'migrations/0001_initial_schema.sql'),
    ];

    let sqlContent: string | null = null;
    for (const p of possiblePaths) {
      if (fs.existsSync(p)) {
        sqlContent = fs.readFileSync(p, 'utf8');
        break;
      }
    }

    await client.query(sqlContent || FALLBACK_SCHEMA_SQL);

    // 3. Migrate issue_reports columns if upgrading from legacy model-centric schema
    await client.query(`
      ALTER TABLE issue_reports DROP COLUMN IF EXISTS model_id;
      ALTER TABLE issue_reports DROP COLUMN IF EXISTS group_id;
      ALTER TABLE issue_reports DROP CONSTRAINT IF EXISTS issue_reports_category_id_fkey;
      ALTER TABLE issue_reports ADD COLUMN IF NOT EXISTS entry_id UUID REFERENCES category_entries(id) ON DELETE SET NULL;
      ALTER TABLE category_entries ADD COLUMN IF NOT EXISTS subcategory_id UUID REFERENCES subcategories(id) ON DELETE CASCADE;
      CREATE INDEX IF NOT EXISTS category_entries_subcat_active_order_idx ON category_entries(subcategory_id, is_active, display_order);
      DO $$
      BEGIN
        IF NOT EXISTS (
          SELECT 1 FROM information_schema.table_constraints
          WHERE constraint_name = 'issue_reports_category_id_categories_fkey'
        ) THEN
          UPDATE issue_reports SET category_id = NULL
          WHERE category_id IS NOT NULL AND category_id NOT IN (SELECT id FROM categories);
          ALTER TABLE issue_reports
            ADD CONSTRAINT issue_reports_category_id_categories_fkey
            FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE SET NULL;
        END IF;
      END $$;
    `);

    console.log('Database migration (category-centric v2.0) executed successfully.');

    // 4. Seed INITIAL_ADMIN_EMAIL if configured and not present
    if (config.initialAdminEmail) {
      const normalizedEmail = config.initialAdminEmail.trim().toLowerCase();
      const existing = await client.query(
        'SELECT id FROM admin_allowlist WHERE email_normalized = $1 LIMIT 1',
        [normalizedEmail]
      );

      if (existing.rowCount === 0) {
        await client.query(
          'INSERT INTO admin_allowlist (email_normalized) VALUES ($1) ON CONFLICT (email_normalized) DO NOTHING',
          [normalizedEmail]
        );
        console.log(`Bootstrapped initial admin allowlist entry for: ${normalizedEmail}`);
      }
    }

    // 5. Ad Settings & Custom Banners Tables (Preserved untouched)
    await client.query(`
      CREATE TABLE IF NOT EXISTS ad_settings (
          id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
          ads_enabled BOOLEAN NOT NULL DEFAULT TRUE,
          ad_provider TEXT NOT NULL DEFAULT 'admob',
          admob_app_id TEXT NOT NULL DEFAULT 'ca-app-pub-3059752953204133~8705835888',
          admob_banner_id TEXT NOT NULL DEFAULT 'ca-app-pub-3059752953204133/2499520182',
          admob_interstitial_id TEXT NOT NULL DEFAULT 'ca-app-pub-3940256099942544/1033173712',
          admob_rewarded_id TEXT NOT NULL DEFAULT 'ca-app-pub-3940256099942544/5224354917',
          show_on_home BOOLEAN NOT NULL DEFAULT TRUE,
          show_on_results BOOLEAN NOT NULL DEFAULT TRUE,
          show_on_catalog BOOLEAN NOT NULL DEFAULT TRUE,
          show_in_listings BOOLEAN NOT NULL DEFAULT TRUE,
          listing_ad_interval INTEGER NOT NULL DEFAULT 5,
          in_house_share_percent INTEGER NOT NULL DEFAULT 50,
          banner_refresh_interval_sec INTEGER NOT NULL DEFAULT 30,
          updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );

      ALTER TABLE ad_settings ADD COLUMN IF NOT EXISTS show_in_listings BOOLEAN NOT NULL DEFAULT TRUE;
      ALTER TABLE ad_settings ADD COLUMN IF NOT EXISTS listing_ad_interval INTEGER NOT NULL DEFAULT 5;
      ALTER TABLE ad_settings ADD COLUMN IF NOT EXISTS in_house_share_percent INTEGER NOT NULL DEFAULT 50;

      CREATE TABLE IF NOT EXISTS custom_banners (
          id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
          title TEXT NOT NULL,
          description TEXT NOT NULL,
          image_url TEXT,
          target_url TEXT NOT NULL,
          placement TEXT NOT NULL DEFAULT 'all',
          is_active BOOLEAN NOT NULL DEFAULT TRUE,
          weight_percent INTEGER NOT NULL DEFAULT 100,
          click_count INTEGER NOT NULL DEFAULT 0,
          impression_count INTEGER NOT NULL DEFAULT 0,
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
          updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );

      ALTER TABLE custom_banners ADD COLUMN IF NOT EXISTS weight_percent INTEGER NOT NULL DEFAULT 100;

      CREATE TABLE IF NOT EXISTS home_popup_settings (
          id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
          is_enabled BOOLEAN NOT NULL DEFAULT FALSE,
          title TEXT NOT NULL DEFAULT '',
          description TEXT NOT NULL DEFAULT '',
          image_url TEXT,
          action_text TEXT,
          action_url TEXT,
          display_frequency TEXT NOT NULL DEFAULT 'once_per_session',
          updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );

      CREATE TABLE IF NOT EXISTS social_contact_settings (
          id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
          is_enabled BOOLEAN NOT NULL DEFAULT FALSE,
          whatsapp_enabled BOOLEAN NOT NULL DEFAULT FALSE,
          whatsapp_value TEXT NOT NULL DEFAULT '',
          instagram_enabled BOOLEAN NOT NULL DEFAULT FALSE,
          instagram_url TEXT NOT NULL DEFAULT '',
          telegram_enabled BOOLEAN NOT NULL DEFAULT FALSE,
          telegram_url TEXT NOT NULL DEFAULT '',
          updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
    `);

    const adSettingsCheck = await client.query('SELECT id FROM ad_settings LIMIT 1');
    if (adSettingsCheck.rowCount === 0) {
      await client.query(`
        INSERT INTO ad_settings (
          ads_enabled, ad_provider, admob_app_id, admob_banner_id, admob_interstitial_id, admob_rewarded_id, show_on_home, show_on_results, show_on_catalog
        ) VALUES (
          true, 'admob', 'ca-app-pub-3059752953204133~8705835888', 'ca-app-pub-3059752953204133/2499520182', 'ca-app-pub-3940256099942544/1033173712', 'ca-app-pub-3940256099942544/5224354917', true, true, true
        )
      `);
      console.log('Bootstrapped initial AdMob advertisement settings.');
    } else {
      await client.query(`
        UPDATE ad_settings
        SET admob_app_id = 'ca-app-pub-3059752953204133~8705835888'
        WHERE admob_app_id = 'ca-app-pub-3940256099942544~3347511713';

        UPDATE ad_settings
        SET admob_banner_id = 'ca-app-pub-3059752953204133/2499520182'
        WHERE admob_banner_id = 'ca-app-pub-3940256099942544/6300978111';
      `);
    }
  } finally {
    client.release();
  }
}

export async function closeDb(): Promise<void> {
  if (pool) {
    await pool.end();
    pool = null;
    dbInstance = null;
  }
}
