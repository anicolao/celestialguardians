<script lang="ts">
  import { base } from '$app/paths';
  import examples from '$lib/scoring/examples.json';
  import Tile from '$lib/components/Tile.svelte';
  import { catalogue } from '$lib/scoring';
  import { descriptions, tags } from '$lib/scoring/descriptions';
  import { GUARDIANS, MYSTICS } from '$lib/variant/catalogue';
  let search = $state(''),
    category = $state('All'),
    order = $state('points');
  const categories = [
    'All',
    'Chows',
    'Pungs & kongs',
    'Honors',
    'Special hands',
    'Tile composition',
    'Winning context',
    'Concealment',
  ];
  const samples = examples as Record<
    string,
    {
      input: {
        tiles: number[];
        melds: { tiles: number[]; exposed: boolean }[];
        winning: number;
        selfDraw: boolean;
        flowers?: number;
      };
      pattern: string;
    }
  >;
  let filtered = $derived(
    catalogue
      .filter(
        (c) =>
          (category === 'All' || tags(c.id).includes(category)) &&
          `${c.name} ${c.chinese} ${descriptions[c.id]}`
            .toLowerCase()
            .includes(search.toLowerCase()),
      )
      .sort((a, b) =>
        order === 'name'
          ? a.name.localeCompare(b.name)
          : b.points - a.points || a.name.localeCompare(b.name),
      ),
  );
</script>

<main id="main">
  <p class="eyebrow">The complete MCR reference</p>
  <h1>A hand worth knowing.</h1>
  <p class="muted intro">
    All 81 scoring patterns, shared with the game’s scoring engine. Build a legal hand and reach
    eight qualifying points; flowers are additional. Long Winter raises the minimum to twelve.
  </p>
  <div class="filters panel">
    <label
      >Search patterns<input
        type="search"
        bind:value={search}
        placeholder="Try chows, winds, concealed…"
      /></label
    ><label
      >Strategy<select bind:value={category}
        >{#each categories as c}<option>{c}</option>{/each}</select
      ></label
    ><label
      >Sort by<select bind:value={order}
        ><option value="points">Points</option><option value="name">Name</option></select
      ></label
    ><a href={`${base}/builder/`}>Try the hand builder →</a>
  </div>
  <p class="status" data-testid="pattern-count">{filtered.length} / 81 patterns</p>
  <div class="patterns">
    {#each filtered as c}{@const sample = samples[c.id]}
      <article class="pattern" data-testid="pattern">
        <div>
          <span class="points">{c.points}<small> fan</small></span><span class="chinese"
            >{c.chinese}</span
          >
        </div>
        <h3>{c.name}</h3>
        <p>{descriptions[c.id]}</p>
        <details>
          <summary>View a scored example</summary>
          <div class="tiles">
            {#each sample.input.melds as m}<span class="example-meld"
                >{#each m.tiles as tile}<Tile {tile} small />{/each}</span
              >{/each}{#each sample.input.tiles as tile}<Tile {tile} small />{/each}
          </div>
          <p>
            {sample.input.selfDraw ? 'Self draw' : 'Discard win'}{sample.input.flowers
              ? ` · ${sample.input.flowers} flowers`
              : ''}. Additional patterns may also be awarded.
          </p>
          <a href={`${base}/builder/?pattern=${c.id}`}>Explore this example →</a>
        </details>
        <div class="row">
          {#each tags(c.id) as tag}<button class="category" onclick={() => (category = tag)}
              >{tag}</button
            >{/each}
        </div>
      </article>{/each}
  </div>
  <section class="rules panel">
    <h2>Scoring is a compatible explanation.</h2>
    <p>
      Patterns have exclusions and grouping constraints. Full Flush excludes One Voided Suit and No
      Honors; Seven Shifted Pairs excludes Seven Pairs and Full Flush. A pair of chows cannot be
      reused without the permitted set-combination rules. The scorer selects a legal compatible
      grouping rather than adding every independently matching label.
    </p>
    <p>
      Self draw: each opponent pays the final score plus eight. Discard win: the discarder pays the
      final score plus eight; the other two pay eight. Flowers are included in payments but never
      satisfy the qualifying threshold.
    </p>
    <p>
      <a
        href="https://mahjongclublausanne.ch/wp-content/uploads/2024/03/Greenbook2021_Chinese-EN.pdf"
        >MCR reference edition: WMO second edition, December 2014</a
      >. The adopted scoring profile and interpretation notes are in the repository’s
      <a
        href="https://github.com/anicolao/celestialguardians/blob/main/celestial-guardians-implementation-spec.md"
        >implementation specification</a
      >.
    </p>
  </section>
  <section class="rules">
    <p class="eyebrow">The variant</p>
    <h2>Mystics and guardian rules.</h2>
    <p class="muted">
      Powers do not amplify other powers. Guardian restrictions remain binding. Defaults marked
      provisional in the design specification are implemented as prototype-v1.
    </p>
    {#each GUARDIANS as g}<details>
        <summary>{g.name} · {g.wind}</summary>{#each g.rules as [name, text]}<p>
            <strong>{name}.</strong>
            {text}
          </p>{/each}
      </details>{/each}
    <details>
      <summary>Twelve personal mystics</summary>{#each MYSTICS as [name, text]}<p>
          <strong>{name}.</strong>
          {text}
        </p>{/each}
    </details>
    <details>
      <summary>Provisional rulings and trusted tables</summary>
      <p>
        Any seat may claim a legal same-suit chow. Reclamation skips both normal draw and discard.
        Reweaving and Phoenix Rising cannot dismantle kongs and do not erase exposure history. Only
        Confluence’s second discard opens claims. Recovered own-turn winning acquisitions use
        self-draw payments. Illusion shifts one concealed numbered tile by one rank without wrapping
        or a fifth copy. Tied leaders share the match victory.
      </p>
      <p>
        Fixed inspections require enough distinct playable wall candidates. Inspected, unawarded
        flowers return to the tail; actual flowers acquired in ordinary draws reveal and receive
        tail replacements. Opening bonus draws award flowers normally. A mandatory replacement with
        no playable wall tile ends the hand. Equal exchanges alone cannot create a winning event.
      </p>
      <p>
        Browsers are trusted. Opponent hands and decisions are hidden in the interface, but seated
        players can inspect the full transcript and seed. Anonymous Firebase UID identifies the
        seat; a display name never reclaims another identity’s seat.
      </p>
    </details>
  </section>
</main>

<style>
  .intro {
    max-width: 850px;
  }
  .filters {
    display: flex;
    align-items: end;
    gap: 1rem;
    flex-wrap: wrap;
    margin: 2rem 0 1rem;
  }
  .filters label:first-child {
    flex: 1;
    min-width: 200px;
  }
  .filters > a {
    padding: 0.7rem 0;
  }
  .patterns {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 1rem;
  }
  .pattern {
    padding: 1.3rem;
    background: #153a32;
    border: 1px solid var(--line);
    border-radius: 8px;
  }
  .pattern > div:first-child {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 0.8rem;
  }
  .points {
    color: var(--gold);
    font-size: 1.5rem;
  }
  .points small {
    font-size: 0.8rem;
  }
  .chinese {
    color: var(--muted);
    font-family: serif;
  }
  .pattern h3 {
    margin-bottom: 0.4rem;
  }
  .pattern p {
    font-size: 0.85rem;
    color: var(--muted);
    min-height: 3rem;
  }
  .category {
    font-size: 0.7rem;
    background: #c0ca8f16;
    border: 1px solid var(--line);
    padding: 0.25rem 0.5rem;
    color: var(--gold);
  }
  .pattern details {
    margin: 0.7rem 0;
    font-size: 0.8rem;
  }
  .pattern details p {
    min-height: 0;
  }
  .pattern .tiles {
    --small-tile-width: 24px;
    gap: 1px;
    padding: 0.5rem 0;
  }
  .example-meld {
    display: inline-flex;
    border-bottom: 1px solid var(--gold);
    margin-right: 3px;
  }
  .rules {
    margin-top: 3rem;
  }
  .rules p {
    max-width: 900px;
  }
  .rules details p {
    font-size: 0.9rem;
    margin: 1rem 0;
  }
  @media (max-width: 900px) {
    .patterns {
      grid-template-columns: 1fr 1fr;
    }
  }
  @media (max-width: 550px) {
    .patterns {
      grid-template-columns: 1fr;
    }
    .filters {
      align-items: stretch;
      flex-direction: column;
    }
    .pattern p {
      min-height: 0;
    }
  }
</style>
