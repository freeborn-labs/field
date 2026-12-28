<script lang="ts">
  import { curve } from './curve.js';
  let {
    superellipse,
    label,
    value = $bindable(''),
    disabled = false,
    maxlength,
  }: {
    label: string;
    value?: string;
    disabled?: boolean;
    superellipse?: boolean | number;
    maxlength?: number;
  } = $props();
</script>

<label data-field>
  <span>
    {label}{#if maxlength !== undefined}<small aria-hidden="true">
        {value.length} / {maxlength}
      </small>{/if}
  </span>
  <input type="text" {...curve(superellipse, 24)} bind:value {disabled} {maxlength} />
</label>

<style>
  label {
    display: grid;
    width: min(100%, 320px);
    gap: 9px;
  }
  span {
    display: flex;
    justify-content: space-between;
    align-items: center;
  }
  input {
    width: 100%;
    min-width: 0;
    background: var(--field-surface, white);
    border: 1px solid var(--field-border, #718391);
    border-radius: 16px;
    padding: 12px 16px;
    color: inherit;
  }
</style>
