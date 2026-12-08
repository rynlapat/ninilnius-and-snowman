<script lang="ts">
  import { GameClient } from './lib/game.svelte'
  import Join from './lib/Join.svelte'

  const game = new GameClient({
    fetch: fetch.bind(window),
    storage: {
      get: k => localStorage.getItem(k),
      set: (k, v) => localStorage.setItem(k, v),
      remove: k => localStorage.removeItem(k),
    },
    now: () => Date.now(),
  })

  let ready = $state(false)
  game.load().then(() => (ready = true))
</script>

{#if !ready}
  <p class="center">กำลังโหลด…</p>
{:else if !game.joined}
  <Join {game} />
{:else}
  <p class="center">{game.state?.balance}</p>
{/if}

<style>
  .center { text-align: center; margin-top: 40vh; }
</style>
