import { FastifyPluginAsync } from 'fastify';
import { eq } from 'drizzle-orm';
import { getDb } from '../../db';
import { homePopupSettings, socialContactSettings, adminAllowlist } from '../../db/schema';
import { getCache, setCache, invalidateCacheKeys } from '../../cache';
import {
  UpdateHomePopupConfigRequestSchema,
  UpdateSocialContactConfigRequestSchema,
} from '@mobimatch/api-contracts';

const DEFAULT_POPUP_CONFIG = {
  isEnabled: false,
  title: '',
  description: '',
  imageUrl: null as string | null,
  actionText: null as string | null,
  actionUrl: null as string | null,
  displayFrequency: 'once_per_session' as const,
};

const DEFAULT_SOCIAL_CONFIG = {
  isEnabled: false,
  whatsappEnabled: false,
  whatsappValue: '',
  instagramEnabled: false,
  instagramUrl: '',
  telegramEnabled: false,
  telegramUrl: '',
};

export const remoteConfigRoutes: FastifyPluginAsync = async (server) => {
  // ==========================================
  // Public Endpoints (for User App)
  // ==========================================

  server.get('/v1/popup/config', async (_req, reply) => {
    const cacheKey = 'mobimatch:popup:config';
    const cached = await getCache<any>(cacheKey);
    if (cached) return reply.status(200).send(cached);

    const db = getDb();
    const rows = await db.select().from(homePopupSettings).limit(1);
    const payload = rows[0]
      ? {
          isEnabled: rows[0].isEnabled,
          title: rows[0].title,
          description: rows[0].description,
          imageUrl: rows[0].imageUrl,
          actionText: rows[0].actionText,
          actionUrl: rows[0].actionUrl,
          displayFrequency: rows[0].displayFrequency,
          updatedAt: rows[0].updatedAt,
        }
      : DEFAULT_POPUP_CONFIG;

    await setCache(cacheKey, payload, 60);
    return reply.status(200).send(payload);
  });

  server.get('/v1/social/config', async (_req, reply) => {
    const cacheKey = 'mobimatch:social:config';
    const cached = await getCache<any>(cacheKey);
    if (cached) return reply.status(200).send(cached);

    const db = getDb();
    const rows = await db.select().from(socialContactSettings).limit(1);
    const payload = rows[0]
      ? {
          isEnabled: rows[0].isEnabled,
          whatsappEnabled: rows[0].whatsappEnabled,
          whatsappValue: rows[0].whatsappValue,
          instagramEnabled: rows[0].instagramEnabled,
          instagramUrl: rows[0].instagramUrl,
          telegramEnabled: rows[0].telegramEnabled,
          telegramUrl: rows[0].telegramUrl,
          updatedAt: rows[0].updatedAt,
        }
      : DEFAULT_SOCIAL_CONFIG;

    await setCache(cacheKey, payload, 60);
    return reply.status(200).send(payload);
  });

  // ==========================================
  // Protected Admin Endpoints (Allowlist Enforced)
  // ==========================================

  server.register(async (adminScope) => {
    adminScope.addHook('preHandler', async (req, reply) => {
      try {
        await req.jwtVerify();
      } catch {
        return reply.status(401).send({
          error: {
            code: 'UNAUTHORIZED',
            message: 'Admin authentication required',
            requestId: req.id,
          },
        });
      }

      const db = getDb();
      const normalizedEmail = req.user.email.toLowerCase().trim();
      const allowlistEntry = await db
        .select({ id: adminAllowlist.id })
        .from(adminAllowlist)
        .where(eq(adminAllowlist.emailNormalized, normalizedEmail))
        .limit(1);

      if (allowlistEntry.length === 0) {
        return reply.status(403).send({
          error: {
            code: 'ADMIN_ACCESS_REVOKED',
            message: 'Administrator privileges have been revoked for this account',
            requestId: req.id,
          },
        });
      }
    });

    // Home Popup Settings
    adminScope.get('/v1/admin/popup/settings', async (_req, reply) => {
      const db = getDb();
      const rows = await db.select().from(homePopupSettings).limit(1);
      if (rows.length === 0) {
        const [created] = await db
          .insert(homePopupSettings)
          .values(DEFAULT_POPUP_CONFIG)
          .returning();
        return reply.status(200).send(created);
      }
      return reply.status(200).send(rows[0]);
    });

    adminScope.put('/v1/admin/popup/settings', async (req, reply) => {
      const parseResult = UpdateHomePopupConfigRequestSchema.safeParse(req.body);
      if (!parseResult.success) {
        return reply.status(400).send({
          error: {
            code: 'INVALID_POPUP_CONFIG',
            message: parseResult.error.errors.map((e) => e.message).join(', '),
            requestId: req.id,
          },
        });
      }

      const db = getDb();
      const existing = await db.select().from(homePopupSettings).limit(1);
      const data = parseResult.data;
      const updatePayload: Record<string, any> = {
        updatedAt: new Date(),
      };
      if (data.isEnabled !== undefined) updatePayload.isEnabled = data.isEnabled;
      if (data.title !== undefined) updatePayload.title = data.title.trim();
      if (data.description !== undefined) updatePayload.description = data.description.trim();
      if (data.imageUrl !== undefined) updatePayload.imageUrl = data.imageUrl ? data.imageUrl.trim() : null;
      if (data.actionText !== undefined) updatePayload.actionText = data.actionText ? data.actionText.trim() : null;
      if (data.actionUrl !== undefined) updatePayload.actionUrl = data.actionUrl ? data.actionUrl.trim() : null;
      if (data.displayFrequency !== undefined) updatePayload.displayFrequency = data.displayFrequency;

      let updated;
      if (existing.length === 0) {
        [updated] = await db
          .insert(homePopupSettings)
          .values({ ...DEFAULT_POPUP_CONFIG, ...updatePayload })
          .returning();
      } else {
        [updated] = await db
          .update(homePopupSettings)
          .set(updatePayload)
          .where(eq(homePopupSettings.id, existing[0].id))
          .returning();
      }

      await invalidateCacheKeys(['mobimatch:popup:config']);
      return reply.status(200).send(updated);
    });

    // Social Media Contact Settings
    adminScope.get('/v1/admin/social/settings', async (_req, reply) => {
      const db = getDb();
      const rows = await db.select().from(socialContactSettings).limit(1);
      if (rows.length === 0) {
        const [created] = await db
          .insert(socialContactSettings)
          .values(DEFAULT_SOCIAL_CONFIG)
          .returning();
        return reply.status(200).send(created);
      }
      return reply.status(200).send(rows[0]);
    });

    adminScope.put('/v1/admin/social/settings', async (req, reply) => {
      const parseResult = UpdateSocialContactConfigRequestSchema.safeParse(req.body);
      if (!parseResult.success) {
        return reply.status(400).send({
          error: {
            code: 'INVALID_SOCIAL_CONFIG',
            message: parseResult.error.errors.map((e) => e.message).join(', '),
            requestId: req.id,
          },
        });
      }

      const db = getDb();
      const existing = await db.select().from(socialContactSettings).limit(1);
      const data = parseResult.data;
      const updatePayload: Record<string, any> = {
        updatedAt: new Date(),
      };
      if (data.isEnabled !== undefined) updatePayload.isEnabled = data.isEnabled;
      if (data.whatsappEnabled !== undefined) updatePayload.whatsappEnabled = data.whatsappEnabled;
      if (data.whatsappValue !== undefined) updatePayload.whatsappValue = data.whatsappValue.trim();
      if (data.instagramEnabled !== undefined) updatePayload.instagramEnabled = data.instagramEnabled;
      if (data.instagramUrl !== undefined) updatePayload.instagramUrl = data.instagramUrl.trim();
      if (data.telegramEnabled !== undefined) updatePayload.telegramEnabled = data.telegramEnabled;
      if (data.telegramUrl !== undefined) updatePayload.telegramUrl = data.telegramUrl.trim();

      let updated;
      if (existing.length === 0) {
        [updated] = await db
          .insert(socialContactSettings)
          .values({ ...DEFAULT_SOCIAL_CONFIG, ...updatePayload })
          .returning();
      } else {
        [updated] = await db
          .update(socialContactSettings)
          .set(updatePayload)
          .where(eq(socialContactSettings.id, existing[0].id))
          .returning();
      }

      await invalidateCacheKeys(['mobimatch:social:config']);
      return reply.status(200).send(updated);
    });
  });
};
