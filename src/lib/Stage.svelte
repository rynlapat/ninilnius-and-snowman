<script lang="ts">
  import { untrack } from 'svelte'
  import { CAT_NAMES, STAGES, currency, fmt, nextPiece, perSec, perTap, stageOf, stagePieces, type Cat as CatKind } from '../../shared/rules'
  import { goldenVisible, type Who } from '../../shared/sim'
  import Cat from './Cat.svelte'
  import type { GameClient } from './game.svelte'

  let { game }: { game: GameClient } = $props()

  const BOUNCE: Keyframe[] = [
    { transform: 'scale(1, 1)' },
    { transform: 'scale(1.18, 0.8)', offset: 0.1 },
    { transform: 'translateY(-22px) scale(0.9, 1.12)', offset: 0.3 },
    { transform: 'scale(1.05, 0.96)', offset: 0.55 },
    { transform: 'scale(0.98, 1.02)', offset: 0.75 },
    { transform: 'scale(1, 1)' },
  ]

  let now = $state(Date.now())
  let blink = $state(false)
  let pops = $state<{ id: number; x: number; y: number; text: string }[]>([])
  let entering = $state(false)
  let hadSecond = untrack(() => game.state?.secondCat ?? false)
  let stage: HTMLElement
  let popId = 0
  let pointed = false
  let resting = $state(false)
  let restTimer: ReturnType<typeof setTimeout> | undefined
  const still = matchMedia('(prefers-reduced-motion: reduce)')

  const s = $derived(game.state!)
  const icon = $derived(currency(s.cat))
  const other = $derived<CatKind>(s.cat === 'black' ? 'white' : 'black')
  const kinds = $derived<Record<Who, CatKind>>({ main: s.cat, second: other })
  const order = $derived<Who[]>(s.secondCat ? (s.front === 'main' ? ['second', 'main'] : ['main', 'second']) : ['main'])
  const boostLeft = $derived(Math.max(0, Math.ceil((s.boostUntil - now) / 1000)))
  const golden = $derived(goldenVisible(s, now))
  const stageN = $derived(stageOf(s.cosmetics))
  const stageInfo = $derived(STAGES[stageN - 1])
  const next = $derived(nextPiece(s.cosmetics))

  $effect(() => {
    let frame = requestAnimationFrame(function loop() {
      now = game.serverNow()
      frame = requestAnimationFrame(loop)
    })
    return () => cancelAnimationFrame(frame)
  })

  $effect(() => {
    let timer: ReturnType<typeof setTimeout>
    const schedule = () => {
      timer = setTimeout(() => {
        blink = true
        timer = setTimeout(() => {
          blink = false
          schedule()
        }, 150)
      }, 2500 + Math.random() * 2000)
    }
    schedule()
    return () => clearTimeout(timer)
  })

  $effect(() => () => clearTimeout(restTimer))

  $effect(() => {
    if (!s.secondCat || hadSecond) return
    hadSecond = true
    entering = true
  })

  const rate = (n: number) => (n < 100 && !Number.isInteger(n) ? n.toFixed(1) : fmt(n))

  function tapAt(el: HTMLElement, x: number, y: number) {
    const gained = game.tap()
    if (!still.matches) el.animate(BOUNCE, { duration: 650, easing: 'ease-out' })
    clearTimeout(restTimer)
    resting = gained <= 0
    if (resting) {
      restTimer = setTimeout(() => (resting = false), 3000)
      return
    }
    const box = stage.getBoundingClientRect()
    const id = ++popId
    pops.push({ id, x: x - box.left, y: y - box.top, text: `+${fmt(gained)} ${icon}` })
    setTimeout(() => (pops = pops.filter(p => p.id !== id)), 900)
  }

  function pointer(e: PointerEvent) {
    tapAt(e.currentTarget as HTMLElement, e.clientX, e.clientY)
  }

  function keyboardClick(e: MouseEvent) {
    if (e.detail !== 0) return
    const el = e.currentTarget as HTMLElement
    const r = el.getBoundingClientRect()
    tapAt(el, r.left + r.width / 2, r.top + r.height / 3)
  }

  function windowKey(e: KeyboardEvent) {
    if (e.key === 'Tab') pointed = false
    if (e.code !== 'Space' || e.repeat) return
    const target = e.target as HTMLElement
    if (target.closest('input, textarea, select, [role=dialog]')) return
    if (target.closest('button') && !pointed) return
    e.preventDefault()
    const el = stage.querySelector<HTMLElement>('.cat.front')
    if (el) {
      const r = el.getBoundingClientRect()
      tapAt(el, r.left + r.width / 2, r.top + r.height / 3)
    }
  }
</script>

<svelte:window onkeydown={windowKey} onpointerdown={() => (pointed = true)} />

<section class="stage" bind:this={stage}>
  <header>
    <div class="balance">{icon} {fmt(s.balance)}</div>
    <div class="rates">แตะละ {fmt(perTap(s.owned))} · {rate(perSec(s.owned, s.secondCat))} ต่อวินาที</div>
    <div class="stagebar">
      {#if stageInfo}
        <div class="stagename">
          ด่าน {stageInfo.n} · {stageInfo.name}
          <span class="dots" aria-label="ได้แล้ว {stagePieces(stageInfo.n).filter(c => s.cosmetics.includes(c.id)).length} จาก 3 ชิ้น">
            {#each stagePieces(stageInfo.n) as c (c.id)}<span class="dot" class:on={s.cosmetics.includes(c.id)}></span>{/each}
          </span>
        </div>
        {#if next}<div class="next">ชิ้นต่อไป: {next.name} ที่ {icon} {fmt(next.at ?? 0)}</div>{/if}
      {:else}
        <div class="stagename">ผ่านครบทุกด่านแล้ว! 🏆</div>
      {/if}
    </div>
  </header>

  {#if game.status === 'offline'}
    <p class="banner">กำลังรอเชื่อมต่อ… คะแนนจะส่งเมื่อกลับมาออนไลน์</p>
  {:else if game.status === 'capped'}
    <p class="banner">วันนี้แตะครบโควตาแล้ว พรุ่งนี้มาใหม่นะ</p>
  {:else if resting}
    <p class="banner">แตะเยอะมากแล้ว พักนิ้วสักครู่นะ</p>
  {/if}

  <div class="scene">
    {#if boostLeft > 0}<div class="boost">x7 · {boostLeft}</div>{/if}
    <div class="cats">
      {#each order as who (who)}
        {@const front = order[order.length - 1] === who}
        <button
          class="cat"
          class:front
          class:enter={who === 'second' && entering}
          aria-label="แตะ{CAT_NAMES[kinds[who]]}เพื่อเก็บ{icon === '🐟' ? 'ปลา' : 'เกล็ดหิมะ'}"
          onpointerdown={pointer}
          onclick={keyboardClick}
        >
          <Cat kind={kinds[who]} outfit={s.outfits[who]} {blink} size={front ? 220 : 150} />
        </button>
      {/each}
    </div>
    {#if golden}
      <button class="golden" aria-label="ปลาทอง แตะเพื่อรับ x7" onclick={() => game.claimGolden()}>🐟</button>
    {/if}
    {#each pops as p (p.id)}
      <span class="pop" style="left: {p.x}px; top: {p.y}px">{p.text}</span>
    {/each}
  </div>

  {#if game.away !== null}
    <div class="card" role="status">
      <span>ระหว่างที่ไม่อยู่ ได้ {fmt(game.away)} {icon}</span>
      <button onclick={() => (game.away = null)} aria-label="ปิด">✕</button>
    </div>
  {/if}
</section>

<style>
  .stage { position: relative; display: flex; flex-direction: column; min-height: 100%; overflow: hidden; user-select: none; -webkit-user-select: none; }
  header { text-align: center; padding: 18px 12px 4px; }
  .balance { font-size: 2.3rem; font-weight: 800; color: #7a55d0; }
  .rates { font-size: .95rem; opacity: .75; }
  .banner { margin: 8px 16px 0; padding: 8px 12px; border-radius: 12px; background: #fff3d6; color: #8a5a00; text-align: center; font-size: .9rem; }
  .scene { position: relative; flex: 1; display: grid; place-items: center; min-height: 300px; container-type: inline-size; }
  .cats { display: flex; align-items: flex-end; justify-content: center; gap: 0; }
  .cat { border: 0; background: none; padding: 0; cursor: pointer; transform-origin: 50% 100%; touch-action: manipulation; filter: drop-shadow(0 10px 14px #8e6bd833); }
  .cat:not(.front) { margin-right: -40px; }
  .cat:focus-visible { outline: 3px dashed #8e6bd8; border-radius: 24px; }
  .enter { animation: enter 1.2s ease-out; }
  @keyframes enter { from { transform: translateX(-140%); opacity: 0; } to { transform: none; opacity: 1; } }
  .boost { position: absolute; top: 8px; right: 16px; padding: 4px 12px; border-radius: 999px; background: linear-gradient(#ffe27a, #f4c542); font-weight: 800; color: #6b4a00; box-shadow: 0 0 16px #f4c542aa; }
  .golden { position: absolute; top: 22%; left: 0; font-size: 3rem; border: 0; background: none; cursor: pointer; filter: drop-shadow(0 0 10px #ffd84a) sepia(1) saturate(4) hue-rotate(-12deg); animation: swim 8s linear forwards; }
  @keyframes swim { from { transform: translateX(0); } 50% { transform: translateX(calc(50cqw - 50%)) translateY(-14px); } to { transform: translateX(calc(100cqw - 100%)); } }
  .pop { position: absolute; pointer-events: none; font-weight: 800; color: #7a55d0; white-space: nowrap; transform: translate(-50%, -50%); animation: rise .9s ease-out forwards; }
  @keyframes rise { to { transform: translate(-50%, calc(-50% - 80px)); opacity: 0; } }
  .stagebar { margin: 8px auto 0; padding: 6px 14px; border-radius: 14px; background: #ffffffb3; display: inline-grid; gap: 2px; font-size: .9rem; }
  .stagename { font-weight: 700; display: flex; align-items: center; justify-content: center; gap: 8px; }
  .dots { display: inline-flex; gap: 4px; }
  .dot { width: 10px; height: 10px; border-radius: 50%; border: 2px solid color-mix(in srgb, var(--accent, #8e6bd8) 55%, #000); forced-color-adjust: none; }
  .dot.on { background: color-mix(in srgb, var(--accent, #8e6bd8) 55%, #000); }
  .next { font-size: .8rem; opacity: .75; }
  .card { position: absolute; left: 50%; transform: translateX(-50%); background: #fff; border-radius: 16px; padding: 10px 14px; box-shadow: 0 6px 20px #8e6bd833; display: flex; gap: 10px; align-items: center; white-space: nowrap; }
  .card { bottom: 16px; }
  .card button { border: 0; background: #f1ebff content-box; border-radius: 999px; width: 44px; height: 44px; padding: 8px; margin: -8px -10px -8px -4px; cursor: pointer; }
  @media (orientation: landscape) and (max-height: 500px) and (max-width: 1023px) {
    .stage { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1.3fr); align-content: center; }
    .stage > :not(.scene) { grid-column: 1 / 2; }
    .scene { grid-column: 2; grid-row: 1 / span 3; min-height: 0; }
  }
  @media (prefers-reduced-motion: reduce) {
    .enter, .golden, .pop { animation: none; }
    .pop { opacity: .9; transform: translate(-50%, calc(-50% - 40px)); }
  }
</style>
