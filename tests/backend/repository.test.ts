import { test, expect, beforeAll, afterAll } from 'bun:test';
import {
  initializeTestEnvironment,
  assertFails,
  type RulesTestEnvironment,
} from '@firebase/rules-unit-testing';
import { readFileSync } from 'node:fs';
import {
  doc,
  getDoc,
  getDocs,
  collection,
  setDoc,
  updateDoc,
  deleteDoc,
  serverTimestamp,
  writeBatch,
} from 'firebase/firestore';
import { createGame, joinGame, loadGame, append } from '../../src/lib/backend/repository';
let env: RulesTestEnvironment;
beforeAll(async () => {
  if (process.env.FIRESTORE_EMULATOR_HOST !== '127.0.0.1:18299')
    throw Error('Run only through the demo emulator runner.');
  env = await initializeTestEnvironment({
    projectId: 'demo-celestialguardians',
    firestore: { host: '127.0.0.1', port: 18299, rules: readFileSync('firestore.rules', 'utf8') },
  });
  await env.clearFirestore();
});
afterAll(async () => {
  await env?.cleanup();
});
const db = (uid: string) =>
  env.authenticatedContext(uid).firestore() as unknown as Parameters<typeof createGame>[0];
test('create, concurrent joins, append and immutable member-only transcript', async () => {
  const code = 'BACC0001',
    a = db('a'),
    b = db('b'),
    c = db('c'),
    d = db('d'),
    out = db('out');
  await createGame(a, 'a', 'A', code);
  await expect(createGame(out, 'out', 'Out', code)).rejects.toThrow('another');
  await assertFails(getDocs(collection(out, `games/${code}/events`)));
  await Promise.all([
    joinGame(b, 'b', code, 'Same'),
    joinGame(c, 'c', code, 'Same'),
    joinGame(d, 'd', code, 'D'),
  ]);
  let s = await loadGame(a, code);
  expect(s.players).toHaveLength(4);
  expect(s.players.filter((p) => p.name === 'Same')).toHaveLength(2);
  await joinGame(b, 'b', code, 'Same');
  expect((await loadGame(a, code)).revision).toBe(s.revision);
  await expect(joinGame(out, 'out', code, 'Out')).rejects.toThrow();
  const command = { type: 'start', seed: 'backend', rules: [3, 3, 3, 3] } as const;
  const seq = await append(
    a,
    'a',
    code,
    s,
    'a',
    { ...command, rules: [...command.rules] },
    'stable-command',
  );
  expect(
    await append(a, 'a', code, s, 'a', { ...command, rules: [...command.rules] }, 'stable-command'),
  ).toBe(seq);
  await assertFails(updateDoc(doc(a, `games/${code}/events/1`), { actor: 'out' }));
  await assertFails(deleteDoc(doc(a, `games/${code}/events/1`)));
  await assertFails(updateDoc(doc(a, `games/${code}`), { revision: 999 }));
  await assertFails(
    setDoc(doc(out, `games/${code}/events/99`), {
      version: 1,
      sequence: 99,
      id: 'fake',
      actor: 'a',
      command: { type: 'draw' },
      createdAt: serverTimestamp(),
    }),
  );
  s = await loadGame(b, code);
  expect(s.phase).toBe('selection');
  await Promise.all(
    s.players.map((p) =>
      append(db(p.id), p.id, code, s, p.id, { type: 'choose', mystic: p.offers[0] }),
    ),
  );
  s = await loadGame(a, code);
  expect(s.phase).toBe('discard');
  expect(s.players.every((p) => p.mystic !== null)).toBe(true);
}, 20000);
test('no anonymous outsider, malformed membership, missing pairs or unauthorized bot control', async () => {
  const code = 'BACC0002',
    a = db('host'),
    out = db('out2');
  await createGame(a, 'host', 'Host', code);
  let s = await loadGame(a, code);
  await assertFails(getDoc(doc(env.unauthenticatedContext().firestore(), `games/${code}`)));
  await assertFails(getDocs(collection(a, 'games')));
  await assertFails(
    updateDoc(doc(a, `games/${code}`), { members: ['host', 'forged'], revision: 2 }),
  );
  await append(a, 'host', code, s, 'host', { type: 'bot', name: 'Bot' });
  s = await loadGame(a, code);
  await expect(append(out, 'out2', code, s, 'bot-1', { type: 'draw' })).rejects.toThrow('another');
  await assertFails(deleteDoc(doc(a, `games/${code}/commandReceipts/nope`)));
}, 10000);
test('claim closure is server-timed, late responses are denied, and one close receipt wins', async () => {
  const code = 'BACC0003',
    ids = ['clock-a', 'clock-b', 'clock-c', 'clock-d'],
    clients = ids.map(db);
  await createGame(clients[0], ids[0], 'Clock', code, 700);
  for (let i = 1; i < 4; i++) await joinGame(clients[i], ids[i], code, ids[i]);
  let s = await loadGame(clients[0], code);
  await append(clients[0], ids[0], code, s, ids[0], {
    type: 'start',
    seed: 'clock',
    rules: [3, 3, 3, 3],
  });
  s = await loadGame(clients[0], code);
  for (let i = 0; i < 4; i++) {
    await append(clients[i], ids[i], code, s, ids[i], {
      type: 'choose',
      mystic: s.players[i].offers[0],
    });
    s = await loadGame(clients[0], code);
  }
  await append(clients[0], ids[0], code, s, ids[0], {
    type: 'discard',
    tile: s.players[0].hand[0],
  });
  s = await loadGame(clients[0], code);
  const window = s.claim!.id;
  await expect(
    append(clients[0], ids[0], code, s, ids[0], { type: 'close', window }, `early-${window}`),
  ).rejects.toBeDefined();
  const room = await getDoc(doc(clients[0], `games/${code}`)),
    deadline = room.data()!.claimOpenedAt.toMillis() + 700;
  // Backend test intentionally crosses real emulator request.time, not a browser fake clock.
  while (Date.now() <= deadline)
    await new Promise((resolve) => setTimeout(resolve, Math.min(20, deadline - Date.now() + 1)));
  await expect(
    append(clients[1], ids[1], code, s, ids[1], {
      type: 'claim',
      window,
      response: { kind: 'pass', tiles: [] },
    }),
  ).rejects.toBeDefined();
  const sequence = await append(
    clients[1],
    ids[1],
    code,
    s,
    ids[1],
    { type: 'close', window },
    `close-${window}`,
  );
  expect(
    await append(clients[2], ids[2], code, s, ids[2], { type: 'close', window }, `close-${window}`),
  ).toBe(sequence);
  expect((await loadGame(clients[0], code)).phase).toBe('pre-draw');
}, 15000);
