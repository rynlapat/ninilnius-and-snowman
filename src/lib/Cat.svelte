<script lang="ts">
  import type { Cat, Slot } from '../../shared/rules'
  import type { Outfit } from '../../shared/sim'
  import Cosmetic from './Cosmetic.svelte'

  let { kind, outfit = {}, blink = false, size = 200 }: { kind: Cat; outfit?: Outfit; blink?: boolean; size?: number } = $props()

  const look = $derived(
    kind === 'black'
      ? { fur: '#1f1a26', edge: '#1f1a26', eye: '#f5d44d', pupil: '#000000', line: '#d1c7e6', edgeWidth: 0 }
      : { fur: '#ffffff', edge: '#bfcae1', eye: '#78bcf0', pupil: '#283250', line: '#8c96b6', edgeWidth: 3 },
  )
  const pink = '#ff9ebf'
  const order: Slot[] = ['neck', 'face', 'head']
</script>

<svg viewBox="0 0 200 215" width={size} height={size * 1.075} aria-hidden="true">
  <path d="M140 190 C200 185 160 130 178 92" fill="none" stroke={look.edge} stroke-width={14 + look.edgeWidth * 2} stroke-linecap="round" />
  <path d="M140 190 C200 185 160 130 178 92" fill="none" stroke={look.fur} stroke-width="14" stroke-linecap="round" />
  <g fill={look.fur} stroke={look.edge} stroke-width={look.edgeWidth}>
    <ellipse cx="100" cy="180" rx="56" ry="32" />
    <ellipse cx="76" cy="204" rx="15" ry="10" />
    <ellipse cx="124" cy="204" rx="15" ry="10" />
  </g>
  <g fill={look.fur} stroke={look.edge} stroke-width={8 + look.edgeWidth} stroke-linejoin="round">
    <polygon points="42,80 52,20 94,48" />
    <polygon points="158,80 148,20 106,48" />
  </g>
  <g fill={look.fur} stroke-linejoin="round">
    <polygon points="42,80 52,20 94,48" stroke={look.fur} stroke-width="8" />
    <polygon points="158,80 148,20 106,48" stroke={look.fur} stroke-width="8" />
  </g>
  <polygon points="54,66 58,36 82,52" fill={pink} />
  <polygon points="146,66 142,36 118,52" fill={pink} />
  <ellipse cx="100" cy="112" rx="72" ry="68" fill={look.fur} stroke={look.edge} stroke-width={look.edgeWidth} />
  {#each [72, 128] as x}
    {#if blink}
      <path d="M{x - 14} 112 Q{x} 124 {x + 14} 112" fill="none" stroke={look.line} stroke-width="4" stroke-linecap="round" />
    {:else}
      <ellipse cx={x} cy="110" rx="17" ry="20" fill={look.eye} />
      <ellipse cx={x} cy="112" rx="8" ry="14" fill={look.pupil} />
      <circle cx={x - 5} cy="102" r="5" fill="#fff" />
      <circle cx={x + 5} cy="118" r="2.2" fill="#fff" />
    {/if}
  {/each}
  <ellipse cx="56" cy="138" rx="11" ry="7" fill={pink} opacity="0.55" />
  <ellipse cx="144" cy="138" rx="11" ry="7" fill={pink} opacity="0.55" />
  <polygon points="94,130 106,130 100,137" fill={pink} />
  <path d="M100 137 Q96 146 90 142 M100 137 Q104 146 110 142" fill="none" stroke={look.line} stroke-width="2.5" stroke-linecap="round" />
  <path d="M62 134 L20 126 M62 142 L22 146 M138 134 L180 126 M138 142 L178 146" stroke={look.line} stroke-width="2" stroke-linecap="round" opacity="0.8" />
  {#each order as slot}
    {#if outfit[slot]}<Cosmetic id={outfit[slot]} />{/if}
  {/each}
</svg>
