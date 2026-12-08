<script lang="ts">
  import { COSMETICS, type CosmeticId } from '../../shared/rules'

  let { id }: { id: CosmeticId } = $props()

  const piece = $derived(COSMETICS.find(c => c.id === id))
  const shape = $derived(piece?.shape)
  const color = $derived(piece?.color ?? '#999999')
  const dark = $derived(mix(color, '#000000', 0.3))
  const light = $derived(mix(color, '#ffffff', 0.55))

  function mix(a: string, b: string, t: number): string {
    const ch = (hex: string, i: number) => parseInt(hex.slice(1 + i * 2, 3 + i * 2), 16)
    return '#' + [0, 1, 2].map(i => Math.round(ch(a, i) * (1 - t) + ch(b, i) * t).toString(16).padStart(2, '0')).join('')
  }

  const neckCurve = 'M50 164 Q100 200 150 164'
  const onNeck = (t: number) => ({
    x: (1 - t) ** 2 * 50 + 2 * (1 - t) * t * 100 + t ** 2 * 150,
    y: (1 - t) ** 2 * 164 + 2 * (1 - t) * t * 200 + t ** 2 * 164,
  })
  const leiDots = Array.from({ length: 11 }, (_, i) => ({ ...onNeck(i / 10), i }))
  const leaves = Array.from({ length: 9 }, (_, i) => {
    const t = i / 8
    const x = (1 - t) ** 2 * 46 + 2 * (1 - t) * t * 100 + t ** 2 * 154
    const y = (1 - t) ** 2 * 70 + 2 * (1 - t) * t * 14 + t ** 2 * 70
    const angle = (Math.atan2(2 * (1 - t) * (14 - 70) + 2 * t * (70 - 14), 2 * (1 - t) * 54 + 2 * t * 54) * 180) / Math.PI
    return { x, y, angle: angle + (i % 2 ? 25 : -25) }
  })
  const vineLeaves = Array.from({ length: 9 }, (_, i) => {
    const t = (i + 1) / 10
    const angle = (Math.atan2(72 * (1 - 2 * t), 100) * 180) / Math.PI
    return { ...onNeck(t), angle: angle + (i % 2 ? 40 : -40) }
  })
  const star = (cx: number, cy: number, r: number) =>
    Array.from({ length: 10 }, (_, i) => {
      const a = (Math.PI / 5) * i - Math.PI / 2
      const d = i % 2 ? r * 0.45 : r
      return `${cx + d * Math.cos(a)},${cy + d * Math.sin(a)}`
    }).join(' ')
  const heart = (cx: number, cy: number) =>
    `M${cx} ${cy + 20} C${cx - 34} ${cy - 2} ${cx - 18} ${cy - 30} ${cx} ${cy - 12} C${cx + 18} ${cy - 30} ${cx + 34} ${cy - 2} ${cx} ${cy + 20} Z`
</script>

{#if shape === 'scarf'}
  <g stroke={color} stroke-linecap="round" fill="none">
    <path d="M122 180 Q132 194 126 208" stroke-width="15" />
    <path d={neckCurve} stroke-width="18" />
    <path d="M56 160 Q100 192 144 160 M56 168 Q100 200 144 168" stroke={light} stroke-width="1.6" />
  </g>
{:else if shape === 'bell'}
  <path d="M54 168 Q100 194 146 168" stroke={dark} stroke-width="7" stroke-linecap="round" fill="none" />
  <circle cx="100" cy="186" r="10" fill={color} stroke={dark} stroke-width="2" />
  <path d="M93 186 H107" stroke={dark} stroke-width="2" />
  <circle cx="100" cy="191" r="2" fill={dark} />
{:else if shape === 'snowpendant'}
  <path d="M54 168 Q100 194 146 168" stroke={color} stroke-width="6" stroke-linecap="round" fill="none" />
  <circle cx="100" cy="182" r="3" fill="none" stroke={dark} stroke-width="2" />
  <g stroke={color} stroke-width="3.5" stroke-linecap="round">
    {#each [0, 60, 120] as a}
      <path d="M100 179 V201" transform="rotate({a} 100 190)" />
    {/each}
  </g>
  <circle cx="100" cy="190" r="3.5" fill="#ffffff" stroke={dark} stroke-width="1.5" />
{:else if shape === 'vine'}
  <path d={neckCurve} stroke={dark} stroke-width="4" stroke-linecap="round" fill="none" />
  {#each vineLeaves as l}
    <ellipse cx={l.x} cy={l.y} rx="9" ry="4.5" fill={color} stroke={dark} stroke-width="1.5" transform="rotate({l.angle} {l.x} {l.y})" />
  {/each}
  <circle cx="100" cy="190" r="4" fill="#ff9ebf" />
{:else if shape === 'bandana'}
  <path d={neckCurve} stroke={color} stroke-width="10" stroke-linecap="round" fill="none" />
  <polygon points="70,176 130,176 100,210" fill={color} stroke={dark} stroke-width="2" stroke-linejoin="round" />
  {#each [[90, 184], [110, 184], [100, 196]] as [x, y]}
    <circle cx={x} cy={y} r="3" fill="#ffffff" />
  {/each}
{:else if shape === 'lei'}
  {#each leiDots as d}
    <circle cx={d.x} cy={d.y} r="7.5" fill={[color, light, '#ffffff'][d.i % 3]} stroke={dark} stroke-width="1.5" />
  {/each}
{:else if shape === 'bowtie'}
  <g fill={color} stroke={dark} stroke-width="2" stroke-linejoin="round">
    <polygon points="100,184 74,168 74,200" />
    <polygon points="100,184 126,168 126,200" />
    <circle cx="100" cy="184" r="7" />
  </g>
{:else if shape === 'necklace'}
  <path d="M54 168 Q100 196 146 168" stroke={dark} stroke-width="3" stroke-dasharray="2 4" stroke-linecap="round" fill="none" />
  <path d="M100 182 Q96 188 93 194 M100 182 Q104 188 107 194" stroke="#4a9a3a" stroke-width="2.5" fill="none" stroke-linecap="round" />
  <path d="M100 182 Q108 176 112 180" stroke="#4a9a3a" stroke-width="2" fill="#6cc05a" />
  <circle cx="92" cy="197" r="7" fill={color} stroke={dark} stroke-width="1.5" />
  <circle cx="108" cy="197" r="7" fill={color} stroke={dark} stroke-width="1.5" />
  <circle cx="90" cy="195" r="2" fill="#ffffff" opacity="0.8" />
  <circle cx="106" cy="195" r="2" fill="#ffffff" opacity="0.8" />
{:else if shape === 'sailorcollar'}
  <path d="M46 160 Q100 198 154 160 L146 186 Q100 216 54 186 Z" fill={color} stroke={dark} stroke-width="2" stroke-linejoin="round" />
  <path d="M54 172 Q100 206 146 172" stroke="#ffffff" stroke-width="3" fill="none" />
  <polygon points="100,192 90,206 110,206" fill="#ffffff" stroke={dark} stroke-width="1.5" stroke-linejoin="round" />
{:else if shape === 'cape'}
  <path d="M44 162 Q100 200 156 162 L172 204 Q100 226 28 204 Z" fill={color} stroke={dark} stroke-width="2" stroke-linejoin="round" />
  {#each [[62, 196, 5], [138, 196, 5], [80, 208, 3.5], [120, 208, 3.5]] as [x, y, r]}
    <polygon points={star(x, y, r)} fill="#ffd84a" />
  {/each}
  <circle cx="100" cy="186" r="7" fill="#ffd84a" stroke="#d49b00" stroke-width="2" />
{:else if shape === 'roundglasses'}
  <g stroke={color} stroke-width="4" fill="#ffffff" fill-opacity="0.15">
    <circle cx="72" cy="110" r="22" />
    <circle cx="128" cy="110" r="22" />
    <path d="M94 108 Q100 102 106 108" fill="none" />
  </g>
{:else if shape === 'goggles'}
  <path d="M30 108 H50 M150 108 H170" stroke={dark} stroke-width="9" stroke-linecap="round" />
  <g stroke={color} stroke-width="7" fill={light} fill-opacity="0.35">
    <rect x="48" y="88" width="48" height="42" rx="16" />
    <rect x="104" y="88" width="48" height="42" rx="16" />
  </g>
  <path d="M96 106 H104" stroke={dark} stroke-width="6" />
  <path d="M58 98 L66 92 M114 98 L122 92" stroke="#ffffff" stroke-width="3" stroke-linecap="round" />
{:else if shape === 'monocle'}
  <circle cx="128" cy="110" r="23" fill="#ffffff" fill-opacity="0.15" stroke={color} stroke-width="5" />
  <path d="M146 126 Q166 150 152 176" stroke={dark} stroke-width="2" stroke-dasharray="3 3" fill="none" />
{:else if shape === 'sunglasses'}
  <g fill={dark} fill-opacity="0.8" stroke={color} stroke-width="4">
    <rect x="48" y="94" width="48" height="34" rx="12" />
    <rect x="104" y="94" width="48" height="34" rx="12" />
  </g>
  <path d="M96 104 Q100 99 104 104" stroke={color} stroke-width="4" fill="none" />
  <path d="M56 104 L68 98 M112 104 L124 98" stroke="#ffffff" stroke-width="3" stroke-linecap="round" opacity="0.8" />
{:else if shape === 'starglasses'}
  <g fill={color} fill-opacity="0.9" stroke={dark} stroke-width="2.5" stroke-linejoin="round">
    <polygon points={star(72, 110, 26)} />
    <polygon points={star(128, 110, 26)} />
  </g>
{:else if shape === 'heartglasses'}
  <g fill={color} fill-opacity="0.75" stroke={dark} stroke-width="2.5" stroke-linejoin="round">
    <path d={heart(72, 108)} />
    <path d={heart(128, 108)} />
  </g>
  <path d="M94 104 Q100 98 106 104" stroke={dark} stroke-width="3" fill="none" />
{:else if shape === 'catglasses'}
  <g stroke={color} stroke-width="4" fill="#ffffff" fill-opacity="0.15">
    <ellipse cx="72" cy="112" rx="20" ry="16" />
    <ellipse cx="128" cy="112" rx="20" ry="16" />
    <path d="M92 108 Q100 103 108 108" fill="none" />
  </g>
  <g fill={color} stroke={dark} stroke-width="1.5" stroke-linejoin="round">
    <polygon points="54,104 42,88 64,97" />
    <polygon points="146,104 158,88 136,97" />
  </g>
{:else if shape === 'divemask'}
  <path d="M28 110 H44 M156 110 H172" stroke={dark} stroke-width="8" stroke-linecap="round" />
  <rect x="44" y="88" width="112" height="44" rx="18" fill={light} fill-opacity="0.35" stroke={color} stroke-width="6" />
  <path d="M100 90 V130" stroke={color} stroke-width="4" />
  <path d="M158 126 Q174 118 172 80 V62" stroke={color} stroke-width="6" stroke-linecap="round" fill="none" />
  <rect x="166" y="54" width="12" height="10" rx="3" fill={dark} />
  <path d="M54 98 L62 92 M110 98 L118 92" stroke="#ffffff" stroke-width="3" stroke-linecap="round" />
{:else if shape === 'moonglasses'}
  <g fill="none" stroke={color} stroke-width="2" opacity="0.7">
    <circle cx="72" cy="110" r="22" />
    <circle cx="128" cy="110" r="22" />
  </g>
  <g fill={color} stroke={dark} stroke-width="1.5" stroke-linejoin="round">
    <path d="M72 88 A22 22 0 0 0 72 132 A10 22 0 0 1 72 88 Z" />
    <path d="M128 88 A22 22 0 0 0 128 132 A10 22 0 0 1 128 88 Z" />
  </g>
  <path d="M94 108 Q100 102 106 108" stroke={color} stroke-width="3" fill="none" />
  <polygon points={star(100, 92, 6)} fill="#ffd84a" />
{:else if shape === 'visor'}
  <rect x="40" y="92" width="120" height="34" rx="17" fill={color} fill-opacity="0.55" stroke="#ffffff" stroke-width="3" />
  <path d="M52 102 H148" stroke="#ff9ebf" stroke-width="3" stroke-linecap="round" />
  <path d="M50 110 H150" stroke="#ffd84a" stroke-width="3" stroke-linecap="round" />
  <path d="M52 118 H148" stroke="#9fdcff" stroke-width="3" stroke-linecap="round" />
  <rect x="40" y="92" width="120" height="34" rx="17" fill="none" stroke={dark} stroke-width="1.5" />
{:else if shape === 'mask'}
  <path
    d="M36 110 Q36 92 60 92 H140 Q164 92 164 110 Q164 128 140 128 H60 Q36 128 36 110 Z M72 98 a12 12 0 1 0 0.01 0 Z M128 98 a12 12 0 1 0 0.01 0 Z"
    fill={color}
    fill-rule="evenodd"
  />
{:else if shape === 'flowerclip'}
  <g fill={color} stroke={dark} stroke-width="1.5">
    {#each [0, 72, 144, 216, 288] as a}
      <ellipse cx="140" cy="40" rx="8" ry="12" transform="rotate({a} 140 52)" />
    {/each}
  </g>
  <circle cx="140" cy="52" r="6" fill="#ffd84a" />
{:else if shape === 'beanie'}
  <path d="M40 72 Q100 6 160 72 Z" fill={color} />
  <rect x="36" y="62" width="128" height="18" rx="9" fill={dark} />
  <circle cx="100" cy="26" r="12" fill="#ffffff" stroke={light} stroke-width="2" />
{:else if shape === 'pumpkin'}
  <g fill={color} stroke={dark} stroke-width="2">
    <ellipse cx="80" cy="48" rx="20" ry="20" />
    <ellipse cx="120" cy="48" rx="20" ry="20" />
    <ellipse cx="100" cy="46" rx="22" ry="23" />
  </g>
  <rect x="96" y="14" width="8" height="12" rx="3" fill="#5a7a2a" />
  <path d="M104 20 Q116 12 122 20 Q112 26 104 22" fill="#6cc05a" />
{:else if shape === 'leafcrown'}
  {#each leaves as l}
    <ellipse cx={l.x} cy={l.y} rx="11" ry="5.5" fill={color} stroke={dark} stroke-width="1.5" transform="rotate({l.angle} {l.x} {l.y})" />
  {/each}
{:else if shape === 'bow'}
  <g fill={color} stroke={dark} stroke-width="2" stroke-linejoin="round">
    <polygon points="138,52 112,36 114,68" />
    <polygon points="138,52 164,36 162,68" />
    <circle cx="138" cy="52" r="8" />
  </g>
{:else if shape === 'beret'}
  <ellipse cx="92" cy="50" rx="54" ry="17" fill={color} stroke={dark} stroke-width="2" transform="rotate(-8 92 50)" />
  <rect x="88" y="26" width="7" height="10" rx="3" fill={dark} />
{:else if shape === 'sailorhat'}
  <path d="M58 64 Q100 14 142 64 Z" fill="#ffffff" stroke="#c9d4e6" stroke-width="2" />
  <rect x="52" y="56" width="96" height="12" rx="6" fill={color} />
  <circle cx="100" cy="36" r="5" fill={color} />
{:else if shape === 'starband'}
  <path d="M44 72 Q100 14 156 72" stroke={color} stroke-width="7" stroke-linecap="round" fill="none" />
  <polygon points={star(100, 40, 16)} fill="#ffd84a" stroke={color} stroke-width="2" stroke-linejoin="round" />
  <polygon points={star(72, 52, 8)} fill="#ffd84a" />
  <polygon points={star(128, 52, 8)} fill="#ffd84a" />
{:else if shape === 'unicorn'}
  <polygon points="88,50 112,50 100,0" fill="#ffffff" stroke={color} stroke-width="2.5" stroke-linejoin="round" />
  <path d="M91 40 L109 34 M94 28 L106 22 M96 16 L103 12" stroke={color} stroke-width="3" stroke-linecap="round" />
  <circle cx="80" cy="54" r="6" fill="#ff9ebf" />
  <circle cx="120" cy="54" r="6" fill="#9fdcff" />
{:else if shape === 'crown'}
  <polygon points="62,60 68,24 85,44 100,16 115,44 132,24 138,60" fill={color} stroke={dark} stroke-width="3" stroke-linejoin="round" />
  <circle cx="100" cy="48" r="5" fill="#e85c70" />
  <circle cx="80" cy="52" r="3.5" fill="#6fb3e8" />
  <circle cx="120" cy="52" r="3.5" fill="#6fb3e8" />
{:else if shape === 'wizard'}
  <polygon points="58,62 108,2 142,62" fill={color} stroke={dark} stroke-width="2" stroke-linejoin="round" />
  <ellipse cx="100" cy="62" rx="56" ry="10" fill={dark} />
  <polygon points={star(96, 36, 7)} fill="#ffd84a" />
  <polygon points={star(116, 22, 4.5)} fill="#ffd84a" />
{:else if shape === 'halo'}
  <ellipse cx="100" cy="12" rx="40" ry="9" fill="none" stroke={color} stroke-width="6" />
{/if}
