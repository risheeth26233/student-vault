import assert from 'node:assert/strict';
import test from 'node:test';
import { classesForToday, parseClock } from './academic.ts';
import { createApi } from './api.ts';

test('uses local weekdays and excludes finished classes when finding the next class', () => {
  const base = { subject: 'Algebra', location: '', weekday: 7 };
  const { classes, next } = classesForToday([
    { ...base, id: 'later', startMinute: 720, endMinute: 780 },
    { ...base, id: 'finished', startMinute: 480, endMinute: 540 },
    { ...base, id: 'monday', weekday: 1, startMinute: 540, endMinute: 580 },
  ], new Date(2026, 10, 22, 9));
  assert.deepEqual(classes.map(entry => entry.id), ['finished', 'later']);
  assert.equal(next?.id, 'later');
  assert.equal(parseClock('24:00'), null);
  assert.equal(parseClock('24:00', true), 1440);
  assert.equal(parseClock('09:60'), null);
});

test('scopes the session token to the configured HTTPS API and handles no-content writes', async () => {
  let calls = 0;
  const send: typeof fetch = async (url, init) => {
    calls++;
    assert.equal(url, 'https://example.test/api/timetable/class-1');
    assert.equal(new Headers(init?.headers).get('Authorization'), 'Bearer synthetic');
    assert.equal(init?.redirect, 'error');
    return new Response(null, { status: 204 });
  };
  const api = createApi('https://example.test', async () => 'synthetic', send);
  await assert.rejects(api('/api/../public'), /Invalid API/);
  assert.equal(await api('/api/timetable/class-1', 'DELETE'), undefined);
  const signedOut = createApi('https://example.test', async () => null, send);
  await assert.rejects(signedOut('/api/timetable'), /session is unavailable/);
  assert.equal(calls, 1);
  assert.throws(() => createApi('http://example.test', async () => 'synthetic'), /HTTPS/);
});
