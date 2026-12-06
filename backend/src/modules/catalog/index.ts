import { FastifyInstance, FastifyPluginAsync } from 'fastify';
import {
  getActiveCategories,
  getActiveCategoryById,
  getActiveSubcategoriesByCategory,
  getActiveEntriesByCategory,
} from './service';

export const catalogRoutes: FastifyPluginAsync = async (server: FastifyInstance) => {
  // GET /v1/categories?q=... (Active categories sorted alphabetically)
  server.get<{ Querystring: { q?: string } }>('/v1/categories', async (req, reply) => {
    const list = await getActiveCategories(req.query.q);
    return reply.status(200).send(list);
  });

  // GET /v1/categories/:id (Single active category details)
  server.get<{ Params: { id: string } }>('/v1/categories/:id', async (req, reply) => {
    const cat = await getActiveCategoryById(req.params.id);
    if (!cat) {
      return reply.status(404).send({
        error: {
          code: 'CATEGORY_NOT_FOUND',
          message: 'Category not found or inactive',
          requestId: req.id,
        },
      });
    }
    return reply.status(200).send(cat);
  });

  // GET /v1/categories/:id/subcategories?q=... (Optional subcategories for a category)
  server.get<{ Params: { id: string }; Querystring: { q?: string } }>(
    '/v1/categories/:id/subcategories',
    async (req, reply) => {
      const subs = await getActiveSubcategoriesByCategory(req.params.id, req.query.q);
      if (subs === null) {
        return reply.status(404).send({
          error: {
            code: 'CATEGORY_NOT_FOUND',
            message: 'Category not found or inactive',
            requestId: req.id,
          },
        });
      }
      return reply.status(200).send(subs);
    }
  );

  // GET /v1/categories/:id/entries?q=...&subcategoryId=... (Category/subcategory-scoped plain-text entry search)
  server.get<{ Params: { id: string }; Querystring: { q?: string; subcategoryId?: string } }>(
    '/v1/categories/:id/entries',
    async (req, reply) => {
      const entries = await getActiveEntriesByCategory(
        req.params.id,
        req.query.q,
        req.query.subcategoryId
      );
      if (entries === null) {
        return reply.status(404).send({
          error: {
            code: 'CATEGORY_NOT_FOUND',
            message: 'Category not found or inactive',
            requestId: req.id,
          },
        });
      }
      return reply.status(200).send(entries);
    }
  );
};
