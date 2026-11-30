<script lang="ts">
  import Tile from '$lib/components/Tile.svelte';
  import { faceName } from '$lib/engine/tiles';
  const sections = [
    ['Characters', 0, 9],
    ['Circles', 9, 18],
    ['Bamboo', 18, 27],
    ['Winds and dragons', 27, 34],
    ['Flowers and seasons', 34, 42],
  ] as const;
</script>

<main id="main">
  <p class="eyebrow">The tile collection</p>
  <h1>Ivory, ink & light.</h1>
  <p class="muted">
    42 faces. 144 physical tiles. An initial glossy bakelite study, with semantic labels independent
    of the artwork.
  </p>
  {#each sections as [title, start, end]}<section>
      <h2>{title}</h2>
      <div class="gallery">
        {#each Array.from({ length: end - start }, (_, i) => i + start) as f}<figure>
            <Tile tile={f < 34 ? f * 4 : f + 102} />
            <figcaption>{faceName(f)}</figcaption>
          </figure>{/each}
      </div>
    </section>{/each}
  <p class="muted">
    Art direction is provisional. All tile names remain available to assistive technology.
  </p>
</main>

<style>
  .gallery {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(85px, 1fr));
    gap: 0.8rem;
    --tile-width: 76px;
  }
  section {
    padding: 2rem 0;
    border-top: 1px solid var(--line);
  }
  figure {
    margin: 0;
    text-align: center;
  }
  figcaption {
    font-size: 0.78rem;
    color: var(--muted);
    margin-top: 0.6rem;
  }
</style>
