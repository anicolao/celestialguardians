<script lang="ts">
  import { base } from '$app/paths';
  import Tile from '$lib/components/Tile.svelte';
  import { GUARDIANS } from '$lib/variant/catalogue';
</script>

<main id="main">
  <section class="hero">
    <div>
      <p class="eyebrow">A supernatural game of Mahjong</p>
      <h1>Four hands.<br />A different <em>sky.</em></h1>
      <p class="intro">
        Gather four friends beneath the celestial guardians. Build your hand, choose your mystic,
        and turn opportunity into a little magic.
      </p>
      <div class="actions">
        <a class="button" href={`${base}/play/`}>Take your seat</a><a
          class="secondary-link"
          href={`${base}/reference/`}>Discover the scoring →</a
        >
      </div>
      <p class="small muted">4 players · 12 mystics · 16 guardian rules</p>
    </div>
    <div class="tile-study" aria-label="Classic ivory bakelite Mahjong tiles">
      <div class="orbit one"></div>
      <div class="orbit two"></div>
      <div class="study-title">天<br />地</div>
      <div class="fan">
        <div><Tile tile={0} /></div>
        <div><Tile tile={40} /></div>
        <div><Tile tile={72} /></div>
        <div><Tile tile={124} /></div>
        <div><Tile tile={112} /></div>
      </div>
      <span class="study-note">The familiar, made extraordinary.</span>
    </div>
  </section>
  <section class="guardians">
    <p class="eyebrow">The four guardians</p>
    <h2>The seasons turn. The rules change.</h2>
    <div class="guardian-grid">
      {#each GUARDIANS as g, i}<article>
          <span class="guardian-symbol" style={`color:${g.color}`}>{g.chinese}</span>
          <p class="eyebrow">0{i + 1} / {g.wind} / {g.element}</p>
          <h3>{g.name}</h3>
          <p class="muted">
            {[
              'Growth, abundance, and new opportunities.',
              'Renewal, exchange, and transformation.',
              'Decisive claims and open competition.',
              'Patience, preservation, and concealment.',
            ][i]}
          </p>
        </article>{/each}
    </div>
  </section>
  <section class="explain panel">
    <div>
      <p class="eyebrow">A richer table, a shorter match</p>
      <h2>Real Mahjong.<br />A personal touch of magic.</h2>
    </div>
    <div>
      <p>
        Play all 81 International Mahjong scoring patterns across exactly four hands. Each guardian
        sets one shared rule; each player chooses a mystic with a power of their own.
      </p>
      <p class="muted">
        A shared discard pool, automatic scoring, and a visual reference keep your attention on the
        hand in front of you.
      </p>
      <a href={`${base}/play/`}>Play with friends or practice →</a>
    </div>
  </section>
  <p class="trust muted">
    Designed for friends who trust one another. Anonymous sign-in; the table transcript is
    inspectable by seated players. Prototype rules are identified in the game reference.
  </p>
</main>

<style>
  .hero {
    display: grid;
    grid-template-columns: 1fr 1fr;
    align-items: center;
    min-height: 600px;
    gap: 2rem;
    padding: 2rem 0 4rem;
  }
  .hero h1 {
    margin: 1rem 0 1.5rem;
  }
  .hero h1 em {
    color: var(--gold);
    font-weight: 500;
  }
  .intro {
    max-width: 440px;
    color: #c3d1c2;
    font-size: 1.05rem;
  }
  .button {
    display: inline-block;
    background: var(--gold);
    color: #17382f;
    padding: 0.9rem 1.4rem;
    text-decoration: none;
    border-radius: 5px;
  }
  .secondary-link {
    padding: 0.9rem 0;
    text-decoration: none;
  }
  .small {
    font-size: 0.78rem;
    margin-top: 1.5rem;
  }
  .tile-study {
    height: 440px;
    position: relative;
    display: grid;
    place-items: center;
    --tile-width: 92px;
  }
  .orbit {
    position: absolute;
    border: 1px solid #c6be812e;
    border-radius: 50%;
    width: 380px;
    height: 380px;
  }
  .orbit.two {
    width: 310px;
    height: 310px;
    border-style: dashed;
  }
  .study-title {
    font-family: serif;
    font-size: 7rem;
    line-height: 1.1;
    color: #a3bc9026;
    text-align: center;
    transform: translateY(-42px);
  }
  .fan {
    position: absolute;
    display: flex;
    bottom: 80px;
    gap: 8px;
    transform: rotate(-8deg);
  }
  .fan > div:nth-child(1) {
    transform: rotate(-13deg) translateY(20px);
  }
  .fan > div:nth-child(2) {
    transform: rotate(-7deg) translateY(3px);
  }
  .fan > div:nth-child(4) {
    transform: rotate(7deg) translateY(3px);
  }
  .fan > div:nth-child(5) {
    transform: rotate(13deg) translateY(20px);
  }
  .study-note {
    position: absolute;
    bottom: 10px;
    font-family: var(--serif);
    font-style: italic;
    color: var(--gold);
    font-size: 1.1rem;
  }
  .guardians {
    border-top: 1px solid var(--line);
    padding: 2.5rem 0;
  }
  .guardian-grid {
    display: grid;
    grid-template-columns: repeat(4, 1fr);
    gap: 2rem;
  }
  .guardian-grid article {
    padding-top: 1rem;
  }
  .guardian-symbol {
    font-family: serif;
    font-size: 2.5rem;
    display: block;
    margin-bottom: 1.5rem;
  }
  .guardian-grid p {
    font-size: 0.85rem;
  }
  .explain {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 3rem;
    margin-top: 1rem;
    padding: 2.5rem;
  }
  .explain h2 {
    font-size: 2.7rem;
  }
  .trust {
    max-width: 800px;
    font-size: 0.8rem;
    margin-top: 2rem;
  }
  @media (max-width: 850px) {
    .hero {
      grid-template-columns: 1fr;
      gap: 0;
      padding-top: 1rem;
    }
    .tile-study {
      height: 350px;
      --tile-width: 70px;
    }
    .orbit {
      width: 300px;
      height: 300px;
    }
    .orbit.two {
      width: 240px;
      height: 240px;
    }
    .fan {
      bottom: 65px;
      gap: 3px;
    }
    .guardian-grid {
      grid-template-columns: 1fr 1fr;
      gap: 1rem;
    }
    .explain {
      grid-template-columns: 1fr;
      gap: 0;
      padding: 1.5rem;
    }
  }
</style>
