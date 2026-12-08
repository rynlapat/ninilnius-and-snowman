<script lang="ts">
  import { GameClient } from './lib/game.svelte'
  import Join from './lib/Join.svelte'
  import Stage from './lib/Stage.svelte'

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
  <Stage {game} />
{/if}

<style>
  .center { text-align: center; margin-top: 40vh; }
</style>
