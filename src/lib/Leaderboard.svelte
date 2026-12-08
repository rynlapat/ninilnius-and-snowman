<script lang="ts">
  import type { LeaderboardResponse, LeaderRow } from '../../shared/api'
  import { LEADERBOARD_POLL_MS, currency, fmt } from '../../shared/rules'
  import Cat from './Cat.svelte'
  import type { GameClient } from './game.svelte'

  let { game, active }: { game: GameClient; active: boolean } = $props()

  let data = $state<LeaderboardResponse | null>(null)
  let failed = $state(false)

  async function refresh() {
    const r = await game.leaderboard('world')
    failed = r === null
    if (r) data = r
  }

  $effect(() => {
    if (!active) return
    void refresh()
    const timer = setInterval(refresh, LEADERBOARD_POLL_MS)
    return () => clearInterval(timer)
  })

  const pinned = $derived(data?.me && !data.top.some(r => r.me) ? data.me : null)
</script>

{#snippet row(r: LeaderRow)}
  <li class:me={r.me}>
    <span class="rank">{r.rank}</span>
    <span class="avatar"><Cat kind={r.cat} outfit={r.outfit} size={40} /></span>
    <span class="name">{r.name}</span>
    <span class="score">{currency(r.cat)} {fmt(r.lifetime)}</span>
  </li>
{/snippet}

<div class="board">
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
  li { display: grid; grid-template-columns: 32px 44px 1fr auto; align-items: center; gap: 8px; background: #fff; border-radius: 14px; padding: 6px 12px 6px 8px; }
  li.me { background: #f1e9ff; outline: 2px solid #8e6bd8; }
  .rank { font-weight: 800; text-align: center; color: #7a55d0; }
  .avatar { display: grid; place-items: center; }
  .name { font-weight: 700; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .score { font-weight: 700; white-space: nowrap; }
  .gap { text-align: center; opacity: .5; }
  .note { text-align: center; opacity: .7; }
</style>
