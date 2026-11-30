<script lang="ts">
  import { onMount } from 'svelte';
  import examples from '$lib/scoring/examples.json';
  import Tile from '$lib/components/Tile.svelte';
  import { scoreHand } from '$lib/scoring';
  import { face, faceName, meldKind } from '$lib/engine/tiles';
  import { RULES } from '$lib/variant/catalogue';
  import type { Meld } from '$lib/engine/types';
  let tiles = $state<number[]>([]),
    melds = $state<Meld[]>([]),
    winning = $state<number | null>(null),
    selfDraw = $state(true),
    seat = $state(0),
    prevailing = $state(0),
    flowers = $state(0),
    rule = $state(-1),
    lastWall = $state(false),
    replacement = $state(false),
    robbing = $state(false),
    lastCopy = $state(false),
    selected = $state<number[]>([]),
    message = $state('');
  let all = $derived([...tiles, ...melds.flatMap((m) => m.tiles)]);
  let result = $derived(
    winning === null
      ? null
      : scoreHand({
          tiles,
          melds,
          winning,
          selfDraw,
          seat,
          prevailing,
          flowers,
          rule,
          exposure: melds.some((m) => m.exposed),
          lastWall,
          replacement,
          robbing,
          lastCopy,
        }),
  );
  onMount(() => {
    const key = new URLSearchParams(location.search).get('pattern');
    const sample = key
      ? (examples as Record<string, { input: import('$lib/scoring').ScoreInput }>)[key]
      : null;
    if (sample) {
      const input = sample.input;
      tiles = [...input.tiles];
      melds = JSON.parse(JSON.stringify(input.melds));
      winning = input.winning;
      selfDraw = input.selfDraw;
      seat = input.seat ?? 0;
      prevailing = input.prevailing ?? 0;
      flowers = input.flowers ?? 0;
      lastWall = input.lastWall ?? false;
      replacement = input.replacement ?? false;
      robbing = input.robbing ?? false;
      lastCopy = input.lastCopy ?? false;
    }
  });
  function add(f: number) {
    const tile = [0, 1, 2, 3].map((i) => f * 4 + i).find((t) => !all.includes(t));
    if (tile === undefined) return;
    tiles = [...tiles, tile];
    winning = tile;
    message = '';
  }
  function pick(t: number) {
    selected = selected.includes(t) ? selected.filter((x) => x !== t) : [...selected, t];
  }
  function remove() {
    tiles = tiles.filter((t) => !selected.includes(t));
    if (winning !== null && !tiles.includes(winning)) winning = tiles.at(-1) ?? null;
    selected = [];
  }
  function fix(exposed: boolean) {
    const kind = meldKind(selected);
    if (!kind) {
      message = 'Select a legal three-tile chow/pung or four-tile kong.';
      return;
    }
    melds = [...melds, { tiles: selected, kind, exposed }];
    remove();
  }
  function example() {
    melds = [];
    tiles = [0, 1, 2, 4, 8, 12, 16, 20, 24, 28, 32, 33, 34, 35];
    winning = 32;
    selected = [];
  }
</script>

<main id="main">
  <p class="eyebrow">An interactive scoring table</p>
  <h1>Build. Discover. Score.</h1>
  <p class="muted">
    Choose tiles, mark melds and set the winning context. This is the same evaluator used by live
    play.
  </p>
  <div class="builder">
    <section class="panel">
      <h2>Your tiles</h2>
      <div class="tiles">
        {#each tiles as tile}<Tile
            {tile}
            selected={selected.includes(tile)}
            onclick={pick}
          />{/each}
      </div>
      <div class="actions">
        <button class="secondary" disabled={!selected.length} onclick={remove}
          >Remove selected</button
        ><button class="secondary" onclick={() => fix(true)} disabled={selected.length < 3}
          >Expose meld</button
        ><button class="secondary" onclick={() => fix(false)} disabled={selected.length !== 4}
          >Concealed kong</button
        ><button
          class="secondary"
          disabled={selected.length !== 1}
          onclick={() => (winning = selected[0])}>Mark winning tile</button
        ><button class="secondary" onclick={example}>Nine Gates example</button><button
          class="secondary"
          onclick={() => {
            tiles = [];
            melds = [];
            winning = null;
            selected = [];
          }}>Clear</button
        >
      </div>
      {#if message}<p class="error" role="alert">{message}</p>{/if}
      <p class="status">
        {tiles.length + melds.length * 3} effective tiles · winning tile: {winning === null
          ? 'none'
          : faceName(face(winning))}
      </p>
      {#each melds as m, i}<div class="row meld">
          <span>{m.exposed ? 'Exposed' : 'Concealed'} {m.kind}</span>{#each m.tiles as tile}<Tile
              {tile}
              small
            />{/each}<button
            class="secondary"
            onclick={() => {
              tiles = [...tiles, ...m.tiles];
              melds = melds.filter((_, n) => n !== i);
            }}>Return to hand</button
          >
        </div>{/each}
      <h3>Add a tile</h3>
      <div class="picker">
        {#each Array.from({ length: 34 }, (_, i) => i) as f}<Tile
            tile={f * 4}
            small
            disabled={all.filter((t) => face(t) === f).length === 4 ||
              tiles.length + melds.length * 3 >= 14}
            onclick={() => add(f)}
          />{/each}
      </div>
    </section>
    <section class="panel context">
      <h2>Winning context</h2>
      <label
        >Method<select bind:value={selfDraw}
          ><option value={true}>Self draw</option><option value={false}>Discard</option></select
        ></label
      >
      <div class="wind-fields">
        <label
          >Seat wind<select bind:value={seat}
            >{#each ['East', 'South', 'West', 'North'] as w, i}<option value={i}>{w}</option
              >{/each}</select
          ></label
        ><label
          >Prevailing wind<select bind:value={prevailing}
            >{#each ['East', 'South', 'West', 'North'] as w, i}<option value={i}>{w}</option
              >{/each}</select
          ></label
        >
      </div>
      <label>Flowers and seasons<input type="number" min="0" max="8" bind:value={flowers} /></label
      ><label
        >Guardian modifier<select bind:value={rule}
          ><option value={-1}>Ordinary MCR</option>{#each RULES as r, i}<option value={i}
              >{r[0]}</option
            >{/each}</select
        ></label
      ><label class="check"
        ><input type="checkbox" bind:checked={lastWall} /> Final wall draw/discard</label
      ><label class="check"
        ><input type="checkbox" bind:checked={replacement} /> Kong replacement</label
      ><label class="check"><input type="checkbox" bind:checked={robbing} /> Robbing a kong</label
      ><label class="check"
        ><input type="checkbox" bind:checked={lastCopy} /> Other three copies publicly visible</label
      >
    </section>
  </div>
  <section class="panel score-result" aria-live="polite">
    <h2>
      {result?.valid
        ? 'Legal Mahjong'
        : result?.shape
          ? 'Complete shape, below requirements'
          : 'Your score explanation'}
    </h2>
    <p>{result?.reason ?? 'Add fourteen effective tiles and choose a winning tile.'}</p>
    {#if result?.shape}<p class="total" data-testid="score-total">
        {result.qualifying} qualifying + {result.flowers} flowers = {result.total}
      </p>
      <ul>
        {#each result.awards as a}<li>{a.name} <strong>{a.points} × {a.count}</strong></li>{/each}
      </ul>
      <p class="status">
        Minimum: {result.minimum}, excluding flowers. Grouping: {result.grouping.join(' / ')}
      </p>
      <details>
        <summary>Patterns not awarded</summary>
        <ul>
          {#each result.excluded as e}<li>{e}</li>{/each}
        </ul>
      </details>{/if}
  </section>
</main>

<style>
  .builder {
    display: grid;
    grid-template-columns: 1.6fr 1fr;
    gap: 1rem;
    margin-top: 2rem;
  }
  .picker {
    display: flex;
    flex-wrap: wrap;
    gap: 5px;
    --small-tile-width: 40px;
  }
  .builder h3 {
    margin-top: 1.5rem;
  }
  .builder .actions button {
    font-size: 0.75rem;
    padding: 0.55rem;
  }
  .context {
    display: grid;
    gap: 0.8rem;
    align-content: start;
  }
  .context h2 {
    margin-bottom: 0.2rem;
  }
  .wind-fields {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 0.5rem;
  }
  .check {
    display: flex;
    align-items: center;
    font-size: 0.85rem;
  }
  .check input {
    width: auto;
  }
  .meld {
    margin: 1rem 0;
    font-size: 0.8rem;
  }
  .score-result {
    margin-top: 1rem;
  }
  .score-result li {
    line-height: 1.8;
  }
  .score-result li strong {
    color: var(--gold);
    margin-left: 1rem;
  }
  .total {
    font-size: 1.5rem;
    color: var(--gold);
  }
  @media (max-width: 750px) {
    .builder {
      grid-template-columns: 1fr;
    }
    .tiles {
      --tile-width: 40px;
    }
  }
</style>
