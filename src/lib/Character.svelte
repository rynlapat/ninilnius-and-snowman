<script lang="ts">
  import { COSMETICS, STAGES, fmt, stagePieces, type Cat as CatKind, type Cosmetic } from '../../shared/rules'
  import type { Who } from '../../shared/sim'
  import Cat from './Cat.svelte'
  import CountrySelect from './CountrySelect.svelte'
  import type { GameClient } from './game.svelte'

  let { game }: { game: GameClient } = $props()

  const GROUPS: { title: string; pieces: Cosmetic[] }[] = [
    ...STAGES.map(st => ({ title: `ด่าน ${st.n} · ${st.name}`, pieces: stagePieces(st.n) })),
    { title: 'ของพิเศษจากปลาทอง', pieces: COSMETICS.filter(c => c.stage === null) },
  ]
  const NAMES: Record<CatKind, string> = { black: 'นินิลเนียส', white: 'สโนว์นัน' }

  let who = $state<Who>('main')
  const s = $derived(game.state!)
  const other = $derived<CatKind>(s.cat === 'black' ? 'white' : 'black')
  const kind = $derived(who === 'main' ? s.cat : other)
  const outfit = $derived(s.outfits[who])
</script>

<div class="character">
  <div class="preview">
    <Cat {kind} {outfit} size={150} />
  </div>

  <div class="country">
    <span>ประเทศ</span>
    <CountrySelect value={s.country} onchange={code => game.setCountry(code)} />
  </div>

  {#if s.secondCat}
    <div class="toggles">
      <div class="seg" role="group" aria-label="เลือกแมวที่จะแต่งตัว">
        <button aria-pressed={who === 'main'} onclick={() => (who = 'main')}>{NAMES[s.cat]}</button>
        <button aria-pressed={who === 'second'} onclick={() => (who = 'second')}>{NAMES[other]}</button>
      </div>
      <button class="front" aria-pressed={s.front === who} onclick={() => game.setFront(who)}>
        {s.front === who ? 'ยืนหน้าอยู่' : 'ให้ยืนหน้า'}
      </button>
    </div>
  {:else}
    <p class="progress">ผ่านด่าน 1 แล้ว แมว{NAMES[other]}จะมาช่วย</p>
  {/if}

  {#each GROUPS as group (group.title)}
    <h3>{group.title}</h3>
    <div class="tiles">
      {#each group.pieces as c (c.id)}
        {@const unlocked = s.cosmetics.includes(c.id)}
        {@const worn = outfit[c.slot] === c.id}
        <button
          class="tile"
          class:worn
          disabled={!unlocked}
          aria-pressed={worn}
          onclick={() => game.equip(who, c.slot, worn ? null : c.id)}
        >
          <span class="art" class:locked={!unlocked}><Cat kind={kind} outfit={{ [c.slot]: c.id }} size={56} /></span>
          <span class="name">{c.name}</span>
          {#if !unlocked}
            <span class="hint">{c.at === null ? 'ได้จากปลาทอง' : `ปลดล็อกที่ ${fmt(c.at)}`}</span>
          {/if}
        </button>
      {/each}
    </div>
  {/each}
</div>

<style>
  .character { display: grid; gap: 10px; }
  .country { display: grid; grid-template-columns: auto 1fr; align-items: center; gap: 10px; font-weight: 600; }
  .preview { display: grid; place-items: center; padding: 8px; background: #fff; border-radius: 20px; }
  .toggles { display: flex; gap: 8px; flex-wrap: wrap; justify-content: space-between; }
  .seg { display: flex; background: #efe8ff; border-radius: 999px; padding: 3px; }
  .seg button, .front { border: 0; border-radius: 999px; padding: 8px 14px; cursor: pointer; background: none; min-height: 40px; }
  .seg button[aria-pressed='true'] { background: #fff; font-weight: 700; box-shadow: 0 1px 4px #8e6bd833; }
  .front { background: #8e6bd8; color: #fff; font-weight: 700; }
  .front[aria-pressed='true'] { background: #d9cdf5; color: #3b2f4a; }
  .progress { margin: 0; text-align: center; font-size: .9rem; background: #fff8dc; border-radius: 12px; padding: 8px; }
  h3 { margin: 6px 0 0; font-size: 1rem; }
  .tiles { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; }
  .tile { display: grid; justify-items: center; gap: 2px; padding: 8px 4px; background: #fff; border: 2px solid #e6dcfa; border-radius: 16px; cursor: pointer; }
  .tile.worn { border-color: #8e6bd8; background: #f6f1ff; }
  .tile:disabled { cursor: default; }
  .art.locked { filter: grayscale(1) contrast(.8); opacity: .55; }
  .name { font-size: .8rem; font-weight: 700; text-align: center; }
  .hint { font-size: .7rem; opacity: .7; text-align: center; }
</style>
