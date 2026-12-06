import { FastifyInstance, FastifyPluginAsync } from 'fastify';
import { eq, desc, sql } from 'drizzle-orm';
import { z } from 'zod';
import { config } from '../../config';
import { getDb } from '../../db';
import { users, adminAllowlist, issueReports, categories, categoryEntries } from '../../db/schema';
import {
  getAllCategoriesAdmin,
  createCategory,
  updateCategory,
  setCategoryActiveStatus,
  getSubcategoriesByCategoryAdmin,
  createSubcategoryAdmin,
  updateSubcategoryAdmin,
  setSubcategoryActiveStatus,
  deleteSubcategoryAdmin,
  getEntriesByCategoryAdmin,
  createEntriesAdmin,
  updateEntryAdmin,
  setEntryActiveStatus,
  deleteEntryAdmin,
} from '../catalog/service';
import {
  AddAdminAllowlistRequestSchema,
  CreateCategoryRequestSchema,
  UpdateCategoryRequestSchema,
  CreateSubcategoryRequestSchema,
  UpdateSubcategoryRequestSchema,
  CreateCategoryEntriesRequestSchema,
  UpdateCategoryEntryRequestSchema,
  UpdateIssueReportStatusRequestSchema,
} from '@mobimatch/api-contracts';

export const adminRoutes: FastifyPluginAsync = async (server: FastifyInstance) => {
  // Enforce Admin Allowlist Verification on EVERY admin request
  server.addHook('preHandler', async (req, reply) => {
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

  // ==========================================
  // Category Management
  // ==========================================
  server.get('/v1/admin/categories', async (_req, reply) => {
    const list = await getAllCategoriesAdmin();
    return reply.status(200).send(list);
  });

  server.post('/v1/admin/categories', async (req, reply) => {
    const parseResult = CreateCategoryRequestSchema.safeParse(req.body);
    if (!parseResult.success) {
      return reply.status(400).send({
        error: {
          code: 'INVALID_CATEGORY',
          message: parseResult.error.errors.map((e) => e.message).join(', '),
          requestId: req.id,
        },
      });
    }

    try {
      const category = await createCategory(parseResult.data.name, parseResult.data.description);
      return reply.status(201).send(category);
    } catch (err: any) {
      if (err.statusCode === 409 || err.code === 'CATEGORY_ALREADY_EXISTS') {
        return reply.status(409).send({
          error: {
            code: 'CATEGORY_ALREADY_EXISTS',
            message: err.message,
            existingCategory: err.existingCategory,
            requestId: req.id,
          },
        });
      }
      throw err;
    }
  });

  server.patch<{ Params: { id: string } }>('/v1/admin/categories/:id', async (req, reply) => {
    const parseResult = UpdateCategoryRequestSchema.safeParse(req.body);
    if (!parseResult.success) {
      return reply.status(400).send({
        error: {
          code: 'INVALID_CATEGORY',
          message: parseResult.error.errors.map((e) => e.message).join(', '),
          requestId: req.id,
        },
      });
    }

    try {
      const updated = await updateCategory(req.params.id, parseResult.data);
      return reply.status(200).send(updated);
    } catch (err: any) {
      return reply.status(err.statusCode || 400).send({
        error: {
          code: err.code || 'CATEGORY_UPDATE_FAILED',
          message: err.message,
          requestId: req.id,
        },
      });
    }
  });

  server.post<{ Params: { id: string } }>(
    '/v1/admin/categories/:id/deactivate',
    async (req, reply) => {
      const updated = await setCategoryActiveStatus(req.params.id, false);
      return reply.status(200).send(updated);
    }
  );

  server.post<{ Params: { id: string } }>(
    '/v1/admin/categories/:id/activate',
    async (req, reply) => {
      const updated = await setCategoryActiveStatus(req.params.id, true);
      return reply.status(200).send(updated);
    }
  );

  server.post<{ Params: { id: string } }>(
    '/v1/admin/categories/:id/reactivate',
    async (req, reply) => {
      const updated = await setCategoryActiveStatus(req.params.id, true);
      return reply.status(200).send(updated);
    }
  );

  // ==========================================
  // Subcategory Management (Optional per Category)
  // ==========================================
  server.get<{ Params: { id: string } }>(
    '/v1/admin/categories/:id/subcategories',
    async (req, reply) => {
      const subs = await getSubcategoriesByCategoryAdmin(req.params.id);
      return reply.status(200).send(subs);
    }
  );

  server.post<{ Params: { id: string } }>(
    '/v1/admin/categories/:id/subcategories',
    async (req, reply) => {
      const parseResult = CreateSubcategoryRequestSchema.safeParse(req.body);
      if (!parseResult.success) {
        return reply.status(400).send({
          error: {
            code: 'INVALID_SUBCATEGORY',
            message: parseResult.error.errors.map((e) => e.message).join(', '),
            requestId: req.id,
          },
        });
      }

      try {
        const sub = await createSubcategoryAdmin(
          req.params.id,
          parseResult.data.name,
          parseResult.data.description
        );
        return reply.status(201).send(sub);
      } catch (err: any) {
        return reply.status(err.statusCode || 400).send({
          error: {
            code: err.code || 'CREATE_SUBCATEGORY_FAILED',
            message: err.message,
            existingSubcategory: err.existingSubcategory,
            requestId: req.id,
          },
        });
      }
    }
  );

  server.patch<{ Params: { id: string } }>('/v1/admin/subcategories/:id', async (req, reply) => {
    const parseResult = UpdateSubcategoryRequestSchema.safeParse(req.body);
    if (!parseResult.success) {
      return reply.status(400).send({
        error: {
          code: 'INVALID_SUBCATEGORY',
          message: parseResult.error.errors.map((e) => e.message).join(', '),
          requestId: req.id,
        },
      });
    }

    try {
      const updated = await updateSubcategoryAdmin(req.params.id, parseResult.data);
      return reply.status(200).send(updated);
    } catch (err: any) {
      return reply.status(err.statusCode || 400).send({
        error: {
          code: err.code || 'SUBCATEGORY_UPDATE_FAILED',
          message: err.message,
          requestId: req.id,
        },
      });
    }
  });

  server.post<{ Params: { id: string } }>(
    '/v1/admin/subcategories/:id/deactivate',
    async (req, reply) => {
      const updated = await setSubcategoryActiveStatus(req.params.id, false);
      return reply.status(200).send(updated);
    }
  );

  server.post<{ Params: { id: string } }>(
    '/v1/admin/subcategories/:id/activate',
    async (req, reply) => {
      const updated = await setSubcategoryActiveStatus(req.params.id, true);
      return reply.status(200).send(updated);
    }
  );

  server.delete<{ Params: { id: string } }>('/v1/admin/subcategories/:id', async (req, reply) => {
    await deleteSubcategoryAdmin(req.params.id);
    return reply.status(200).send({ success: true });
  });

  // ==========================================
  // Category & Subcategory Entry Management (Plain-Text)
  // ==========================================
  server.get<{ Params: { id: string }; Querystring: { subcategoryId?: string } }>(
    '/v1/admin/categories/:id/entries',
    async (req, reply) => {
      const entries = await getEntriesByCategoryAdmin(req.params.id, req.query.subcategoryId);
      return reply.status(200).send(entries);
    }
  );

  server.post<{ Params: { id: string } }>(
    '/v1/admin/categories/:id/entries',
    async (req, reply) => {
      const parseResult = CreateCategoryEntriesRequestSchema.safeParse(req.body);
      if (!parseResult.success) {
        return reply.status(400).send({
          error: {
            code: 'INVALID_ENTRY_DATA',
            message: parseResult.error.errors.map((e) => e.message).join(', '),
            requestId: req.id,
          },
        });
      }

      try {
        const result = await createEntriesAdmin(
          req.params.id,
          parseResult.data.text,
          parseResult.data.subcategoryId
        );
        return reply.status(201).send(result);
      } catch (err: any) {
        return reply.status(err.statusCode || 400).send({
          error: {
            code: err.code || 'CREATE_ENTRIES_FAILED',
            message: err.message,
            requestId: req.id,
          },
        });
      }
    }
  );

  server.patch<{ Params: { id: string } }>('/v1/admin/entries/:id', async (req, reply) => {
    const parseResult = UpdateCategoryEntryRequestSchema.safeParse(req.body);
    if (!parseResult.success) {
      return reply.status(400).send({
        error: {
          code: 'INVALID_ENTRY_DATA',
          message: parseResult.error.errors.map((e) => e.message).join(', '),
          requestId: req.id,
        },
      });
    }

    try {
      const updated = await updateEntryAdmin(req.params.id, parseResult.data);
      return reply.status(200).send(updated);
    } catch (err: any) {
      return reply.status(err.statusCode || 400).send({
        error: {
          code: err.code || 'UPDATE_ENTRY_FAILED',
          message: err.message,
          requestId: req.id,
        },
      });
    }
  });

  server.post<{ Params: { id: string } }>(
    '/v1/admin/entries/:id/deactivate',
    async (req, reply) => {
      const updated = await setEntryActiveStatus(req.params.id, false);
      return reply.status(200).send(updated);
    }
  );

  server.post<{ Params: { id: string } }>(
    '/v1/admin/entries/:id/activate',
    async (req, reply) => {
      const updated = await setEntryActiveStatus(req.params.id, true);
      return reply.status(200).send(updated);
    }
  );

  server.delete<{ Params: { id: string } }>('/v1/admin/entries/:id', async (req, reply) => {
    const result = await deleteEntryAdmin(req.params.id);
    return reply.status(200).send(result);
  });

  // ==========================================
  // User Management
  // ==========================================
  server.get('/v1/admin/users', async (_req, reply) => {
    const db = getDb();
    const userList = await db
      .select({
        id: users.id,
        email: users.email,
        name: users.name,
        phone: users.phone,
        shopName: users.shopName,
        city: users.city,
        status: users.status,
        createdAt: users.createdAt,
      })
      .from(users)
      .orderBy(desc(users.createdAt))
      .limit(100);

    return reply.status(200).send(userList);
  });

  server.get<{ Params: { id: string } }>('/v1/admin/users/:id', async (req, reply) => {
    const db = getDb();
    const userList = await db
      .select()
      .from(users)
      .where(eq(users.id, req.params.id))
      .limit(1);

    if (userList.length === 0) {
      return reply.status(404).send({
        error: { code: 'USER_NOT_FOUND', message: 'User not found', requestId: req.id },
      });
    }

    return reply.status(200).send(userList[0]);
  });

  server.post<{ Params: { id: string } }>(
    '/v1/admin/users/:id/deactivate',
    async (req, reply) => {
      const db = getDb();
      const [updated] = await db
        .update(users)
        .set({ status: 'deactivated', updatedAt: new Date() })
        .where(eq(users.id, req.params.id))
        .returning();

      return reply.status(200).send(updated);
    }
  );

  server.post<{ Params: { id: string } }>(
    '/v1/admin/users/:id/reactivate',
    async (req, reply) => {
      const db = getDb();
      const [updated] = await db
        .update(users)
        .set({ status: 'active', updatedAt: new Date() })
        .where(eq(users.id, req.params.id))
        .returning();

      return reply.status(200).send(updated);
    }
  );

  // ==========================================
  // Issue Reports Management
  // ==========================================
  server.get('/v1/admin/reports', async (_req, reply) => {
    const db = getDb();
    const reports = await db
      .select({
        id: issueReports.id,
        userId: issueReports.userId,
        type: issueReports.type,
        categoryId: issueReports.categoryId,
        categoryName: categories.name,
        entryId: issueReports.entryId,
        entryContent: categoryEntries.content,
        description: issueReports.description,
        status: issueReports.status,
        createdAt: issueReports.createdAt,
        updatedAt: issueReports.updatedAt,
      })
      .from(issueReports)
      .leftJoin(categories, eq(issueReports.categoryId, categories.id))
      .leftJoin(categoryEntries, eq(issueReports.entryId, categoryEntries.id))
      .orderBy(desc(issueReports.createdAt))
      .limit(100);

    return reply.status(200).send(reports);
  });

  server.patch<{ Params: { id: string } }>(
    '/v1/admin/reports/:id/status',
    async (req, reply) => {
      const parseResult = UpdateIssueReportStatusRequestSchema.safeParse(req.body);
      if (!parseResult.success) {
        return reply.status(400).send({
          error: {
            code: 'INVALID_STATUS',
            message: parseResult.error.errors.map((e) => e.message).join(', '),
            requestId: req.id,
          },
        });
      }

      const db = getDb();
      const [updated] = await db
        .update(issueReports)
        .set({ status: parseResult.data.status, updatedAt: new Date() })
        .where(eq(issueReports.id, req.params.id))
        .returning();

      return reply.status(200).send(updated);
    }
  );

  // ==========================================
  // Admin Allowlist Management
  // ==========================================
  server.get('/v1/admin/admins', async (_req, reply) => {
    const db = getDb();
    const list = await db
      .select({
        id: adminAllowlist.id,
        emailNormalized: adminAllowlist.emailNormalized,
        addedByAdminId: adminAllowlist.addedByAdminId,
        createdAt: adminAllowlist.createdAt,
      })
      .from(adminAllowlist)
      .orderBy(desc(adminAllowlist.createdAt));

    return reply.status(200).send(list);
  });

  server.post('/v1/admin/admins', async (req, reply) => {
    const parseResult = AddAdminAllowlistRequestSchema.safeParse(req.body);
    if (!parseResult.success) {
      return reply.status(400).send({
        error: {
          code: 'INVALID_EMAIL',
          message: parseResult.error.errors.map((e) => e.message).join(', '),
          requestId: req.id,
        },
      });
    }

    const emailNormalized = parseResult.data.email.trim().toLowerCase();
    const db = getDb();

    const existing = await db
      .select()
      .from(adminAllowlist)
      .where(eq(adminAllowlist.emailNormalized, emailNormalized))
      .limit(1);

    if (existing.length > 0) {
      return reply.status(409).send({
        error: {
          code: 'ADMIN_ALREADY_EXISTS',
          message: 'Email is already in the administrator allowlist',
          requestId: req.id,
        },
      });
    }

    const [created] = await db
      .insert(adminAllowlist)
      .values({
        emailNormalized,
        addedByAdminId: req.user.userId,
      })
      .returning();

    return reply.status(201).send(created);
  });

  server.delete<{ Params: { id: string } }>('/v1/admin/admins/:id', async (req, reply) => {
    const db = getDb();

    const targetList = await db
      .select()
      .from(adminAllowlist)
      .where(eq(adminAllowlist.id, req.params.id))
      .limit(1);

    if (targetList.length === 0) {
      return reply.status(404).send({
        error: { code: 'ADMIN_NOT_FOUND', message: 'Allowlist entry not found', requestId: req.id },
      });
    }

    const targetEntry = targetList[0];

    if (targetEntry.emailNormalized === req.user.email.toLowerCase().trim()) {
      return reply.status(400).send({
        error: {
          code: 'CANNOT_REMOVE_SELF',
          message: 'You cannot remove your own administrator account.',
          requestId: req.id,
        },
      });
    }

    if (
      config.initialAdminEmail &&
      targetEntry.emailNormalized === config.initialAdminEmail.toLowerCase().trim()
    ) {
      return reply.status(400).send({
        error: {
          code: 'CANNOT_REMOVE_ENV_ADMIN',
          message: 'Cannot remove the primary system administrator configured in environment.',
          requestId: req.id,
        },
      });
    }

    const countRes = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(adminAllowlist);

    if (countRes[0].count <= 1) {
      return reply.status(400).send({
        error: {
          code: 'CANNOT_REMOVE_LAST_ADMIN',
          message: 'Cannot remove the final remaining administrator from the allowlist.',
          requestId: req.id,
        },
      });
    }

    await db.delete(adminAllowlist).where(eq(adminAllowlist.id, req.params.id));

    return reply.status(200).send({ success: true });
  });
};
