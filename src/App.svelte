<script lang="ts">
  import { AWAY_NOTICE_MS, STAGES, stageOf } from '../shared/rules'
  import Celebrate from './lib/Celebrate.svelte'
  import Character from './lib/Character.svelte'
  import { GameClient } from './lib/game.svelte'
  import Join from './lib/Join.svelte'
  import Leaderboard from './lib/Leaderboard.svelte'
  import Shop from './lib/Shop.svelte'
  import Stage from './lib/Stage.svelte'

  type Tab = 'play' | 'shop' | 'character' | 'rank'

  const game = new GameClient({
    fetch: fetch.bind(window),
    storage: {
      get: k => localStorage.getItem(k),
      set: (k, v) => localStorage.setItem(k, v),
      remove: k => localStorage.removeItem(k),
    },
    now: () => Date.now(),
  })

  const TABS: { id: Tab; icon: string; label: string }[] = [
    { id: 'play', icon: '🐾', label: 'เล่น' },
    { id: 'shop', icon: '🛒', label: 'ร้าน' },
    { id: 'character', icon: '🐱', label: 'ตัวละคร' },
    { id: 'rank', icon: '🏆', label: 'อันดับ' },
  ]

  const media = matchMedia('(min-width: 1024px)')
  let wide = $state(media.matches)
  let tab = $state<Tab>('play')
  let middle = $state<'shop' | 'character'>('shop')
  let ready = $state(false)
  let blocked = $state(false)

  $effect(() => {
    const change = () => (wide = media.matches)
    media.addEventListener('change', change)
    return () => media.removeEventListener('change', change)
  })

  $effect(() => {
    const style = document.body.style
    if (!game.state) {
      for (const name of ['--bg1', '--bg2', '--accent']) style.removeProperty(name)
      return
    }
    const st = STAGES[Math.min(stageOf(game.state.cosmetics), STAGES.length) - 1]
    style.setProperty('--bg1', st.bg[0])
    style.setProperty('--bg2', st.bg[1])
    style.setProperty('--accent', st.accent)
  })

  $effect(() => {
    if (!game.joined) return
    let frame = requestAnimationFrame(function loop() {
      game.tick()
      frame = requestAnimationFrame(loop)
    })
    let hiddenAt = 0
    const hidden = () => {
      if (document.hidden) {
        hiddenAt = Date.now()
        void game.flush(true, true)
      } else if (hiddenAt && Date.now() - hiddenAt > AWAY_NOTICE_MS) {
        void game.load()
      }
    }
    document.addEventListener('visibilitychange', hidden)
    return () => {
      cancelAnimationFrame(frame)
      document.removeEventListener('visibilitychange', hidden)
    }
  })

  function holdTab(): Promise<boolean> {
    if (!navigator.locks) return Promise.resolve(true)
    return new Promise(resolve => {
      void navigator.locks.request('nn-sn-game', { ifAvailable: true }, lock => {
        resolve(lock !== null)
        return lock ? new Promise<void>(() => {}) : undefined
      })
    })
  }

  holdTab().then(async mine => {
    try {
      if (mine) await game.load()
      else blocked = true
    } catch {
    } finally {
      ready = true
    }
  })
</script>

<div class="snow" aria-hidden="true"></div>

{#if !ready}
  <p class="center">กำลังโหลด…</p>
{:else if blocked}
  <div class="center blocked">
    <p>เกมเปิดอยู่ในอีกแท็บหนึ่งแล้ว ปิดแท็บนั้นก่อน แล้วโหลดหน้านี้ใหม่</p>
    <button onclick={() => location.reload()}>โหลดใหม่</button>
  </div>
{:else if !game.joined && game.hasToken}
  <div class="center blocked">
    <p>ยังโหลดเกมไม่ได้ ตรวจอินเทอร์เน็ตแล้วลองใหม่อีกครั้ง</p>
    <button onclick={() => location.reload()}>โหลดใหม่</button>
  </div>
{:else if !game.joined}
  <Join {game} />
{:else if wide}
  <main class="desk">
    <h1 class="sr" tabindex="-1">นินิลเนียส & สโนว์แมน</h1>
    <section class="col"><Stage {game} /></section>
    <section class="col panel">
      <div class="seg" role="group" aria-label="ร้านหรือตัวละคร">
        <button aria-pressed={middle === 'shop'} onclick={() => (middle = 'shop')}>ร้าน</button>
        <button aria-pressed={middle === 'character'} onclick={() => (middle = 'character')}>ตัวละคร</button>
      </div>
      {#if middle === 'shop'}<Shop {game} />{:else}<Character {game} />{/if}
    </section>
    <section class="col panel">
      <h2>อันดับ</h2>
      <Leaderboard {game} active={true} />
    </section>
  </main>
{:else}
  <div class="phone">
    <h1 class="sr" tabindex="-1">นินิลเนียส & สโนว์แมน</h1>
    {#key tab}<main class:pad={tab !== 'play'}>
      {#if tab === 'play'}
        <Stage {game} />
      {:else if tab === 'shop'}
        <h2>ร้าน</h2><Shop {game} />
      {:else if tab === 'character'}
        <h2>ตัวละคร</h2><Character {game} />
      {:else}
        <h2>อันดับ</h2><Leaderboard {game} active={true} />
      {/if}
    </main>{/key}
    <nav class="tabs">
      {#each TABS as t (t.id)}
        <button aria-current={tab === t.id ? 'page' : undefined} onclick={() => (tab = t.id)}>
          <span class="ti" aria-hidden="true">{t.icon}</span>{t.label}
        </button>
      {/each}
    </nav>
  </div>
{/if}

{#if ready && !blocked && game.joined}<Celebrate {game} />{/if}

<style>
  .center { text-align: center; margin-top: 40vh; }
  .blocked { position: relative; z-index: 1; margin: 35vh 24px 0; display: grid; gap: 12px; justify-items: center; }
  .blocked button { border: 0; border-radius: 14px; padding: 10px 20px; background: #7a55d0; color: #fff; font-weight: 700; cursor: pointer; }
  .snow {
    position: fixed; inset: -220px 0 0; pointer-events: none; z-index: 0; opacity: .55; will-change: transform;
    background-image:
      radial-gradient(3px 3px at 20px 30px, #fff 50%, transparent 51%),
      radial-gradient(2px 2px at 120px 90px, #fff 50%, transparent 51%),
      radial-gradient(3px 3px at 210px 160px, #fff 50%, transparent 51%),
      radial-gradient(2px 2px at 300px 60px, #fff 50%, transparent 51%);
    background-size: 340px 220px;
    animation: fall 18s linear infinite;
  }
  @media (prefers-reduced-motion: reduce) { .snow { animation: none; } }
  @keyframes fall { to { transform: translateY(220px); } }
  .desk {
    position: relative; z-index: 1; height: 100dvh; max-width: 1280px; margin: 0 auto; padding: 16px; gap: 16px;
    display: grid; grid-template-columns: minmax(320px, 1fr) minmax(340px, 1fr) minmax(300px, .9fr);
  }
  .col { min-height: 0; overflow-y: auto; border-radius: 24px; }
  .panel { background: #ffffffb3; padding: 14px; backdrop-filter: blur(6px); }
  h2 { margin: 4px 0 12px; font-size: 1.15rem; }
  .seg { display: flex; background: #efe8ff; border-radius: 999px; padding: 3px; margin-bottom: 12px; }
  .seg button { flex: 1; border: 0; border-radius: 999px; padding: 9px; cursor: pointer; background: none; font-weight: 600; min-height: 44px; }
  .seg button[aria-pressed='true'] { background: #fff; box-shadow: 0 1px 4px #8e6bd833; }
  .sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
  .phone {
    position: relative; z-index: 1; height: 100dvh; display: grid; grid-template-rows: 1fr auto;
    padding: env(safe-area-inset-top) env(safe-area-inset-right) 0 env(safe-area-inset-left);
  }
  main { min-height: 0; overflow-y: auto; }
  main.pad { padding: 14px 14px 20px; }
  .tabs {
    display: grid; grid-template-columns: repeat(4, 1fr); background: #fffffff2; box-shadow: 0 -4px 16px #8e6bd822;
    padding-bottom: env(safe-area-inset-bottom);
  }
  .tabs button { min-height: 58px; border: 0; background: none; display: grid; place-items: center; gap: 0; font-size: .8rem; cursor: pointer; }
  .tabs button[aria-current='page'] { color: #7a55d0; font-weight: 700; }
  .ti { font-size: 1.3rem; }
</style>
