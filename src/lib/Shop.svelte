<script lang="ts">
  import { ITEMS, cost, currency, fmt } from '../../shared/rules'
  import type { GameClient } from './game.svelte'

  let { game }: { game: GameClient } = $props()

  const s = $derived(game.state!)
  const icon = $derived(currency(s.cat))
</script>

<ul class="shop">
  {#each ITEMS as it (it.id)}
    {@const price = cost(it, s.owned)}
    <li>
      <button class="row" aria-disabled={s.balance < price} onclick={() => s.balance >= price && game.buy(it.id)}>
        <span class="icon" aria-hidden="true">{it.icon}</span>
        <span class="info">
          <span class="name">{it.name}</span>
          <span class="desc">{it.tap ? `+${fmt(it.tap)} ต่อแตะ` : `+${fmt(it.auto)} ต่อวินาที`}</span>
        </span>
        <span class="side">
          <span class="price">{icon} {fmt(price)}</span>
          <span class="owned">มี {s.owned[it.id] ?? 0}</span>
        </span>
      </button>
    </li>
  {/each}
</ul>

<style>
  .shop { list-style: none; margin: 0; padding: 0; display: grid; gap: 8px; }
  .row { width: 100%; display: flex; align-items: center; gap: 12px; text-align: left; background: #fff; border: 2px solid #e6dcfa; border-radius: 16px; padding: 10px 12px; cursor: pointer; min-height: 60px; }
  .row[aria-disabled='false']:hover { border-color: #b9a3ec; }
  .row[aria-disabled='false']:active { background: #f6f1ff; }
  .row[aria-disabled='true'] { opacity: .45; cursor: default; }
  .icon { font-size: 1.8rem; }
  .info { flex: 1; display: grid; }
  .name { font-weight: 700; }
  .desc, .owned { font-size: .8rem; opacity: .75; }
  .side { display: grid; justify-items: end; }
  .price { font-weight: 700; color: #7a55d0; white-space: nowrap; }
</style>
