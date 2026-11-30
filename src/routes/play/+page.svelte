<script lang="ts">
  import { onMount } from 'svelte';
  import { base } from '$app/paths';
  import { firebase } from '$lib/backend/firebase';
  import { readLaunch, normalizeCode } from '$lib/backend/launch';
  import {
    createGame,
    joinGame,
    append,
    watchGame,
    watchRoom,
    type Room,
  } from '$lib/backend/repository';
  import {
    initialState,
    applyCommand,
    applyEvent,
    eventFor,
    legalActions,
    replay,
  } from '$lib/engine/engine';
  import { botCommand } from '$lib/engine/bot';
  import { projectForPlayer } from '$lib/observations';
  import GameTable from '$lib/components/GameTable.svelte';
  import type { State, Command, Event } from '$lib/engine/types';
  let gameState = $state<State | null>(null),
    uid = $state(''),
    code = $state(''),
    name = $state(''),
    joinCode = $state(''),
    busy = $state(false),
    error = $state(''),
    synced = $state(false),
    practice = $state(false),
    waiting = $state(false),
    room = $state<Room | null>(null),
    remaining = $state(0),
    copied = $state(false);
  let connection: Awaited<ReturnType<typeof firebase>> | null = null,
    stop = () => {},
    stopRoom = () => {},
    events: Event[] = [],
    alive = true,
    controllerBusy = false,
    closeBusy = false;
  const waiters: { sequence: number; resolve: () => void; reject: (e: Error) => void }[] = [];
  let view = $derived(gameState && uid ? projectForPlayer(gameState, uid) : null);
  let index = $derived(gameState?.players.findIndex((p) => p.id === uid) ?? -1);
  let actions = $derived(gameState && index >= 0 ? legalActions(gameState, index) : []);
  function fail(e: unknown) {
    error = e instanceof Error ? e.message : String(e);
  }
  function watch(id: string) {
    stop();
    stop = watchGame(
      connection!.db,
      id,
      (s, ready) => {
        gameState = s;
        synced = ready;
        for (let i = waiters.length - 1; i >= 0; i--)
          if (s.revision >= waiters[i].sequence) {
            waiters[i].resolve();
            waiters.splice(i, 1);
          }
      },
      (e) => {
        synced = false;
        while (waiters.length) waiters.pop()!.reject(e);
        fail(e);
      },
    );
    stopRoom();
    stopRoom = watchRoom(connection!.db, id, (r) => (room = r), fail);
    code = id;
    history.replaceState(null, '', `${base}/play/?table=${id}`);
  }
  async function connect() {
    if (!connection) {
      connection = await firebase();
      uid = connection.uid;
    }
    return connection;
  }
  async function create() {
    busy = true;
    error = '';
    try {
      const c = await connect();
      code = await createGame(
        c.db,
        c.uid,
        name,
        undefined,
        import.meta.env.VITE_E2E === 'true' ? 5000 : 15000,
      );
      localStorage.setItem('celestial:name', name);
      watch(code);
    } catch (e) {
      fail(e);
    } finally {
      busy = false;
    }
  }
  async function join(id = normalizeCode(joinCode)) {
    busy = true;
    error = '';
    try {
      const c = await connect();
      await joinGame(c.db, c.uid, id, name);
      localStorage.setItem('celestial:name', name);
      watch(id);
    } catch (e) {
      fail(e);
    } finally {
      busy = false;
    }
  }
  function startPractice() {
    practice = true;
    uid = 'practice-you';
    code = 'PRACTICE';
    events = [
      eventFor(undefined, uid, { type: 'create', name: name.trim() || 'You' }, 'practice-create'),
    ];
    gameState = applyEvent(undefined, events[0]);
    for (let i = 1; i < 4; i++) {
      const e = eventFor(gameState, uid, { type: 'bot', name: `Mystic ${i}` }, `practice-bot-${i}`);
      events.push(e);
      gameState = applyEvent(gameState, e);
    }
    synced = true;
    history.replaceState(null, '', `${base}/play/?practice=1`);
    sessionStorage.setItem('celestial:practice', JSON.stringify(events));
  }
  async function act(command: Command, actor = uid) {
    if (!gameState || busy || !synced) return;
    busy = true;
    error = '';
    try {
      if (practice) {
        const e = eventFor(gameState, actor, command, crypto.randomUUID());
        gameState = applyEvent(gameState, e);
        events.push(e);
        sessionStorage.setItem('celestial:practice', JSON.stringify(events));
      } else {
        const sequence = await append(
          connection!.db,
          uid,
          code,
          gameState,
          actor,
          command,
          command.type === 'close' ? `close-${command.window}` : crypto.randomUUID(),
        );
        if ((gameState as State).revision < sequence)
          await new Promise<void>((resolve, reject) => waiters.push({ sequence, resolve, reject }));
      }
    } catch (e) {
      fail(e);
    } finally {
      busy = false;
    }
  }
  function validate(command: Command) {
    try {
      if (!gameState) return 'No active game.';
      applyCommand(gameState, uid, JSON.parse(JSON.stringify(command)));
      return '';
    } catch (e) {
      return (e as Error).message;
    }
  }
  async function copy() {
    try {
      await navigator.clipboard.writeText(`${location.origin}${base}/play/?table=${code}`);
      copied = true;
    } catch {
      error = 'Copy the table code or this page’s address to invite friends.';
    }
  }
  onMount(() => {
    alive = true;
    name = localStorage.getItem('celestial:name') ?? '';
    void (async () => {
      try {
        const launch = readLaunch(location.search);
        name = launch.name || name;
        if (new URLSearchParams(location.search).get('practice') === '1') {
          const saved = sessionStorage.getItem('celestial:practice');
          if (saved) {
            events = JSON.parse(saved);
            gameState = replay(events);
            uid = 'practice-you';
            practice = true;
            code = 'PRACTICE';
            synced = true;
          } else startPractice();
          return;
        }
        if (launch.mode) {
          const c = await connect();
          if (!alive) return;
          if (launch.mode === 'create') {
            code = await createGame(
              c.db,
              uid,
              name,
              launch.table,
              import.meta.env.VITE_E2E === 'true' ? 5000 : 15000,
            );
            watch(code);
          } else {
            waiting = true;
            let joining = false;
            stopRoom = watchRoom(
              c.db,
              launch.table,
              (r) => {
                if (!r || joining || !alive) return;
                joining = true;
                waiting = false;
                void join(launch.table);
              },
              fail,
            );
          }
        } else if (launch.table) {
          joinCode = launch.table;
          const c = await connect();
          if (!alive) return;
          let attempted = false;
          stopRoom = watchRoom(
            c.db,
            launch.table,
            (r) => {
              if (!r || attempted) return;
              if (r.members.includes(uid)) {
                attempted = true;
                watch(launch.table);
              } else if (name) {
                attempted = true;
                void join(launch.table);
              }
            },
            fail,
          );
        }
      } catch (e) {
        fail(e);
      }
    })();
    const timer = setInterval(
      () => {
        if (!gameState || !alive) return;
        remaining =
          gameState.claim && room?.claimOpenedAt
            ? room.claimOpenedAt.toMillis() + room.claimDurationMs - Date.now()
            : practice
              ? 15000
              : 0;
        if (
          gameState.phase === 'claim' &&
          remaining < 0 &&
          !practice &&
          synced &&
          !busy &&
          !closeBusy
        ) {
          closeBusy = true;
          void act({ type: 'close', window: gameState.claim!.id }).finally(
            () => (closeBusy = false),
          );
        }
        if (busy || !synced || controllerBusy || (!practice && gameState.owner !== uid)) return;
        for (let i = 0; i < gameState.players.length; i++)
          if (gameState.players[i].bot) {
            const command = botCommand(gameState, i);
            if (command) {
              controllerBusy = true;
              void act(command, gameState.players[i].id).finally(() => (controllerBusy = false));
              break;
            }
          }
      },
      import.meta.env.VITE_E2E === 'true' ? 30 : 250,
    );
    return () => {
      alive = false;
      clearInterval(timer);
      stop();
      stopRoom();
    };
  });
</script>

<main id="main" class="play-main">
  {#if error}<p class="error" role="alert">{error}</p>{/if}{#if copied}<p
      role="status"
      class="status"
    >
      Invitation copied.
    </p>{/if}
  {#if view}<GameTable
      {view}
      {uid}
      {code}
      {actions}
      {busy}
      {synced}
      oncommand={act}
      {validate}
      claimRemaining={remaining}
      oncopy={copy}
    />
  {:else}<section class="welcome">
      <p class="eyebrow">The celestial table</p>
      <h1>Gather beneath<br />a changing sky.</h1>
      <p class="muted">Four seats. Four hands. A little magic.</p>
      {#if waiting}<div class="panel" role="status">
          <h2>Waiting for your host.</h2>
          <p>This invitation will join the exact table when it appears.</p>
        </div>{:else}<div class="entry-grid">
          <form
            class="panel"
            onsubmit={(e) => {
              e.preventDefault();
              void create();
            }}
          >
            <h2>Take a seat.</h2>
            <label
              >Your name<input
                autocomplete="nickname"
                bind:value={name}
                maxlength="24"
                required
              /></label
            >
            <div class="actions">
              <button disabled={busy || !name.trim()}>Create table</button><button
                type="button"
                class="secondary"
                disabled={busy}
                onclick={startPractice}>Practice locally</button
              >
            </div>
            <p class="status">Anonymous sign-in for online play. No account setup.</p>
          </form>
          <form
            class="panel"
            onsubmit={(e) => {
              e.preventDefault();
              void join();
            }}
          >
            <h2>Join your friends.</h2>
            <label
              >Table code<input
                bind:value={joinCode}
                maxlength="8"
                pattern="[a-fA-F0-9]{8}"
                placeholder="8-character code"
                required
              /></label
            ><button
              disabled={busy || !name.trim() || !/^[A-F0-9]{8}$/.test(normalizeCode(joinCode))}
              >Join table</button
            >
            <p class="status">Enter your name in the adjacent form, then join.</p>
          </form>
        </div>{/if}
      <p class="trust muted">
        Trusted tables: seated players can inspect the full game transcript. Private hands are
        concealed in the interface. <a href={`${base}/reference/`}>Read the rules and scoring.</a>
      </p>
    </section>{/if}
</main>

<style>
  .play-main {
    max-width: 1500px;
  }
  .welcome {
    max-width: 1000px;
    margin: 2rem auto;
  }
  .welcome h1 {
    font-size: clamp(3rem, 7vw, 5.5rem);
  }
  .entry-grid {
    display: grid;
    grid-template-columns: 1.2fr 1fr;
    gap: 1rem;
    margin: 2rem 0;
  }
  .entry-grid h2 {
    font-size: 2rem;
  }
  .entry-grid form > button {
    margin-top: 1rem;
  }
  .entry-grid .status {
    font-size: 0.8rem;
    margin-top: 1rem;
    margin-bottom: 0;
  }
  .trust {
    font-size: 0.8rem;
    max-width: 750px;
  }
  @media (max-width: 650px) {
    .entry-grid {
      grid-template-columns: 1fr;
    }
    .welcome {
      margin-top: 1rem;
    }
  }
</style>
