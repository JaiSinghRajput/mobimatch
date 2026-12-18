import {
  pgTable,
  uuid,
  text,
  boolean,
  timestamp,
  uniqueIndex,
  index,
  integer,
} from 'drizzle-orm/pg-core';
import { relations } from 'drizzle-orm';

// 1. Users Table
export const users = pgTable(
  'users',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    googleSub: text('google_sub').unique().notNull(),
    email: text('email').notNull(),
    name: text('name').notNull(),
    phone: text('phone').notNull(),
    shopName: text('shop_name').notNull(),
    city: text('city').notNull(),
    status: text('status').notNull().default('active'), // 'active' | 'deactivated' | 'deleted'
    termsAcceptedAt: timestamp('terms_accepted_at', { withTimezone: true }).notNull(),
    privacyAcceptedAt: timestamp('privacy_accepted_at', { withTimezone: true }).notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
    deletedAt: timestamp('deleted_at', { withTimezone: true }),
  },
  (table) => ({
    emailIdx: index('users_email_idx').on(table.email),
    googleSubIdx: uniqueIndex('users_google_sub_idx').on(table.googleSub),
  })
);

// 2. Admin Allowlist Table
export const adminAllowlist = pgTable(
  'admin_allowlist',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    emailNormalized: text('email_normalized').unique().notNull(),
    addedByAdminId: uuid('added_by_admin_id').references(() => users.id),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => ({
    emailNormalizedIdx: uniqueIndex('admin_allowlist_email_normalized_idx').on(
      table.emailNormalized
    ),
  })
);

// 3. Sessions Table
export const sessions = pgTable(
  'sessions',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    refreshTokenHash: text('refresh_token_hash').unique().notNull(),
    deviceLabel: text('device_label'),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
    lastUsedAt: timestamp('last_used_at', { withTimezone: true }).defaultNow().notNull(),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
    revokedAt: timestamp('revoked_at', { withTimezone: true }),
  },
  (table) => ({
    userIdIdx: index('sessions_user_id_idx').on(table.userId),
    refreshTokenHashIdx: uniqueIndex('sessions_refresh_token_hash_idx').on(
      table.refreshTokenHash
    ),
  })
);

// 4. Categories Table (Category-Centric Core)
export const categories = pgTable(
  'categories',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    name: text('name').notNull(),
    normalizedName: text('normalized_name').unique().notNull(),
    description: text('description'),
    isActive: boolean('is_active').default(true).notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
    deactivatedAt: timestamp('deactivated_at', { withTimezone: true }),
  },
  (table) => ({
    categoryNormIdx: uniqueIndex('categories_normalized_name_idx').on(table.normalizedName),
    categoryActiveIdx: index('categories_is_active_idx').on(table.isActive),
  })
);

// 4B. Optional Subcategories Table (Composite unique key on categoryId + normalizedName)
export const subcategories = pgTable(
  'subcategories',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    categoryId: uuid('category_id')
      .notNull()
      .references(() => categories.id, { onDelete: 'cascade' }),
    name: text('name').notNull(),
    normalizedName: text('normalized_name').notNull(),
    description: text('description'),
    isActive: boolean('is_active').default(true).notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
    deactivatedAt: timestamp('deactivated_at', { withTimezone: true }),
  },
  (table) => ({
    subcatCatNormIdx: uniqueIndex('subcategories_cat_normalized_name_idx').on(
      table.categoryId,
      table.normalizedName
    ),
    subcatActiveIdx: index('subcategories_cat_active_idx').on(table.categoryId, table.isActive),
  })
);

// 5. Category Entries Table (Plain-Text Entries Owned by a Category, optionally inside a Subcategory)
export const categoryEntries = pgTable(
  'category_entries',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    categoryId: uuid('category_id')
      .notNull()
      .references(() => categories.id, { onDelete: 'cascade' }),
    subcategoryId: uuid('subcategory_id').references(() => subcategories.id, {
      onDelete: 'cascade',
    }),
    content: text('content').notNull(),
    isActive: boolean('is_active').default(true).notNull(),
    displayOrder: integer('display_order').default(0).notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => ({
    categoryOrderIdx: index('category_entries_cat_active_order_idx').on(
      table.categoryId,
      table.isActive,
      table.displayOrder
    ),
    subcategoryOrderIdx: index('category_entries_subcat_active_order_idx').on(
      table.subcategoryId,
      table.isActive,
      table.displayOrder
    ),
  })
);

// 6. Issue Reports Table
export const issueReports = pgTable(
  'issue_reports',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: uuid('user_id').references(() => users.id, { onDelete: 'set null' }),
    type: text('type').notNull(), // 'incorrect_information' | 'missing_entry' | 'wrong_category' | 'other'
    categoryId: uuid('category_id').references(() => categories.id, { onDelete: 'set null' }),
    entryId: uuid('entry_id').references(() => categoryEntries.id, { onDelete: 'set null' }),
    description: text('description'),
    status: text('status').default('open').notNull(), // 'open' | 'reviewing' | 'resolved' | 'rejected'
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => ({
    userIdIdx: index('issue_reports_user_id_idx').on(table.userId),
    statusIdx: index('issue_reports_status_idx').on(table.status),
  })
);

// 7. Ad Settings Table (Preserved)
export const adSettings = pgTable('ad_settings', {
  id: uuid('id').primaryKey().defaultRandom(),
  adsEnabled: boolean('ads_enabled').default(true).notNull(),
  adProvider: text('ad_provider').default('admob').notNull(),
  admobAppId: text('admob_app_id').default('ca-app-pub-3940256099942544~3347511713').notNull(),
  admobBannerId: text('admob_banner_id').default('ca-app-pub-3940256099942544/6300978111').notNull(),
  admobInterstitialId: text('admob_interstitial_id').default('ca-app-pub-3940256099942544/1033173712').notNull(),
  admobRewardedId: text('admob_rewarded_id').default('ca-app-pub-3940256099942544/5224354917').notNull(),
  showOnHome: boolean('show_on_home').default(true).notNull(),
  showOnResults: boolean('show_on_results').default(true).notNull(),
  showOnCatalog: boolean('show_on_catalog').default(true).notNull(),
  showInListings: boolean('show_in_listings').default(true).notNull(),
  listingAdInterval: integer('listing_ad_interval').default(5).notNull(),
  inHouseSharePercent: integer('in_house_share_percent').default(50).notNull(),
  bannerRefreshIntervalSec: integer('banner_refresh_interval_sec').default(30).notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
});

// 8. Custom Banners Table (Preserved)
export const customBanners = pgTable('custom_banners', {
  id: uuid('id').primaryKey().defaultRandom(),
  title: text('title').notNull(),
  description: text('description').notNull(),
  imageUrl: text('image_url'),
  targetUrl: text('target_url').notNull(),
  placement: text('placement').default('all').notNull(),
  isActive: boolean('is_active').default(true).notNull(),
  weightPercent: integer('weight_percent').default(100).notNull(),
  clickCount: integer('click_count').default(0).notNull(),
  impressionCount: integer('impression_count').default(0).notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
});

// 9. Home Screen Popup Configuration
export const homePopupSettings = pgTable('home_popup_settings', {
  id: uuid('id').primaryKey().defaultRandom(),
  isEnabled: boolean('is_enabled').default(false).notNull(),
  title: text('title').default('').notNull(),
  description: text('description').default('').notNull(),
  imageUrl: text('image_url'),
  actionText: text('action_text'),
  actionUrl: text('action_url'),
  displayFrequency: text('display_frequency').default('once_per_session').notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
});

// 10. Social Media Floating Contacts Configuration
export const socialContactSettings = pgTable('social_contact_settings', {
  id: uuid('id').primaryKey().defaultRandom(),
  isEnabled: boolean('is_enabled').default(false).notNull(),
  whatsappEnabled: boolean('whatsapp_enabled').default(false).notNull(),
  whatsappValue: text('whatsapp_value').default('').notNull(),
  instagramEnabled: boolean('instagram_enabled').default(false).notNull(),
  instagramUrl: text('instagram_url').default('').notNull(),
  telegramEnabled: boolean('telegram_enabled').default(false).notNull(),
  telegramUrl: text('telegram_url').default('').notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
});

// -------------------------------------------------------------
// Drizzle Relations Definitions
// -------------------------------------------------------------

export const usersRelations = relations(users, ({ many }) => ({
  sessions: many(sessions),
  issueReports: many(issueReports),
}));

export const categoriesRelations = relations(categories, ({ many }) => ({
  entries: many(categoryEntries),
  issueReports: many(issueReports),
}));

export const categoryEntriesRelations = relations(categoryEntries, ({ one, many }) => ({
  category: one(categories, {
    fields: [categoryEntries.categoryId],
    references: [categories.id],
  }),
  issueReports: many(issueReports),
}));
