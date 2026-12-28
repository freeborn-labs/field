<script lang="ts">
  let {
    label,
    tone = 'neutral',
  }: { label: string; tone?: 'neutral' | 'red' | 'gold' | 'green' | 'blue' } = $props();
</script>

<span data-field data-tone={tone}>{label}</span>

<style>
  span {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    font-size: 0.92em;
    white-space: nowrap;
  }
  span::before {
    content: '';
    width: 11px;
    height: 11px;
    border-radius: 50%;
    background: var(--dot, #8998a6);
  }
  [data-tone='red'] {
    --dot: #f37466;
  }
  [data-tone='gold'] {
    --dot: #f2c44e;
  }
  [data-tone='green'] {
    --dot: #72b96b;
  }
  [data-tone='blue'] {
    --dot: #329cdb;
  }
</style>
