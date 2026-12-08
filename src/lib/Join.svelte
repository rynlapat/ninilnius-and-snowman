<script lang="ts">
  import { tick } from 'svelte'
  import { NAME_MAX, type Cat as CatKind } from '../../shared/rules'
  import Cat from './Cat.svelte'
  import CountrySelect from './CountrySelect.svelte'
  import type { GameClient } from './game.svelte'

  let { game }: { game: GameClient } = $props()
  let name = $state('')
  let cat = $state<CatKind>('black')
  let error = $state('')
  let busy = $state(false)
  let country = $state('TH')
  let picked = false

  $effect(() => {
    void game.geo().then(code => {
      if (!picked) country = code
    })
  })

  const messages = {
    name_taken: 'ชื่อนี้มีคนใช้แล้ว',
    invalid: `ชื่อต้องยาว 1–${NAME_MAX} ตัวอักษร`,
    offline: 'เชื่อมต่อไม่ได้ ลองใหม่อีกครั้ง',
  }

  async function submit(e: SubmitEvent) {
    e.preventDefault()
    if (busy) return
    const length = [...name.trim()].length
    if (length === 0 || length > NAME_MAX) {
      error = messages.invalid
      return
    }
    busy = true
    try {
      const r = await game.join(name, cat, country)
      error = r === 'ok' ? '' : messages[r]
      if (r === 'ok') {
        await tick()
        document.querySelector<HTMLElement>('h1.sr')?.focus()
      }
    } finally {
      busy = false
    }
  }
</script>

<form class="join" onsubmit={submit}>
  <h1>นินิลเนียส & สโนว์แมน</h1>
  <label>
    ชื่อของคุณ
    <input bind:value={name} maxlength={NAME_MAX * 2} autocomplete="nickname" required />
  </label>
  <fieldset>
    <legend>เลือกแมวของคุณ</legend>
    <button type="button" class:picked={cat === 'black'} aria-pressed={cat === 'black'} onclick={() => (cat = 'black')}>
      <Cat kind="black" size={120} />
      <span class="label">แมวดำนินิลเนียส</span>
    </button>
    <button type="button" class:picked={cat === 'white'} aria-pressed={cat === 'white'} onclick={() => (cat = 'white')}>
      <Cat kind="white" size={120} />
      <span class="label">แมวขาวสโนว์แมน</span>
    </button>
  </fieldset>
  <label>
    ประเทศ
    <CountrySelect value={country} onchange={code => ((picked = true), (country = code))} />
  </label>
  {#if error}<p class="error" role="alert">{error}</p>{/if}
  <button class="start" type="submit" aria-disabled={busy}>เริ่มเล่น</button>
</form>

<style>
  .join { max-width: 420px; margin: 0 auto; padding: 32px 20px calc(32px + env(safe-area-inset-bottom)); display: grid; gap: 18px; }
  h1 { text-align: center; font-size: 1.6rem; margin: 0; }
  label { display: grid; gap: 6px; font-weight: 600; }
  input { font: inherit; padding: 12px 14px; border-radius: 14px; border: 2px solid #8e6bd8; background: #fff; }
  fieldset { border: 0; padding: 0; margin: 0; display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
  legend { font-weight: 600; margin-bottom: 6px; }
  fieldset button { background: #fff; border: 3px solid #e6dcfa; border-radius: 20px; padding: 12px 8px; cursor: pointer; display: grid; justify-items: center; gap: 6px; }
  fieldset button.picked { border-color: #8e6bd8; background: #f6f1ff; }
  .label { font-weight: 600; font-size: .95rem; }
  .error { color: #c2335b; margin: 0; text-align: center; }
  .start { padding: 14px; border: 0; border-radius: 16px; background: #7a55d0; color: #fff; font-weight: 700; font-size: 1.1rem; cursor: pointer; }
  .start[aria-disabled='true'] { opacity: .6; }
</style>
