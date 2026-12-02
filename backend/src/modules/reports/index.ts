import { FastifyInstance, FastifyPluginAsync } from 'fastify';
import { CreateIssueReportRequestSchema } from '@mobimatch/api-contracts';
import { getDb } from '../../db';
import { issueReports, users } from '../../db/schema';
import { eq } from 'drizzle-orm';

export const reportRoutes: FastifyPluginAsync = async (server: FastifyInstance) => {
  const authenticate = async (req: any, reply: any) => {
    try {
      await req.jwtVerify();
    } catch {
      return reply.status(401).send({
        error: {
          code: 'UNAUTHORIZED',
          message: 'Authentication required to submit reports',
          requestId: req.id,
        },
      });
    }

    const db = getDb();
    const userList = await db
      .select()
      .from(users)
      .where(eq(users.id, req.user.userId))
      .limit(1);

    if (userList.length === 0 || userList[0].status !== 'active') {
      return reply.status(403).send({
        error: {
          code: 'ACCOUNT_INACTIVE',
          message: 'User account is not active',
          requestId: req.id,
        },
      });
    }
  };

  // POST /v1/reports (Category / entry issue report)
  server.post(
    '/v1/reports',
    {
      preHandler: authenticate,
      config: {
        rateLimit: {
          max: 20,
          timeWindow: '1 minute',
        },
      },
    },
    async (req, reply) => {
      const parseResult = CreateIssueReportRequestSchema.safeParse(req.body);
      if (!parseResult.success) {
        return reply.status(400).send({
          error: {
            code: 'INVALID_REPORT_DATA',
            message: parseResult.error.errors.map((e) => e.message).join(', '),
            requestId: req.id,
          },
        });
      }

      const db = getDb();
      const [report] = await db
        .insert(issueReports)
        .values({
          userId: req.user.userId,
          type: parseResult.data.type,
          categoryId: parseResult.data.categoryId || null,
          entryId: parseResult.data.entryId || null,
          description: parseResult.data.description || null,
          status: 'open',
        })
        .returning();

      return reply.status(201).send({
        success: true,
        reportId: report.id,
        status: report.status,
      });
    }
  );
};
