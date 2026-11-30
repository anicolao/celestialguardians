<script lang="ts">
  import { onMount } from 'svelte';
  import { fixture } from '$lib/lab/scenarios';
  import { applyCommand, legalActions } from '$lib/engine/engine';
  import { projectForPlayer } from '$lib/observations';
  import { GUARDIANS, MYSTICS } from '$lib/variant/catalogue';
  import { face } from '$lib/engine/tiles';
  import type { State, Command } from '$lib/engine/types';
  import GameTable from '$lib/components/GameTable.svelte';
  let game = $state<State | null>(null),
    error = $state(''),
    mystic = $state(0),
    rule = $state(3);
  function reset() {
    error = '';
    let s = fixture(rule, mystic);
    if (mystic === 2) s = fixture(rule, mystic, undefined, [20]);
    if (mystic === 6)
      s = fixture(rule, mystic, [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 20], [20, 20, 25]);
    if (mystic === 7) s = fixture(rule, mystic, [0, 1, 2, 3, 4, 5, 6, 7, 8, 9], [], [[20, 20, 20]]);
    if (mystic === 8)
      s = fixture(
        rule,
        mystic,
        [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 20],
        [25, 25, 25, 26, 27, 20, 20],
      );
    if (mystic === 11) {
      s = fixture(rule, mystic, [1, 1, 1, 12, 12, 12, 23, 23, 23, 25], [], [[30, 30, 30]]);
      const t = s.wall.find((t) => face(t) === 26)!;
      s.wall.splice(s.wall.indexOf(t), 1);
      s.players[0].hand.push(t);
      s.drawn = t;
      s.phase = 'discard';
    }
    game = s;
  }
  function act(c: Command) {
    try {
      game = applyCommand(game!, 'a', c);
      error = '';
    } catch (e) {
      error = (e as Error).message;
    }
  }
  function validate(c: Command) {
    try {
      applyCommand(game!, 'a', JSON.parse(JSON.stringify(c)));
      return '';
    } catch (e) {
      return (e as Error).message;
    }
  }
  let view = $derived(game ? projectForPlayer(game, 'a') : null),
    actions = $derived(game ? legalActions(game, 0) : []);
  onMount(() => {
    const p = new URLSearchParams(location.search);
    mystic = Number(p.get('mystic') ?? 0);
    rule = Number(p.get('rule') ?? 3);
    if (!Number.isInteger(mystic) || mystic < 0 || mystic > 11) mystic = 0;
    if (!Number.isInteger(rule) || rule < 0 || rule > 15) rule = 3;
    reset();
  });
</script>

<main id="main">
  <details>
    <summary>Local interaction laboratory</summary>
    <p class="status">
      Deterministic isolated fixtures exercise the production table and reducer. This local
      laboratory does not connect to Firebase or alter an online match.
    </p>
    <div class="row">
      <label
        >Mystic<select bind:value={mystic}
          >{#each MYSTICS as m, i}<option value={i}>{m[0]}</option>{/each}</select
        ></label
      ><label
        >Guardian rule<select bind:value={rule}
          >{#each GUARDIANS as g, h}{#each g.rules as r, i}<option value={h * 4 + i}>{r[0]}</option
              >{/each}{/each}</select
        ></label
      ><button onclick={reset}>Reset fixture</button>
    </div>
  </details>
  {#if error}<p role="alert" class="error">{error}</p>{/if}{#if view}<GameTable
      {view}
      uid="a"
      code="LOCAL LAB"
      {actions}
      oncommand={act}
      {validate}
      oncopy={() => {}}
    />{/if}
</main>
