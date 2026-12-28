<script lang="ts">
  import FieldButton from './FieldButton.svelte';
  import FieldSwitch from './FieldSwitch.svelte';
  import FieldTabs from './FieldTabs.svelte';
  const choices = ['Button', 'Switch', 'Tabs'] as const;
  let selected = $state<(typeof choices)[number]>('Button'),
    quiet = $state(false),
    disabled = $state(false),
    checked = $state(true),
    period = $state('Week'),
    count = $state(0);
  let copied = $state('');
  const disabledProp = $derived(disabled ? ' disabled' : '');
  const markup = $derived(
    {
      Button:
        '<FieldButton' +
        (quiet ? ' variant="quiet"' : '') +
        disabledProp +
        ' onclick={save}>Save changes</FieldButton>',
      Switch: '<FieldSwitch label="Notifications" bind:checked' + disabledProp + ' />',
      Tabs: '<FieldTabs label="Period" items={["Day", "Week", "Month"]} bind:value />',
    }[selected],
  );
  let code = $derived('import Field' + selected + " from '../lib/Field" + selected + ".svelte';");
</script>

<div class="play">
  <div class="choices">
    {#each choices as item}
      <button
        aria-pressed={item === selected}
        onclick={() => {
          selected = item;
          copied = '';
        }}
      >
        {item}
      </button>
    {/each}
  </div>
  <div class="panel">
    <div class="stage">
      {#if selected === 'Button'}
        <FieldButton {disabled} variant={quiet ? 'quiet' : 'primary'} onclick={() => count++}>
          Save changes
        </FieldButton>
        <small aria-live="polite">{count ? 'Saved · ' + count : 'Press to try'}</small>
      {:else if selected === 'Switch'}
        <FieldSwitch label="Notifications" bind:checked {disabled} />
        <small>Notifications {checked ? 'on' : 'off'}</small>
      {:else}
        <FieldTabs label="Period" items={['Day', 'Week', 'Month']} bind:value={period} />
        <small>Viewing this {period.toLowerCase()}</small>
      {/if}
    </div>
    {#if selected !== 'Tabs'}
      <div class="options">
        {#if selected === 'Button'}<FieldSwitch label="Quiet" bind:checked={quiet} />{/if}
        <FieldSwitch label="Disabled" bind:checked={disabled} />
      </div>
    {/if}
    <div class="row">
      <strong>Svelte usage</strong><button
        onclick={async () => {
          try {
            await navigator.clipboard.writeText(markup);
            copied = 'Copied';
          } catch {
            copied = 'Select code below';
          }
        }}
      >
        {copied || 'Copy markup'}
      </button>
    </div>
    <pre><code
        >{code}

{markup}</code
      ></pre>
  </div>
</div>

<style>
  .play {
    display: grid;
    grid-template-columns: 1fr 4fr;
    gap: 24px;
  }
  .choices {
    display: flex;
    flex-direction: column;
    gap: 5px;
  }
  .choices button {
    justify-content: start;
    padding: 0 20px;
    border-radius: 30px;
  }
  .choices [aria-pressed='true'] {
    background: var(--selection);
  }
  .panel {
    min-width: 0;
  }
  .stage {
    display: grid;
    justify-items: center;
    align-content: center;
    gap: 18px;
    min-height: 210px;
    background: white;
    border-radius: 18px;
  }
  .options {
    display: flex;
    flex-wrap: wrap;
    gap: 10px 32px;
    padding: 14px 0;
  }
  pre {
    white-space: pre-wrap;
    overflow-wrap: anywhere;
    margin-bottom: 0;
    font-size: 14px;
  }
  @media (max-width: 720px) {
    .play {
      display: block;
    }
    .choices {
      flex-direction: row;
      margin-bottom: 14px;
    }
    .choices button {
      padding: 0 14px;
    }
  }
</style>
