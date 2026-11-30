import {
  doc,
  getDoc,
  getDocFromServer,
  getDocs,
  collection,
  query,
  orderBy,
  where,
  onSnapshot,
  runTransaction,
  serverTimestamp,
  type Firestore,
  type Timestamp,
} from 'firebase/firestore';
import { applyEvent, eventFor, replay } from '../engine/engine';
import type { State, Command, Event } from '../engine/types';
export interface Room {
  owner: string;
  members: string[];
  bots: string[];
  revision: number;
  phase: string;
  version: 1;
  profile: 'prototype-v1';
  claimId: number | null;
  claimOpenedAt: Timestamp | null;
  claimDurationMs: number;
}
export const path = (id: string) => {
  if (!/^[A-F0-9]{8}$/.test(id)) throw Error('Invalid table code.');
  return `games/${id}`;
};
function metadata(s: State, previous?: Room, duration = 15000) {
  return {
    owner: s.owner,
    members: s.players.map((p) => p.id),
    bots: s.players.filter((p) => p.bot).map((p) => p.id),
    revision: s.revision,
    phase: s.phase,
    version: 1,
    profile: s.profile,
    claimId: s.claim?.id ?? null,
    claimOpenedAt: s.claim
      ? previous?.claimId === s.claim.id
        ? previous.claimOpenedAt
        : serverTimestamp()
      : null,
    claimDurationMs: previous?.claimDurationMs ?? duration,
  };
}
const clean = <T>(value: T): T => JSON.parse(JSON.stringify(value));
export async function createGame(
  db: Firestore,
  uid: string,
  name: string,
  id = crypto.randomUUID().slice(0, 8).toUpperCase(),
  duration = 15000,
) {
  const ref = doc(db, path(id)),
    event = eventFor(undefined, uid, { type: 'create', name }, crypto.randomUUID()),
    state = applyEvent(undefined, event);
  await runTransaction(db, async (tx) => {
    const old = await tx.get(ref);
    if (old.exists()) {
      if (old.data().owner === uid) return;
      throw Error('That code belongs to another table.');
    }
    tx.set(ref, metadata(state, undefined, duration));
    tx.set(doc(ref, 'events', '1'), { ...event, createdAt: serverTimestamp() });
    tx.set(doc(ref, 'commandReceipts', event.id), { sequence: 1, actor: uid });
  });
  return id;
}
export async function joinGame(db: Firestore, uid: string, id: string, name: string) {
  const ref = doc(db, path(id));
  for (let attempt = 0; attempt < 8; attempt++) {
    let revision = 0;
    try {
      await runTransaction(
        db,
        async (tx) => {
          const old = await tx.get(ref);
          if (!old.exists()) throw Error('Wait for the host to create this table.');
          const room = old.data() as Room;
          revision = room.revision;
          if (room.members.includes(uid)) return;
          if (room.phase !== 'lobby' || room.members.length >= 4)
            throw Error('That table has filled or started.');
          if (!name.trim() || name.trim().length > 24)
            throw Error('Use a name of 1–24 characters.');
          const event: Event = {
            version: 1,
            sequence: room.revision + 1,
            id: crypto.randomUUID(),
            actor: uid,
            command: { type: 'join', name: name.trim() },
          };
          tx.update(ref, { members: [...room.members, uid], revision: event.sequence });
          tx.set(doc(ref, 'events', String(event.sequence)), {
            ...event,
            createdAt: serverTimestamp(),
          });
          tx.set(doc(ref, 'commandReceipts', event.id), { sequence: event.sequence, actor: uid });
        },
        { maxAttempts: 1 },
      );
      return;
    } catch (e) {
      if (attempt === 7 || !['aborted', 'permission-denied'].includes((e as { code: string }).code))
        throw e;
      const latest = await getDocFromServer(ref);
      if (
        !latest.exists() ||
        latest.data().phase !== 'lobby' ||
        (latest.data().members.length >= 4 && !latest.data().members.includes(uid))
      )
        throw e;
    }
  }
}
export async function loadGame(db: Firestore, id: string) {
  const snapshot = await getDocs(query(collection(db, path(id), 'events'), orderBy('sequence')));
  return replay(snapshot.docs.map((d) => d.data() as Event));
}
/** Catch up a verified prefix without repeatedly downloading/replaying the entire match. */
export async function refreshTail(db: Firestore, id: string, current: State) {
  const tail = await getDocs(
    query(
      collection(db, path(id), 'events'),
      where('sequence', '>', current.revision),
      orderBy('sequence'),
    ),
  );
  let next = current;
  for (const document of tail.docs) next = applyEvent(next, document.data() as Event);
  return next;
}
export function watchGame(
  db: Firestore,
  id: string,
  receive: (state: State, synced: boolean) => void,
  error: (e: Error) => void,
) {
  let state: State | undefined;
  const ids = new Set<string>();
  let failed = false;
  return onSnapshot(
    query(collection(db, path(id), 'events'), orderBy('sequence')),
    { includeMetadataChanges: true },
    (snap) => {
      if (failed || snap.metadata.hasPendingWrites) return;
      try {
        if (state && snap.size < state.revision) throw Error('Committed history was removed.');
        for (const document of snap.docs) {
          const sequence = document.get('sequence') as number;
          if (sequence <= (state?.revision ?? 0)) continue;
          const event = document.data() as Event;
          if (ids.has(event.id)) throw Error('Duplicate command ID in transcript.');
          state = applyEvent(state, event);
          ids.add(event.id);
        }
        if (state) receive(state, !snap.metadata.fromCache);
      } catch (e) {
        failed = true;
        error(e as Error);
      }
    },
    error,
  );
}
export function watchRoom(
  db: Firestore,
  id: string,
  receive: (room: Room | null) => void,
  error: (e: Error) => void,
) {
  return onSnapshot(
    doc(db, path(id)),
    (snap) => receive(snap.exists() ? (snap.data() as Room) : null),
    error,
  );
}
export async function append(
  db: Firestore,
  uid: string,
  id: string,
  original: State,
  actor: string,
  command: Command,
  commandId: string = crypto.randomUUID(),
) {
  if (
    actor !== uid &&
    !(original.owner === uid && original.players.some((p) => p.id === actor && p.bot))
  )
    throw Error('You cannot act for another seat.');
  const ref = doc(db, path(id));
  let current = original;
  const independent = ['choose', 'opening', 'claim', 'ready'].includes(command.type);
  for (let attempt = 0; attempt < 8; attempt++) {
    try {
      return await runTransaction(
        db,
        async (tx) => {
          const receipt = await tx.get(doc(ref, 'commandReceipts', commandId));
          if (receipt.exists()) return receipt.data().sequence as number;
          const snapshot = await tx.get(ref);
          if (!snapshot.exists()) throw Error('Table not found.');
          const room = snapshot.data() as Room;
          if (room.revision !== current.revision)
            throw Object.assign(Error('The table changed. Review the current choices.'), {
              code: 'stale-revision',
            });
          const e = eventFor(current, actor, clean(command), commandId),
            next = applyEvent(current, e);
          tx.set(doc(ref, 'events', String(e.sequence)), { ...e, createdAt: serverTimestamp() });
          tx.set(doc(ref, 'commandReceipts', commandId), { sequence: e.sequence, actor });
          tx.set(ref, metadata(next, room));
          return e.sequence;
        },
        { maxAttempts: 1 },
      );
    } catch (e) {
      const code = (e as { code?: string }).code;
      if (attempt === 7 || !['stale-revision', 'aborted', 'permission-denied'].includes(code ?? ''))
        throw e;
      const receipt = await getDoc(doc(ref, 'commandReceipts', commandId));
      if (receipt.exists()) return receipt.data().sequence as number;
      if (!independent) throw e;
      const next = await refreshTail(db, id, current);
      if (
        next.phase !== original.phase ||
        next.handNumber !== original.handNumber ||
        (command.type === 'claim' && next.claim?.id !== command.window)
      )
        throw e;
      current = next;
    }
  }
  throw Error('Too many simultaneous changes. Try again.');
}
