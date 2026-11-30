<script lang="ts">
  import Tile from './Tile.svelte';
  import { GUARDIANS, MYSTICS } from '../variant/catalogue';
  import { tileName, faceName, combinations, meldKind } from '../engine/tiles';
  import type { Command } from '../engine/types';
  import type { projectForPlayer } from '../observations';
  type View = ReturnType<typeof projectForPlayer>;
  let {
    view,
    uid,
    code,
    actions,
    busy = false,
    synced = true,
    oncommand,
    validate,
    claimRemaining = 0,
    oncopy,
  }: {
    view: View;
    uid: string;
    code: string;
    actions: Command[];
    busy?: boolean;
    synced?: boolean;
    oncommand: (c: Command) => void;
    validate: (c: Command) => string;
    claimRemaining?: number;
    oncopy: () => void;
  } = $props();
  let hintsAllowed = $state(true);
  let selected = $state<number[]>([]),
    discardSelection = $state<number[]>([]),
    meldSelection = $state<number[]>([]),
    powerMode = $state(false),
    guardianMode = $state(false),
    target = $state(0),
    chosenMeld = $state<number[]>([]);
  let me = $derived(view.players.find((p) => p.id === uid)!);
  let index = $derived(view.players.findIndex((p) => p.id === uid));
  let g = $derived(GUARDIANS[view.handNumber]);
  let rule = $derived(view.handNumber * 4 + (view.rules[view.handNumber] ?? 0));
  let myTurn = $derived(view.turn === index);
  let pool = $derived(view.discards.filter((d) => !d.claimed));
  let ownHand = $derived(me.hand ?? []);
  let mystic = $derived(me.mystic === null ? null : MYSTICS[me.mystic]);
  let active = $derived(!busy && synced);
  let concealedCommands = $derived(actions.filter((a) => a.type === 'win' || a.type === 'kong'));
  let selectionContext = $derived(
    [
      view.handNumber,
      view.phase,
      view.turn,
      ownHand.join(','),
      JSON.stringify(me.melds),
      me.reserve,
      me.used,
      view.openingDone,
      JSON.stringify(view.buffer),
    ].join('|'),
  );
  $effect(() => {
    const context = selectionContext;
    selected = [];
    discardSelection = [];
    meldSelection = [];
    chosenMeld = [];
    powerMode = false;
    guardianMode = false;
  });
  function select(tile: number) {
    selected = selected.includes(tile)
      ? selected.filter((t) => t !== tile)
      : powerMode || guardianMode || view.phase === 'opening' || view.phase === 'draw-choice'
        ? [...selected, tile]
        : [tile];
  }
  function selectDiscard(tile: number) {
    discardSelection = discardSelection.includes(tile)
      ? discardSelection.filter((t) => t !== tile)
      : [...discardSelection, tile];
    chosenMeld = [];
  }
  function send(c: Command) {
    if (active) oncommand(c);
  }
  let meldChoices = $derived(
    me.mystic === 6
      ? combinations(
          [...ownHand.filter((t) => !selected.includes(t)), ...discardSelection],
          3,
        ).filter(
          (ts) =>
            ts.filter((t) => discardSelection.includes(t)).length >= 2 &&
            meldKind(ts) &&
            meldKind(ts) !== 'kong' &&
            !(rule === 14 && meldKind(ts) === 'chow'),
        )
      : [],
  );
  let powerCommand = $derived<Command>({
    type: 'power',
    tiles: selected,
    discards: discardSelection,
    melds: meldSelection,
    target,
    order: chosenMeld,
  });
  let guardianCommand = $derived<Command>({
    type: 'guardian',
    tiles: selected,
    discard: discardSelection[0],
    meld: meldSelection[0],
  });
  let pending = $derived(guardianMode ? guardianCommand : powerCommand);
  let invalid = $derived(powerMode || guardianMode ? validate(pending) : '');
  function power() {
    if ([0, 1, 4, 5].includes(me.mystic ?? -1)) send({ type: 'power' });
    else {
      powerMode = true;
      guardianMode = false;
      selected = [];
    }
  }
  function claimText(c: Command) {
    if (c.type !== 'claim') return '';
    return c.response.kind === 'pass'
      ? 'Pass'
      : c.response.kind === 'win'
        ? `Mahjong${c.response.illusion ? ` · Illusion ${tileName(c.response.illusion.tile)} ${c.response.illusion.delta > 0 ? '+1' : '−1'}` : ''}`
        : `Claim ${c.response.kind} · ${c.response.tiles.map(tileName).join(', ')}`;
  }
</script>

<div class="game-surface" aria-busy={busy}>
  <div class="table-toolbar">
    <div>
      <span class="eyebrow">Table {code}</span><button
        class="secondary compact"
        disabled={!/^[A-F0-9]{8}$/.test(code)}
        onclick={oncopy}>Copy invitation</button
      >
    </div>
    <span class="status" data-testid="connection"
      >{synced ? 'Connected' : 'Reconnecting · moves paused'}</span
    >
  </div>
  {#if view.phase === 'lobby'}
    <section class="lobby panel">
      <p class="eyebrow">Gather your table</p>
      <h1>A seat for every wind.</h1>
      <p class="muted">Invite three friends, or fill empty seats with practice mystics.</p>
      <p data-testid="seat-count">{view.players.length} / 4</p>
      <div class="seats">
        {#each [0, 1, 2, 3] as i}<div class="seat">
            <span class="seat-wind">{['東', '南', '西', '北'][i]}</span><strong
              >{view.players[i]?.name ?? 'An open seat'}</strong
            ><span class="muted"
              >{view.players[i]?.bot
                ? 'Practice mystic'
                : view.players[i]
                  ? 'Ready to gather'
                  : 'Waiting for a friend'}</span
            >
          </div>{/each}
      </div>
      {#if uid === view.players[0].id}<div class="actions">
          <button
            disabled={!active || view.players.length !== 4}
            onclick={() => send({ type: 'start', seed: crypto.randomUUID(), hints: hintsAllowed })}
            >Deal</button
          ><button
            class="secondary"
            disabled={!active || view.players.length === 4}
            onclick={() => send({ type: 'bot', name: `Practice mystic ${view.players.length}` })}
            >Fill one empty seat</button
          >
        </div>
        <label class="hint-setting"
          ><input type="checkbox" bind:checked={hintsAllowed} /> Allow strategic suggestions at this table.</label
        >{:else}<p class="muted">The host will deal when all four seats are filled.</p>{/if}
    </section>
  {:else if view.phase === 'hand-end' || view.phase === 'finished'}
    <section class="results panel">
      <p class="eyebrow">
        {view.phase === 'finished'
          ? 'The circle is complete'
          : `Hand ${view.handNumber + 1} complete`}
      </p>
      <h1>
        {view.phase === 'finished'
          ? 'Under four skies.'
          : view.results.at(-1)?.winner === null
            ? 'The wall rests.'
            : `${view.players[view.results.at(-1)!.winner!].name} wins.`}
      </h1>
      <table>
        <caption>Cumulative scores</caption><thead
          ><tr
            ><th>Player</th>{#each view.results as r}<th>Hand {r.hand + 1}</th>{/each}<th>Total</th
            ></tr
          ></thead
        ><tbody
          >{#each [...view.players].sort((a, b) => b.score - a.score) as p}<tr
              ><th>{p.name}{p.id === uid ? ' (you)' : ''}</th>{#each view.results as r}<td
                  >{r.deltas[view.players.findIndex((x) => x.id === p.id)]}</td
                >{/each}<td><strong>{p.score}</strong></td></tr
            >{/each}</tbody
        >
      </table>
      {#if view.phase === 'finished'}<p class="muted">
          {view.players
            .filter((p) => p.score === Math.max(...view.players.map((p) => p.score)))
            .map((p) => p.name)
            .join(' & ')}
          {view.players.filter((p) => p.score === Math.max(...view.players.map((p) => p.score)))
            .length > 1
            ? 'share the victory'
            : 'takes the victory'}. Exactly four hands, including exhaustive draws.
        </p>{:else}<button
          disabled={!active || view.ready.includes(uid)}
          onclick={() => send({ type: 'ready' })}
          >{view.ready.includes(uid) ? 'Waiting for the table' : 'Continue'}</button
        >
        <p class="status">{view.ready.length} / 4 ready</p>{/if}
      {#each [...view.results].reverse() as r}<details open={r.hand === view.handNumber}>
          <summary>Hand {r.hand + 1} · {GUARDIANS[r.hand].name} · {r.method}</summary
          >{#if r.score}<p>
              {r.score.qualifying} qualifying + {r.score.flowers} flowers = {r.score.total} points
            </p>
            {#if r.score.winningTile !== undefined}<p class="status">
                Winning tile: {tileName(r.score.winningTile)}
              </p>{/if}
            <ul>
              {#each r.score.awards as a}<li>{a.name}: {a.points} × {a.count}</li>{/each}
            </ul>
            <p class="muted">Grouping: {r.score.grouping.join(' / ')}</p>
            {#if r.score.illusion}<p>
                Illusion: {r.score.illusion.actual} → {r.score.illusion.virtual}
              </p>{/if}{/if}
        </details>{/each}
    </section>
  {:else}
    <section class="guardian-banner" style={`--guardian:${g.color}`}>
      <div>
        <p class="eyebrow">
          Hand <span data-testid="hand-number">{view.handNumber + 1}</span> of 4 · {g.wind} wind · {view.wallCount}
          wall tiles
        </p>
        <h2>{g.name}</h2>
        <p>
          <strong>{g.rules[view.rules[view.handNumber] ?? 0][0]}</strong> · {g.rules[
            view.rules[view.handNumber] ?? 0
          ][1]}
        </p>
      </div>
      <span class="celestial-script" aria-hidden="true">{g.chinese}</span>
    </section>
    <div class="opponents">
      {#each view.players as p, i}{#if i !== index}<article class:current={view.turn === i}>
            <div class="opponent-heading">
              <strong>{p.name}</strong><span
                >{['East', 'South', 'West', 'North'][(i - view.handNumber + 4) % 4]} · {p.score}</span
              >
            </div>
            <div class="concealed" aria-label={`${p.handCount} concealed tiles`}>
              {#each Array.from({ length: p.handCount }) as _}<Tile tile={null} small />{/each}
            </div>
            <div class="melds">
              {#each p.melds as m}<span class="meld"
                  >{#each m.tiles ?? Array.from({ length: 4 }, () => null) as tile}<Tile
                      {tile}
                      small
                    />{/each}</span
                >{/each}
            </div>
            <p class="status">
              {p.mystic === null
                ? 'Choosing a mystic'
                : `${MYSTICS[p.mystic][0]}${p.used ? ' · used' : ''}`}{p.hasReserve
                ? ' · reserve held'
                : ''}
            </p>
            {#if p.flowers.length}<div class="tiles">
                {#each p.flowers as tile}<Tile {tile} small />{/each}
              </div>{/if}
          </article>{/if}{/each}
    </div>
    <section class="pool panel">
      <div class="pool-heading">
        <span class="eyebrow">The shared discards</span><span class="status" data-testid="phase"
          >{view.phase} · revision <span data-testid="revision">{view.revision}</span></span
        >
      </div>
      <div class="tiles discards" data-testid="discard-pool">
        {#each pool as d}<Tile
            tile={d.tile}
            small
            selected={discardSelection.includes(d.tile)}
            onclick={powerMode || guardianMode ? selectDiscard : undefined}
          />{:else}<p class="empty">The first tile is yet to fall.</p>{/each}
      </div>
      {#if view.market.length}<div class="market">
          <span class="eyebrow">Shared Harvest</span>
          <div class="tiles">
            {#each view.market as tile}<Tile
                {tile}
                small
                onclick={myTurn && view.phase === 'pre-draw'
                  ? () => send({ type: 'guardian', discard: tile })
                  : undefined}
              />{/each}
          </div>
        </div>{/if}
      {#if view.claim}<div class="claim-notice">
          <Tile tile={view.claim.tile} small />
          <strong
            >{view.claim.robbing
              ? 'An added kong may be robbed.'
              : 'A tile is available to claim.'}</strong
          ><span
            >{view.claim.responded.length} / 3 responses · {Math.max(
              0,
              Math.ceil(claimRemaining / 1000),
            )}s</span
          >
        </div>{/if}
    </section>
    {#if view.phase === 'selection'}<section class="selection panel">
        <p class="eyebrow">Your opening hand, your choice</p>
        <h2>Choose your mystic.</h2>
        <p class="muted">Selections reveal together. This power is yours for one hand.</p>
        <div class="mystic-choices">
          {#each me.offers as offer}<button
              class="mystic-card"
              disabled={!active || view.selected !== null}
              onclick={() => send({ type: 'choose', mystic: offer })}
              ><h3>{MYSTICS[offer][0]}</h3>
              <p>{MYSTICS[offer][1]}</p>
              <span>{view.selected === offer ? 'Chosen' : 'Choose this mystic'}</span></button
            >{/each}
        </div>
        {#if view.selected !== null}<p role="status">
            Choice committed. Waiting for the other mystics.
          </p>{/if}
      </section>{/if}
    <section class="hand-panel">
      <div class="hand-heading">
        <div>
          <span class="eyebrow"
            >Your hand · {['East', 'South', 'West', 'North'][
              (index - view.handNumber + 4) % 4
            ]}</span
          >
          <h3>{me.name} <span class="score">{me.score}</span></h3>
        </div>
        {#if mystic}<div class="mystic-summary">
            <strong>{mystic[0]} <span class="tag">{me.used ? 'Used' : 'Available'}</span></strong>
            <p>{mystic[1]}</p>
          </div>{/if}
      </div>
      <div class="hand tiles" data-testid="your-hand">
        {#each ownHand as tile}<Tile
            {tile}
            selected={selected.includes(tile)}
            onclick={select}
          />{/each}
      </div>
      <div class="melds">
        {#each me.melds as m, i}<button
            class="meld meld-button"
            class:picked={meldSelection.includes(i)}
            disabled={!active || !(powerMode || guardianMode)}
            aria-label={`Select ${m.exposed ? 'exposed' : 'concealed'} ${m.kind} ${i + 1}`}
            onclick={() =>
              (meldSelection = meldSelection.includes(i)
                ? meldSelection.filter((x) => x !== i)
                : [...meldSelection, i])}
            >{#each m.tiles ?? [] as tile}<Tile {tile} small />{/each}</button
          >{/each}{#each me.flowers as tile}<Tile {tile} small />{/each}{#if me.hasReserve}<span
            class="reserve">Reserve <Tile tile={me.reserve} small /></span
          >{/if}
      </div>
      {#if powerMode || guardianMode}<section class="power-choice panel">
          <h3>{guardianMode ? g.rules[view.rules[view.handNumber] ?? 0][0] : mystic?.[0]}</h3>
          <p>
            {guardianMode
              ? 'Select the concealed tiles, public discard, or exposed meld for this action.'
              : me.mystic === 8
                ? 'Select one concealed tile for the meld, then two tiles to discard, in that order. Select two of the last six available discards.'
                : me.mystic === 6
                  ? 'Select three concealed tiles to exchange and three public discards. Then choose the new meld.'
                  : me.mystic === 9
                    ? 'Name the tile face to seek.'
                    : 'Select the required concealed tiles, available discards, or exposed melds.'}
          </p>
          {#if me.mystic === 9 && !guardianMode}<label
              >Tile to find<select bind:value={target}
                >{#each Array.from({ length: 34 }, (_, i) => i) as f}<option value={f}
                    >{faceName(f)}</option
                  >{/each}</select
              ></label
            >{/if}
          {#if me.mystic === 6 && !guardianMode}<div class="actions">
              {#each meldChoices as ts}<button
                  class="secondary"
                  aria-pressed={JSON.stringify(ts) === JSON.stringify(chosenMeld)}
                  onclick={() => (chosenMeld = ts)}>{ts.map(tileName).join(' · ')}</button
                >{/each}
            </div>{/if}
          <p class="status">
            Selected: {selected.map(tileName).join(', ') ||
              'no concealed tiles'}{discardSelection.length
              ? ` / discards: ${discardSelection.map(tileName).join(', ')}`
              : ''}
          </p>
          {#if invalid}<p class="status">{invalid}</p>{/if}
          <div class="actions">
            <button disabled={!active || !!invalid} onclick={() => send(pending)}
              >Confirm {guardianMode ? 'guardian action' : 'power'}</button
            ><button
              class="secondary"
              onclick={() => {
                powerMode = false;
                guardianMode = false;
                selected = [];
                discardSelection = [];
              }}>Cancel</button
            >
          </div>
        </section>
      {:else}<div class="actions game-actions">
          {#if view.phase === 'opening'}<p class="status">
              {rule === 5
                ? 'Pass three concealed tiles to your right.'
                : 'Bury three concealed tiles.'}
            </p>
            <button
              disabled={!active || selected.length !== 3 || view.openingDone}
              onclick={() => send({ type: 'opening', tiles: selected })}
              >{view.openingDone ? 'Waiting for other players' : 'Commit three tiles'}</button
            >
          {:else if view.phase === 'pre-draw' && myTurn}<button
              disabled={!active}
              onclick={() => send({ type: 'draw' })}>Draw</button
            >{#if !me.used && me.mystic !== null && me.mystic < 10}<button
                class="secondary"
                disabled={!active ||
                  ([0, 1, 4, 5].includes(me.mystic ?? -1) && !!validate({ type: 'power' }))}
                onclick={power}>Use {mystic?.[0]}</button
              >{/if}{#if me.hasReserve}<button
                class="secondary"
                disabled={!active || selected.length !== 1}
                onclick={() => send({ type: 'reserve', tile: selected[0] })}>Redeem reserve</button
              >{/if}{#if rule === 6}<button
                class="secondary"
                disabled={!active || !pool.length}
                onclick={() => send({ type: 'guardian' })}>Use Second Life</button
              >{:else if rule === 7 || rule === 9}<button
                class="secondary"
                disabled={!active}
                onclick={() => {
                  guardianMode = true;
                  selected = [];
                }}>Use {g.rules[view.rules[view.handNumber] ?? 0][0]}</button
              >{/if}
          {:else if view.phase === 'draw-choice' && myTurn && view.buffer}<p class="status">
              {view.buffer.kind === 'prophecy'
                ? 'Tap the inspected tiles in your chosen order. The first becomes your draw.'
                : view.buffer.kind === 'deep' || view.buffer.kind === 'spring'
                  ? 'Choose one inspected tile to keep.'
                  : view.buffer.kind === 'reserve'
                    ? 'Select one concealed tile to set aside.'
                    : 'Select any two concealed tiles to bury.'}
            </p>
            {#if view.buffer.tiles.length}<div class="tiles">
                {#each view.buffer.tiles as tile}<Tile
                    {tile}
                    selected={selected.includes(tile)}
                    onclick={select}
                  />{/each}
              </div>{/if}
            <button
              disabled={!active ||
                selected.length !==
                  (view.buffer.kind === 'prophecy'
                    ? 4
                    : view.buffer.kind === 'abundance'
                      ? 2
                      : 1) ||
                !!validate({ type: 'keep', tiles: selected })}
              onclick={() => send({ type: 'keep', tiles: selected })}>Confirm tile choice</button
            >
          {:else if view.phase === 'discard' && myTurn}<button
              disabled={!active || selected.length !== 1}
              onclick={() => send({ type: 'discard', tile: selected[0] })}
              >Discard selected tile</button
            >{#if me.mystic === 10 && !me.used}<button
                class="secondary"
                disabled={!active || selected.length !== 1}
                onclick={() => send({ type: 'discard', tile: selected[0], swift: true })}
                >Discard with Swift Wind</button
              >{/if}{#each concealedCommands as c}<button
                class="secondary"
                disabled={!active}
                onclick={() => send(c)}
                >{c.type === 'win'
                  ? `Mahjong${c.illusion ? ` · Illusion ${tileName(c.illusion.tile)} ${c.illusion.delta > 0 ? '+1' : '−1'}` : ''}`
                  : c.type === 'kong'
                    ? `Kong · ${tileName(c.tiles[0])}`
                    : ''}</button
              >{/each}
          {:else if view.phase === 'rebirth' && myTurn}<button
              disabled={!active || selected.length !== 1}
              onclick={() => send({ type: 'rebirth', tile: selected[0] })}
              >Exchange selected tile</button
            ><button
              class="secondary"
              disabled={!active}
              onclick={() => send({ type: 'rebirth', tile: null })}>Skip exchange</button
            >
          {:else if view.phase === 'claim'}{#each actions as c}<button
                class:secondary={c.type === 'claim' && c.response.kind === 'pass'}
                disabled={!active}
                onclick={() => send(c)}>{claimText(c)}</button
              >{/each}{#if !actions.length}<p class="status">Waiting for claim responses.</p>{/if}
          {:else if view.phase !== 'selection'}<p class="status">
              Waiting for {view.players[view.turn].name}.{view.players[view.turn].bot
                ? ' Practice mystics require the host’s browser to remain connected.'
                : ''}
            </p>{/if}
        </div>{/if}
    </section>
    {#if view.hints}<details>
        <summary>Possible scoring paths · conditional</summary>{#each view.suggestions as hint}<p
            class="status"
          >
            {hint}
          </p>{/each}
        <p class="status">
          These suggestions are based only on your tiles. They are neither final scores nor
          guarantees.
        </p>
      </details>{/if}
    <details>
      <summary>Recent table events</summary>
      <ol class="event-log">
        {#each [...view.log].reverse() as line}<li>{line}</li>{/each}
      </ol>
    </details>
  {/if}
</div>

<style>
  .table-toolbar,
  .pool-heading,
  .claim-notice,
  .hand-heading,
  .opponent-heading {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 0.7rem;
    flex-wrap: wrap;
  }
  .compact {
    font-size: 0.75rem;
    padding: 0.35rem 0.6rem;
    margin-left: 1rem;
  }
  .lobby {
    margin-top: 1.5rem;
  }
  .lobby h1,
  .results h1 {
    font-size: clamp(2.7rem, 5vw, 4.5rem);
  }
  .seats {
    display: grid;
    grid-template-columns: repeat(4, 1fr);
    gap: 1rem;
    margin: 1.5rem 0;
  }
  .seat {
    display: flex;
    flex-direction: column;
    gap: 0.6rem;
    padding: 1.3rem;
    border: 1px solid var(--line);
    border-radius: 6px;
  }
  .seat-wind {
    font-family: serif;
    font-size: 2rem;
    color: var(--gold);
  }
  .seat .muted {
    font-size: 0.8rem;
  }
  .hint-setting {
    display: flex;
    align-items: center;
    font-size: 0.8rem;
    margin-top: 1rem;
    color: var(--muted);
  }
  .guardian-banner {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin: 1.5rem 0;
    padding: 1.2rem 0;
    border-top: 1px solid var(--line);
    border-bottom: 1px solid var(--line);
    gap: 1rem;
  }
  .guardian-banner h2 {
    margin: 0.3rem 0;
    color: var(--guardian);
    font-size: 2.8rem;
  }
  .guardian-banner p {
    margin-bottom: 0.3rem;
    max-width: 800px;
    font-size: 0.9rem;
  }
  .celestial-script {
    font-family: serif;
    font-size: 3rem;
    color: var(--guardian);
    opacity: 0.65;
    white-space: nowrap;
  }
  .opponents {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 0.8rem;
    margin-bottom: 1rem;
  }
  .opponents article {
    padding: 0.8rem;
    border: 1px solid var(--line);
    border-radius: 8px;
    min-width: 0;
  }
  .opponents article.current {
    border-color: #d7bd8d88;
    background: #35564755;
  }
  .opponent-heading {
    font-size: 0.8rem;
    gap: 0.3rem;
  }
  .opponent-heading span {
    color: var(--gold);
  }
  .concealed {
    display: flex;
    margin: 0.65rem 0;
    --small-tile-width: clamp(12px, 1.7vw, 23px);
    gap: 0;
  }
  .melds {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.7rem;
    margin: 0.5rem 0;
    --small-tile-width: 28px;
  }
  .meld {
    display: inline-flex;
    gap: 1px;
    padding: 0.2rem;
    border-radius: 4px;
  }
  .meld-button {
    background: transparent;
    border: 1px solid var(--line);
  }
  .meld-button:disabled {
    opacity: 1;
  }
  .meld-button.picked {
    border-color: var(--gold);
  }
  .opponents .status {
    font-size: 0.72rem;
    margin: 0;
  }
  .pool {
    min-height: 150px;
    background: radial-gradient(ellipse, #285c4b55, #102f2b);
    padding: 1rem;
  }
  .discards {
    padding: 1rem 0;
    min-height: 80px;
    --small-tile-width: 32px;
    gap: 3px;
  }
  .pool-heading .status {
    font-size: 0.75rem;
  }
  .claim-notice {
    border-top: 1px solid var(--line);
    padding-top: 0.7rem;
    font-size: 0.85rem;
    color: var(--gold);
  }
  .claim-notice span {
    font-size: 0.75rem;
  }
  .market {
    display: flex;
    align-items: center;
    gap: 1rem;
    border-top: 1px solid var(--line);
    padding: 0.7rem 0;
  }
  .selection {
    margin-top: 1rem;
  }
  .selection h2 {
    margin: 0.5rem 0;
  }
  .mystic-choices {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 0.7rem;
  }
  .mystic-card {
    text-align: left;
    padding: 1rem;
    color: var(--paper);
    background: #264a3e;
    border-color: #a8b98a55;
    display: flex;
    flex-direction: column;
  }
  .mystic-card:disabled {
    opacity: 0.7;
  }
  .mystic-card h3 {
    margin-bottom: 0.3rem;
    color: var(--gold);
  }
  .mystic-card p {
    font-size: 0.85rem;
    line-height: 1.4;
    flex: 1;
  }
  .mystic-card span {
    font-size: 0.75rem;
    color: var(--gold);
  }
  .hand-panel {
    margin-top: 1rem;
    padding: 1.2rem 0;
  }
  .hand-heading h3 {
    margin: 0.3rem 0;
  }
  .score {
    color: var(--gold);
    font-family: 'Atkinson Hyperlegible', sans-serif;
    font-size: 1rem;
    margin-left: 0.6rem;
  }
  .mystic-summary {
    max-width: 550px;
  }
  .mystic-summary p {
    font-size: 0.78rem;
    color: var(--muted);
    margin: 0.4rem 0;
  }
  .hand {
    padding: 1.2rem 0 0.6rem;
    gap: 3px;
    --tile-width: clamp(32px, 4.4vw, 59px);
  }
  .reserve {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    font-size: 0.8rem;
    color: var(--gold);
  }
  .game-actions {
    min-height: 50px;
  }
  .game-actions > p {
    flex-basis: 100%;
    margin: 0;
  }
  .game-actions button {
    font-size: 0.86rem;
  }
  .power-choice {
    margin-top: 1rem;
  }
  .power-choice p {
    font-size: 0.85rem;
  }
  .power-choice .actions button {
    font-size: 0.8rem;
  }
  .event-log {
    font-size: 0.85rem;
    color: var(--muted);
    line-height: 1.8;
  }
  .results {
    margin-top: 1rem;
  }
  table {
    width: 100%;
    border-collapse: collapse;
    font-size: 0.9rem;
    margin: 1.5rem 0;
  }
  caption {
    text-align: left;
    font-family: var(--serif);
    font-size: 1.6rem;
    margin-bottom: 0.5rem;
  }
  td,
  th {
    text-align: left;
    border-bottom: 1px solid var(--line);
    padding: 0.7rem 0.3rem;
  }
  .results ul {
    color: var(--muted);
    line-height: 1.7;
  }
  .results details {
    margin-top: 1rem;
  }
  @media (max-width: 600px) {
    .seats {
      grid-template-columns: 1fr 1fr;
    }
    .seat {
      padding: 0.8rem;
    }
    .opponents {
      gap: 0.3rem;
    }
    .opponents article {
      padding: 0.4rem;
    }
    .opponent-heading {
      font-size: 0.65rem;
    }
    .concealed {
      flex-wrap: wrap;
      --small-tile-width: 14px;
    }
    .opponents .status {
      font-size: 0.62rem;
    }
    .guardian-banner h2 {
      font-size: 2rem;
    }
    .celestial-script {
      font-size: 2rem;
    }
    .guardian-banner p {
      font-size: 0.8rem;
    }
    .mystic-choices {
      grid-template-columns: 1fr;
    }
    .mystic-card p {
      margin-bottom: 0.5rem;
    }
    .hand {
      --tile-width: calc((100vw - 58px) / 7);
      gap: 3px;
      max-width: 100%;
    }
    .discards {
      --small-tile-width: 27px;
    }
    .table-toolbar {
      font-size: 0.8rem;
    }
    .compact {
      margin-left: 0.4rem;
    }
    .hand-heading {
      align-items: flex-start;
    }
    .hand-heading h3 {
      font-size: 1.3rem;
    }
    td,
    th {
      font-size: 0.75rem;
    }
  }
</style>
