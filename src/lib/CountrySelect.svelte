<script lang="ts" module>
  const names = new Intl.DisplayNames('th', { type: 'region' })
  export const thaiName = (code: string): string => names.of(code) ?? code
</script>

<script lang="ts">
  import { COUNTRY_CODES, DEFAULT_COUNTRY, flag } from '../../shared/rules'

  let { value, onchange }: { value: string; onchange: (code: string) => void } = $props()

  const options = [
    DEFAULT_COUNTRY,
    ...COUNTRY_CODES.filter(c => c !== DEFAULT_COUNTRY).sort((a, b) => thaiName(a).localeCompare(thaiName(b), 'th')),
  ]
</script>

<select aria-label="ประเทศ" {value} onchange={e => onchange(e.currentTarget.value)}>
  {#each options as c (c)}
    <option value={c}>{flag(c)} {thaiName(c)}</option>
  {/each}
</select>

<style>
  select { font: inherit; padding: 10px 12px; border-radius: 14px; border: 2px solid #8e6bd8; background: #fff; width: 100%; min-height: 44px; }
</style>
