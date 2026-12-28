<script lang="ts">
  let {
    checked = $bindable(false),
    label,
    disabled = false,
  }: { checked?: boolean; label: string; disabled?: boolean } = $props();
</script>

<button
  data-field
  type="button"
  role="switch"
  aria-checked={checked}
  {disabled}
  onclick={() => (checked = !checked)}
>
  {label}<span></span>
</button>

<style>
  button {
    justify-content: space-between;
    text-align: left;
    gap: 18px;
  }
  span {
    display: flex;
    align-items: center;
    flex-shrink: 0;
    width: 48px;
    height: 28px;
    border-radius: 30px;
    background: #65727e;
    padding: 4px;
  }
  span:after {
    content: '';
    background: white;
    width: 20px;
    height: 20px;
    border-radius: 50%;
    transition: transform 0.22s;
  }
  [aria-checked='true'] span {
    background: var(--focus);
  }
  [aria-checked='true'] span:after {
    transform: translateX(20px);
  }
</style>
