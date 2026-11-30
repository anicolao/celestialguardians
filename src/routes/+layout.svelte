<script lang="ts">
  import { base } from '$app/paths';
  import { onMount } from 'svelte';
  let hydrated = $state(false);
  onMount(() => {
    hydrated = true;
  });
  import '@fontsource/atkinson-hyperlegible/400.css';
  import '@fontsource/atkinson-hyperlegible/700.css';
  import '@fontsource/cormorant-garamond/500.css';
  import '@fontsource/cormorant-garamond/600.css';
  import '../app.css';
  let { children } = $props();
</script>

<svelte:head
  ><title>Celestial Guardians</title><meta
    name="description"
    content="Four hands beneath changing skies. A supernatural variation of International Mahjong for four friends."
  /></svelte:head
>
<a class="skip" href="#main">Skip to content</a>
<header class="site-header">
  <a class="wordmark" href={`${base}/`}>Celestial <span>Guardians</span></a>
  <nav aria-label="Main">
    <a href={`${base}/play/`}>Play</a><a href={`${base}/reference/`}>Scoring</a><a
      href={`${base}/builder/`}>Hand builder</a
    ><a href={`${base}/gallery/`}>Tiles</a>
  </nav>
</header>
<div style="display: contents" inert={!hydrated} data-testid="app-content" data-hydrated={hydrated}>
  {@render children()}
</div>
<footer>
  <span>Four hands. A different sky.</span><a href="https://github.com/anicolao/celestialguardians"
    >Source · GPLv3</a
  >
</footer>
