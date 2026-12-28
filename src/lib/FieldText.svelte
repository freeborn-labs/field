<script lang="ts">
  let {
    label,
    value = $bindable(''),
    disabled = false,
    maxlength,
  }: {
    label: string;
    value?: string;
    disabled?: boolean;
    maxlength?: number;
  } = $props();
</script>

<label data-field>
  <span>
    {label}{#if maxlength !== undefined}<small aria-hidden="true">
        {value.length} / {maxlength}
      </small>{/if}
  </span>
  <input type="text" bind:value {disabled} {maxlength} />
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
    border: 1px solid #718391;
    border-radius: 16px;
    padding: 12px 16px;
    color: inherit;
  }
</style>
