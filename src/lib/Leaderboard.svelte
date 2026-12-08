<script lang="ts">
  import type { LeaderboardResponse, LeaderRow } from '../../shared/api'
  import { LEADERBOARD_POLL_MS, STAGES, currency, flag, fmt } from '../../shared/rules'
  import Cat from './Cat.svelte'
  import { thaiName } from './CountrySelect.svelte'
  import type { GameClient } from './game.svelte'

  let { game, active }: { game: GameClient; active: boolean } = $props()

  let data = $state<LeaderboardResponse | null>(null)
  let failed = $state(false)
  let scope = $state<'world' | 'country'>('world')
  const mine = $derived(game.state?.country ?? 'TH')
  const target = $derived(scope === 'country' ? mine : '')

  async function refresh(want: 'world' | 'country', country: string) {
    await game.flush()
    const r = await game.leaderboard(want)
    if (want !== scope || country !== target) return
    failed = r === null
    if (r) data = r
  }

  $effect(() => {
    if (!active) return
    const want = scope
    const country = target
    data = null
    void refresh(want, country)
    const timer = setInterval(() => document.hidden || refresh(want, country), LEADERBOARD_POLL_MS)
    const visible = () => document.hidden || refresh(want, country)
    document.addEventListener('visibilitychange', visible)
    return () => {
      clearInterval(timer)
      document.removeEventListener('visibilitychange', visible)
    }
  })

  const pinned = $derived(data?.me && !data.top.some(r => r.me) ? data.me : null)
</script>

{#snippet row(r: LeaderRow)}
  <li class:me={r.me} aria-current={r.me ? 'true' : undefined}>
    <span class="rank">{r.rank}</span>
    <span class="avatar"><Cat kind={r.cat} outfit={r.outfit} size={40} /></span>
    <span class="who">
      <span class="name">
        <span role="img" aria-label={thaiName(r.country)}>{flag(r.country)}</span>
        <bdi dir="auto" title={r.name}>{r.name}</bdi>
      </span>
      <span class="badge">{r.stage > STAGES.length ? 'ครบ' : `ด่าน ${r.stage}`}</span>
    </span>
    <span class="score">{currency(r.cat)} {fmt(r.lifetime)}</span>
  </li>
{/snippet}

<div class="board">
  <div class="seg" role="group" aria-label="ขอบเขตอันดับ">
    <button aria-pressed={scope === 'world'} onclick={() => (scope = 'world')}>🌏 โลก</button>
    <button aria-pressed={scope === 'country'} onclick={() => (scope = 'country')}>{flag(mine)} {thaiName(mine)}</button>
  </div>
  {#if failed && !data}
    <p class="note">โหลดอันดับไม่ได้ เดี๋ยวลองใหม่</p>
  {:else if !data}
    <p class="note">กำลังโหลด…</p>
  {:else}
    <ol>
      {#each data.top as r (r.rank)}{@render row(r)}{/each}
    </ol>
    {#if pinned}
      <div class="gap" aria-hidden="true">⋯</div>
      <ol>{@render row(pinned)}</ol>
    {/if}
  {/if}
</div>

<style>
  .board { display: grid; gap: 6px; }
  ol { list-style: none; margin: 0; padding: 0; display: grid; gap: 6px; }
  li { display: grid; grid-template-columns: minmax(32px, max-content) 44px minmax(0, 1fr) auto; align-items: center; gap: 8px; background: #fff; border-radius: 14px; padding: 6px 12px 6px 8px; }
  li.me { background: #f1e9ff; outline: 2px solid #8e6bd8; }
  .rank { font-weight: 800; text-align: center; color: #7a55d0; }
  .avatar { display: grid; place-items: center; }
  .who { display: grid; grid-template-columns: minmax(0, 1fr); justify-items: start; gap: 2px; min-width: 0; }
  .name { display: flex; gap: 4px; max-width: 100%; min-width: 0; font-weight: 700; }
  bdi { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .score { font-weight: 700; white-space: nowrap; }
  .badge { font-size: .7rem; font-weight: 700; padding: 0 8px; border-radius: 999px; background: #efe8ff; color: #6a4bb8; white-space: nowrap; }
  .seg { display: flex; background: #efe8ff; border-radius: 999px; padding: 3px; }
  .seg button { flex: 1; border: 0; border-radius: 999px; padding: 8px; cursor: pointer; background: none; font-weight: 600; min-height: 44px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .seg button[aria-pressed='true'] { background: #fff; box-shadow: 0 1px 4px #8e6bd833; }
  .gap { text-align: center; opacity: .5; }
  .note { text-align: center; opacity: .7; }
</style>
