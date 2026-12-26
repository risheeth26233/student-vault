import assert from 'node:assert/strict';
import test from 'node:test';
import Fastify from 'fastify';
import { PrismaClient } from '@prisma/client';
import { createAcademicPlanningRoutes } from './academic-planning.js';
import type { AuthenticatedRequest } from '../plugins/clerk-auth.js';

const testUrl = process.env.DATABASE_TEST_URL;
test('academic profiles and weekly classes persist and are isolated by account', { skip: !testUrl || process.env.RUN_DATABASE_INTEGRATION_TESTS !== '1' }, async () => {
  const url = new URL(testUrl!);
  assert.equal(url.hostname, '127.0.0.1');
  assert.equal(url.pathname, '/student_vault_test');
  const db = new PrismaClient({ datasourceUrl: testUrl });
  const app = Fastify();
  const suffix = crypto.randomUUID();
  const accounts = await Promise.all(['first', 'second'].map(name => db.user.create({
    data: { clerkId: `${name}-${suffix}`, email: `${name}-${suffix}@example.test`, name },
  })));
  try {
    app.addHook('preHandler', async (req: AuthenticatedRequest) => {
      const actor = accounts.find(account => account.id === req.headers['x-test-actor']);
      if (actor) req.dbUser = actor;
    });
    await app.register(createAcademicPlanningRoutes(db));
    const first = { 'x-test-actor': accounts[0].id };
    const second = { 'x-test-actor': accounts[1].id };
    const payload = { subject: 'Analysis', location: 'Library', weekday: 1, startMinute: 540, endMinute: 600 };

    assert.equal((await app.inject({ method: 'GET', url: '/api/timetable' })).statusCode, 401);
    const profile = { institution: 'Test College', program: 'Mathematics', semester: 2, attendanceTarget: 80 };
    assert.equal((await app.inject({ method: 'PUT', url: '/api/profile/academic', headers: first, payload: profile })).statusCode, 200);
    assert.deepEqual((await app.inject({ method: 'GET', url: '/api/profile/academic', headers: first })).json(), { profile });
    assert.deepEqual((await app.inject({ method: 'GET', url: '/api/profile/academic', headers: second })).json(), { profile: null });
    assert.equal((await app.inject({ method: 'POST', url: '/api/timetable', headers: first, payload: { ...payload, endMinute: 500 } })).statusCode, 400);
    const created = await app.inject({ method: 'POST', url: '/api/timetable', headers: first, payload });
    assert.equal(created.statusCode, 201, created.body);
    const entry = created.json();
    const entryUrl = `/api/timetable/${entry.id}`;
    assert.deepEqual((await app.inject({ method: 'GET', url: '/api/timetable', headers: first })).json(), { entries: [entry] });
    assert.deepEqual((await app.inject({ method: 'GET', url: '/api/timetable', headers: second })).json(), { entries: [] });
    assert.equal((await app.inject({ method: 'PUT', url: entryUrl, headers: second, payload })).statusCode, 404);
    assert.equal((await app.inject({ method: 'DELETE', url: entryUrl, headers: second })).statusCode, 404);
    assert.equal((await app.inject({ method: 'PUT', url: entryUrl, headers: first, payload: { ...payload, location: 'Room 2' } })).statusCode, 204);
    assert.equal((await db.timetableEntry.findUniqueOrThrow({ where: { id: entry.id } })).location, 'Room 2');
    assert.equal((await app.inject({ method: 'DELETE', url: entryUrl, headers: first })).statusCode, 204);
    assert.equal(await db.timetableEntry.count({ where: { userId: accounts[0].id } }), 0);
  } finally {
    await app.close();
    await db.user.deleteMany({ where: { id: { in: accounts.map(a => a.id) } } });
    await db.$disconnect();
  }
});
