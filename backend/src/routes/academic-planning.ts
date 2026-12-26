import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import type { AuthenticatedRequest } from '../plugins/clerk-auth.js';
import { prisma } from '../utils/prisma.js';
import { toJsonSchema } from '../utils/schema.js';

const profile = z.object({
  institution: z.string().trim().min(1).max(120).nullable(),
  program: z.string().trim().min(1).max(120).nullable(),
  semester: z.number().int().min(1).max(20).nullable(),
  attendanceTarget: z.number().int().min(1).max(100).nullable(),
});
const profileFields = { institution: true, program: true, semester: true, attendanceTarget: true } as const;
const timetable = z.object({
  subject: z.string().trim().min(1).max(80),
  location: z.string().trim().max(120),
  weekday: z.number().int().min(1).max(7),
  startMinute: z.number().int().min(0).max(1439),
  endMinute: z.number().int().min(1).max(1440),
});
const entryFields = { id: true, subject: true, location: true, weekday: true, startMinute: true, endMinute: true } as const;
const params = toJsonSchema(z.object({ id: z.string().min(1).max(64) }));
const unauthorized = { error: 'unauthorized', message: 'Sign in to open your academic workspace.' };
const notFound = { error: 'not_found', message: 'Class entry not found.' };

export function createAcademicPlanningRoutes(db = prisma) {
  return async function academicPlanningRoutes(app: FastifyInstance) {
    app.get('/api/profile/academic', async (request: AuthenticatedRequest, reply) => {
      if (!request.dbUser) return reply.code(401).send(unauthorized);
      return { profile: await db.profile.findUnique({ where: { userId: request.dbUser.id }, select: profileFields }) };
    });

    app.put('/api/profile/academic', { schema: { body: toJsonSchema(profile) } }, async (request: AuthenticatedRequest, reply) => {
      if (!request.dbUser) return reply.code(401).send(unauthorized);
      const { id: userId, name } = request.dbUser;
      const parsed = profile.safeParse(request.body);
      if (!parsed.success) return reply.code(400).send({ error: 'invalid_profile', message: 'Check the academic profile fields and try again.' });
      const data = parsed.data;
      return { profile: await db.profile.upsert({ where: { userId }, create: { userId, name, ...data }, update: data, select: profileFields }) };
    });

    app.get('/api/timetable', async (request: AuthenticatedRequest, reply) => {
      if (!request.dbUser) return reply.code(401).send(unauthorized);
      const entries = await db.timetableEntry.findMany({ where: { userId: request.dbUser.id }, orderBy: [{ weekday: 'asc' }, { startMinute: 'asc' }, { id: 'asc' }], select: entryFields, take: 250 });
      return { entries };
    });

    app.post('/api/timetable', { schema: { body: toJsonSchema(timetable) } }, async (request: AuthenticatedRequest, reply) => {
      if (!request.dbUser) return reply.code(401).send(unauthorized);
      const data = timetable.safeParse(request.body);
      if (!data.success || data.data.startMinute >= data.data.endMinute) return reply.code(400).send({ error: 'invalid_time', message: 'Use a subject and class times that end after they start.' });
      const userId = request.dbUser.id;
      // Serialize the per-account limit check with other creates for this student.
      const entry = await db.$transaction(async (tx) => {
        await tx.$queryRaw`SELECT id FROM users WHERE id = ${userId} FOR UPDATE`;
        if (await tx.timetableEntry.count({ where: { userId } }) >= 250) return null;
        return tx.timetableEntry.create({ data: { ...data.data, userId }, select: entryFields });
      });
      if (!entry) return reply.code(409).send({ error: 'timetable_limit', message: 'Remove a class before adding another.' });
      return reply.code(201).send(entry);
    });

    app.put('/api/timetable/:id', { schema: { params, body: toJsonSchema(timetable) } }, async (request: AuthenticatedRequest, reply) => {
      if (!request.dbUser) return reply.code(401).send(unauthorized);
      const data = timetable.safeParse(request.body);
      if (!data.success || data.data.startMinute >= data.data.endMinute) return reply.code(400).send({ error: 'invalid_time', message: 'Use a subject and class times that end after they start.' });
      const { id } = request.params as { id: string };
      const result = await db.timetableEntry.updateMany({ where: { id, userId: request.dbUser.id }, data: data.data });
      return result.count ? reply.code(204).send() : reply.code(404).send(notFound);
    });

    app.delete('/api/timetable/:id', { schema: { params } }, async (request: AuthenticatedRequest, reply) => {
      if (!request.dbUser) return reply.code(401).send(unauthorized);
      const { id } = request.params as { id: string };
      const result = await db.timetableEntry.deleteMany({ where: { id, userId: request.dbUser.id } });
      return result.count ? reply.code(204).send() : reply.code(404).send(notFound);
    });
  };
}

export const academicPlanningRoutes = createAcademicPlanningRoutes();
