<script lang="ts">
  import type { CosmeticId } from '../../shared/rules'

  let { id }: { id: CosmeticId } = $props()

  const neckCurve = 'M50 164 Q100 200 150 164'
  const leiDots = Array.from({ length: 11 }, (_, i) => {
    const t = i / 10
    const x = (1 - t) ** 2 * 50 + 2 * (1 - t) * t * 100 + t ** 2 * 150
    const y = (1 - t) ** 2 * 164 + 2 * (1 - t) * t * 200 + t ** 2 * 164
    return { x, y, color: ['#ff8fb8', '#ffd84a', '#ffffff'][i % 3] }
  })
  const star = (cx: number, cy: number, r: number) =>
    Array.from({ length: 10 }, (_, i) => {
      const a = (Math.PI / 5) * i - Math.PI / 2
      const d = i % 2 ? r * 0.45 : r
      return `${cx + d * Math.cos(a)},${cy + d * Math.sin(a)}`
    }).join(' ')
</script>

{#if id === 'scarf'}
  <g stroke="#e85c70" stroke-linecap="round" fill="none">
    <path d="M122 180 Q132 194 126 208" stroke-width="15" />
    <path d={neckCurve} stroke-width="18" />
    <path d="M56 160 Q100 192 144 160 M56 168 Q100 200 144 168" stroke="#fac9d1" stroke-width="1.6" />
  </g>
{:else if id === 'bell'}
  <path d="M54 168 Q100 194 146 168" stroke="#8e6bd8" stroke-width="7" stroke-linecap="round" fill="none" />
  <circle cx="100" cy="186" r="10" fill="#f4c542" stroke="#d49b00" stroke-width="2" />
  <path d="M93 186 H107" stroke="#a87700" stroke-width="2" />
  <circle cx="100" cy="191" r="2" fill="#a87700" />
{:else if id === 'flower'}
  {#each leiDots as d}
    <circle cx={d.x} cy={d.y} r="7.5" fill={d.color} stroke="#e7a6c2" stroke-width="1.5" />
  {/each}
{:else if id === 'glasses'}
  <g stroke="#b9a3ec" stroke-width="4" fill="#ffffff" fill-opacity="0.15">
    <circle cx="72" cy="110" r="22" />
    <circle cx="128" cy="110" r="22" />
    <path d="M94 108 Q100 102 106 108" fill="none" />
  </g>
{:else if id === 'star'}
  <g fill="#ffcf3f" fill-opacity="0.9" stroke="#e0a800" stroke-width="2.5" stroke-linejoin="round">
    <polygon points={star(72, 110, 26)} />
    <polygon points={star(128, 110, 26)} />
  </g>
{:else if id === 'mask'}
  <path
    d="M36 110 Q36 92 60 92 H140 Q164 92 164 110 Q164 128 140 128 H60 Q36 128 36 110 Z M72 98 a12 12 0 1 0 0.01 0 Z M128 98 a12 12 0 1 0 0.01 0 Z"
    fill="#6c4bb8"
    fill-rule="evenodd"
  />
{:else if id === 'beanie'}
  <path d="M40 72 Q100 6 160 72 Z" fill="#6fb3e8" />
  <rect x="36" y="62" width="128" height="18" rx="9" fill="#4a90c8" />
  <circle cx="100" cy="26" r="12" fill="#ffffff" stroke="#cfe3f5" stroke-width="2" />
{:else if id === 'ribbon'}
  <g fill="#ff7aa8" stroke="#e05587" stroke-width="2" stroke-linejoin="round">
    <polygon points="138,52 112,36 114,68" />
    <polygon points="138,52 164,36 162,68" />
    <circle cx="138" cy="52" r="8" />
  </g>
{:else if id === 'crown'}
  <polygon points="62,60 68,24 85,44 100,16 115,44 132,24 138,60" fill="#f4c542" stroke="#d49b00" stroke-width="3" stroke-linejoin="round" />
  <circle cx="100" cy="48" r="5" fill="#e85c70" />
  <circle cx="80" cy="52" r="3.5" fill="#6fb3e8" />
  <circle cx="120" cy="52" r="3.5" fill="#6fb3e8" />
{:else if id === 'wizard'}
  <polygon points="58,62 108,2 142,62" fill="#5b3fa0" stroke="#4a3285" stroke-width="2" stroke-linejoin="round" />
  <ellipse cx="100" cy="62" rx="56" ry="10" fill="#4a3285" />
  <polygon points={star(96, 36, 7)} fill="#ffd84a" />
  <polygon points={star(116, 22, 4.5)} fill="#ffd84a" />
{:else if id === 'halo'}
  <ellipse cx="100" cy="12" rx="40" ry="9" fill="none" stroke="#ffd84a" stroke-width="6" />
{/if}
