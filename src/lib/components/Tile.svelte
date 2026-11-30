<script lang="ts">
  import { base } from '$app/paths';
  import { face, tileName } from '../engine/tiles';
  let {
    tile = null,
    selected = false,
    disabled = false,
    onclick,
    small = false,
    label = '',
  }: {
    tile?: number | null;
    selected?: boolean;
    disabled?: boolean;
    onclick?: (tile: number) => void;
    small?: boolean;
    label?: string;
  } = $props();
  const xs = [28, 227, 419, 603, 786, 977, 1147, 1334, 1515],
    ys = [14, 209, 399, 581, 763];
  let f = $derived(tile === null ? -1 : face(tile));
  let cell = $derived(
    f < 0
      ? null
      : f < 9
        ? [2, f]
        : f < 18
          ? [0, f - 9]
          : f < 27
            ? [1, f - 18]
            : f < 34
              ? [3, f - 27]
              : f < 36
                ? [3, f - 27]
                : [4, f - 36],
  );
  let crop = $derived(
    cell
      ? { x: xs[cell[1]], y: ys[cell[0]], w: cell[1] === 0 ? 174 : 166, h: cell[0] < 2 ? 180 : 165 }
      : null,
  );
  let style = $derived(
    crop
      ? `background-image:url('${base}/art/tiles/mahjong-bakelite-atlas-v2.png');background-size:${(1685 / crop.w) * 100}% ${(934 / crop.h) * 100}%;background-position:${(crop.x / (1685 - crop.w)) * 100}% ${(crop.y / (934 - crop.h)) * 100}%`
      : '',
  );
</script>

{#if onclick && tile !== null}
  <button
    class="tile"
    class:small
    class:selected
    class:disabled
    {disabled}
    aria-label={label || `${tileName(tile)}, copy ${(tile % 4) + 1}`}
    aria-pressed={selected}
    onclick={() => onclick?.(tile!)}><span class="face" {style}></span></button
  >
{:else}
  <span
    class="tile"
    class:small
    class:back={tile === null}
    role="img"
    aria-label={tile === null ? 'Concealed tile' : tileName(tile)}
    ><span class="face" {style}
      >{#if tile === null}<span class="back-mark">天</span>{/if}</span
    ></span
  >
{/if}

<style>
  .tile {
    display: inline-block;
    position: relative;
    flex: none;
    width: var(--tile-width, 56px);
    aspect-ratio: 0.94;
    vertical-align: middle;
    border: 0;
    padding: 0;
    border-radius: 10%;
    background: transparent;
    filter: drop-shadow(0 3px 2px #0005);
    transition:
      transform 0.14s ease,
      filter 0.14s ease;
  }
  .face {
    display: block;
    width: 100%;
    height: 100%;
    border-radius: 10%;
    background-repeat: no-repeat;
  }
  .tile.small {
    width: var(--small-tile-width, 34px);
  }
  button.tile {
    cursor: pointer;
    touch-action: manipulation;
  }
  button.tile:hover:not(:disabled) {
    transform: translateY(-5px);
  }
  button.tile:focus-visible {
    outline: 3px solid #f8d58a;
    outline-offset: 3px;
  }
  .tile.selected {
    transform: translateY(-10px);
    filter: drop-shadow(0 0 5px #e8c777);
  }
  .tile.disabled {
    opacity: 0.45;
    cursor: default;
  }
  .back .face {
    background: linear-gradient(135deg, #f9f0d9, #d4c59e);
    border: 2px solid #e7d6b5;
    box-shadow:
      inset 0 0 0 5px #1f6055,
      inset 0 0 0 7px #c6b17f;
  }
  .back-mark {
    display: grid;
    place-items: center;
    height: 100%;
    color: #1e5149;
    font-size: 1.1rem;
  }
  @media (prefers-reduced-motion: reduce) {
    .tile {
      transition: none;
    }
  }
</style>
