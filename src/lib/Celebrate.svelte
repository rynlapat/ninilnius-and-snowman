<script lang="ts">
  import { untrack } from 'svelte'
  import { CAT_NAMES, COSMETICS, STAGES, stagePieces, type Cat as CatKind } from '../../shared/rules'
  import Cat from './Cat.svelte'
  import { SEEN_KEY as KEY, queue, type Seen, type Show } from './celebrate'
  import type { GameClient } from './game.svelte'

  let { game }: { game: GameClient } = $props()

  const TOAST_MS = 2500
  const OVERLAY_MS = 5000
  const confetti = Array.from({ length: 36 }, (_, i) => ({
    left: (i * 37) % 100,
    delay: ((i * 13) % 20) / 10,
    duration: 2.2 + ((i * 7) % 10) / 10,
    round: i % 3 === 0,
  }))

  let current = $state<Show | null>(null)
  let button = $state<HTMLButtonElement>()
  let seen = load()
  let queued: Seen = seen ? { cosmetics: [...seen.cosmetics], stages: [...seen.stages] } : { cosmetics: [], stages: [] }
  const shows: Show[] = []
  let timer: ReturnType<typeof setTimeout> | undefined

  const s = $derived(game.state!)
  const other = $derived<CatKind>(s.cat === 'black' ? 'white' : 'black')
  const item = $derived.by(() => {
    const show = current
    return show?.kind === 'item' ? COSMETICS.find(c => c.id === show.id) : undefined
  })
  const stage = $derived.by(() => {
    const show = current
    return show?.kind === 'stage' ? STAGES[show.n - 1] : undefined
  })
  const stageOutfit = $derived(stage ? Object.fromEntries(stagePieces(stage.n).map(c => [c.slot, c.id])) : {})

  function load(): Seen | null {
    try {
      const v = JSON.parse(localStorage.getItem(KEY) ?? 'null')
      return v && Array.isArray(v.cosmetics) && Array.isArray(v.stages) ? v : null
    } catch {
      return null
    }
  }

  function save(v: Seen) {
    localStorage.setItem(KEY, JSON.stringify(v))
  }

  $effect(() => {
    const cosmetics = game.state?.cosmetics
    if (!cosmetics) return
    const found = queue(cosmetics, queued)
    untrack(() => {
      queued = {
        cosmetics: [...queued.cosmetics, ...found.flatMap(f => (f.kind === 'item' ? [f.id] : []))],
        stages: [...queued.stages, ...found.flatMap(f => (f.kind === 'stage' ? [f.n] : []))],
      }
      if (!seen) {
        seen = { cosmetics: [...queued.cosmetics], stages: [...queued.stages] }
        save(seen)
        return
      }
      if (found.length === 0) return
      shows.push(...found)
      pump()
    })
  })

  $effect(() => {
    if (current?.kind !== 'stage' || !button) return
    const before = document.activeElement as HTMLElement | null
    const dialog = button.closest('.overlay')
    const behind = [...(dialog?.parentElement?.children ?? [])].filter((el): el is HTMLElement => el !== dialog && el instanceof HTMLElement)
    for (const el of behind) el.inert = true
    button.focus()
    return () => {
      for (const el of behind) el.inert = false
      before?.focus()
    }
  })

  function trap(e: KeyboardEvent) {
    if (current?.kind !== 'stage' || e.key !== 'Tab') return
    e.preventDefault()
    button?.focus()
  }

  $effect(() => () => clearTimeout(timer))

  function pump() {
    if (current || !seen) return
    const next = shows.shift()
    if (!next) return
    current = next
    if (next.kind === 'item') seen.cosmetics.push(next.id)
    else seen.stages.push(next.n)
    save(seen)
    timer = setTimeout(dismiss, next.kind === 'item' ? TOAST_MS : OVERLAY_MS)
  }

  function dismiss() {
    clearTimeout(timer)
    current = null
    pump()
  }
</script>

<svelte:window onkeydown={trap} />

{#if item}
  <div class="toast" role="status">
    <Cat kind={s.cat} outfit={{ [item.slot]: item.id }} size={56} />
    <span>ได้{item.name}แล้ว!</span>
  </div>
{:else if stage}
  <div
    class="overlay"
    role="dialog"
    tabindex="-1"
    aria-modal="true"
    aria-labelledby="celebrate-title"
    style="--accent: {stage.accent}"
    onclick={dismiss}
    onkeydown={e => e.key === 'Escape' && dismiss()}
  >
    <div class="confetti" aria-hidden="true">
      {#each confetti as c, i (i)}
        <span class:round={c.round} style="left: {c.left}%; animation-delay: {c.delay}s; animation-duration: {c.duration}s"></span>
      {/each}
    </div>
    <div class="card">
      <h2 id="celebrate-title">ผ่านด่าน {stage.n}! 🎉</h2>
      <p>ได้ครบ{stage.name}แล้ว</p>
      <div class="cats">
        {#if stage.n === 1}
          <span class="bounce late"><Cat kind={other} outfit={stageOutfit} size={120} /></span>
        {/if}
        <span class="bounce"><Cat kind={s.cat} outfit={stageOutfit} size={170} /></span>
      </div>
      {#if stage.n === 1}
        <p class="helper">{CAT_NAMES[other]} มาช่วยแล้ว! รายได้อัตโนมัติ x1.5</p>
      {/if}
      <button bind:this={button} onclick={dismiss}>ไปต่อ</button>
    </div>
  </div>
{/if}

<style>
  .toast {
    position: fixed; top: 16px; left: 50%; transform: translateX(-50%); z-index: 20;
    display: flex; align-items: center; gap: 10px; padding: 6px 16px 6px 8px;
    background: #fff8dc; border-radius: 18px; box-shadow: 0 6px 20px #8e6bd833; font-weight: 700; white-space: nowrap;
    animation: drop .3s ease-out;
  }
  @keyframes drop { from { transform: translate(-50%, -20px); opacity: 0; } }
  .overlay {
    position: fixed; inset: 0; z-index: 30; display: grid; place-items: center; padding: 20px;
    background: color-mix(in srgb, var(--accent) 35%, #ffffffcc); backdrop-filter: blur(4px); overflow: hidden;
  }
  .card {
    position: relative; display: grid; justify-items: center; gap: 6px; text-align: center;
    background: #fff; border-radius: 28px; padding: 24px 28px; box-shadow: 0 12px 40px #0002; max-width: 360px; width: 100%;
  }
  h2 { margin: 0; font-size: 1.8rem; color: color-mix(in srgb, var(--accent) 55%, #000); }
  p { margin: 0; font-weight: 600; }
  .helper { background: #fff8dc; border-radius: 12px; padding: 6px 10px; }
  .cats { display: flex; align-items: flex-end; justify-content: center; margin: 8px 0; }
  .cats .late { margin-right: -30px; animation-delay: .2s; }
  .bounce { display: block; animation: bounce 1s ease-in-out infinite; transform-origin: 50% 100%; }
  @keyframes bounce {
    0%, 100% { transform: translateY(0) scale(1, 1); }
    15% { transform: translateY(0) scale(1.1, .9); }
    45% { transform: translateY(-18px) scale(.95, 1.06); }
  }
  button { border: 0; border-radius: 16px; padding: 12px 36px; background: color-mix(in srgb, var(--accent) 55%, #000); color: #fff; font-weight: 800; font-size: 1.1rem; cursor: pointer; min-height: 44px; }
  .confetti span {
    position: absolute; top: -20px; width: 10px; height: 14px; background: var(--accent); border-radius: 2px;
    animation: confetti linear infinite;
  }
  .confetti span:nth-child(even) { background: color-mix(in srgb, var(--accent) 50%, #fff); }
  .confetti span.round { border-radius: 50%; width: 10px; height: 10px; }
  @keyframes confetti { to { transform: translateY(110vh) rotate(540deg); } }
  @media (max-height: 500px), (max-width: 359px) {
    .overlay { padding: 8px; }
    .card { padding: 12px 20px; gap: 2px; }
    h2 { font-size: 1.4rem; }
    .cats { margin: 2px 0; }
    .cats :global(svg) { height: 120px; width: auto; }
    .cats .late :global(svg) { height: 86px; }
  }
  @media (prefers-reduced-motion: reduce) {
    .bounce, .confetti span, .toast { animation: none; }
  }
</style>
