<script lang="ts">
  import {
    MousePointer2,
    ToggleRight,
    PanelsTopLeft,
    SquareCheck,
    TextCursorInput,
    Tags,
    SlidersHorizontal,
    Waves,
    Flower,
    Squircle,
    Copy,
    RotateCcw,
  } from '@lucide/svelte';
  import {
    FieldButton,
    FieldCheckbox,
    FieldChips,
    FieldMark,
    FieldSuperellipse,
    FieldProgress,
    FieldSlider,
    FieldSwitch,
    FieldTabs,
    FieldText,
    shapes,
  } from './index';

  const choices = [
    ['Button', MousePointer2, 'Trigger an action. Use Quiet for a secondary action.'],
    ['Switch', ToggleRight, 'Apply a setting immediately.'],
    ['Checkbox', SquareCheck, 'Include an option when a form is submitted.'],
    ['Text', TextCursorInput, 'Collect a short answer and show the character limit.'],
    ['Chips', Tags, 'Combine filters. Select a chip again to remove it.'],
    ['Slider', SlidersHorizontal, 'Adjust a percentage by dragging or using the arrow keys.'],
    ['Tabs', PanelsTopLeft, 'Switch views while the wave follows your selection.'],
    ['Progress', Waves, 'Show how much of a task is complete.'],
    ['Mark', Flower, 'Pair a shape with a label so status stays clear without color.'],
    ['Superellipse', Squircle, 'Frame an icon or initials. A higher exponent squares the corners.'],
  ] as const;
  let current = $state.raw<(typeof choices)[number]>(choices[0]);
  const selected = $derived(current[0]);
  const periods = ['Day', 'Week', 'Month'];
  const filters = ['Design', 'Code', 'Docs'];
  const defaults = () => ({
    quiet: false,
    curved: false,
    power: 4,
    disabled: false,
    checked: true,
    include: false,
    title: 'Summer meadow',
    tags: ['Design'],
    volume: 65,
    period: 'Week',
    progress: 40,
    shape: 0,
    hover: true,
    count: 0,
  });
  let demo = $state(defaults());
  let copied = $state('');
  let copiedCode = $state('');
  const shape = $derived(shapes[demo.shape].name);
  const canDisable = $derived(!['Tabs', 'Progress', 'Mark', 'Superellipse'].includes(selected));
  const disabled = $derived(demo.disabled ? ' disabled' : '');

  const curveProp = $derived(demo.curved ? ` superellipse={${demo.power}}` : '');
  const superellipse = $derived(demo.curved ? demo.power : false);
  function example() {
    const json = (v: unknown) => JSON.stringify(v).replaceAll('<', '\\u003c');
    switch (selected) {
      case 'Button':
        return [
          'let count = $state(0);',
          `<FieldButton${demo.quiet ? ' variant="quiet"' : ''}${curveProp}${disabled} onclick={() => count++}>Save changes</FieldButton>\n<p>Saved · {count}</p>`,
        ];
      case 'Switch':
        return [
          `let checked = $state(${demo.checked});`,
          `<FieldSwitch label="Notifications" bind:checked${curveProp}${disabled} />`,
        ];
      case 'Checkbox':
        return [
          `let checked = $state(${demo.include});`,
          `<FieldCheckbox label="Include notes" bind:checked${curveProp}${disabled} />`,
        ];
      case 'Text':
        return [
          `let value = $state(${json(demo.title)});`,
          `<FieldText label="Project name" maxlength={32} bind:value${curveProp}${disabled} />`,
        ];
      case 'Chips':
        return [
          `let value = $state<string[]>(${json(demo.tags)});`,
          `<FieldChips label="Filter by topic" items={${json(filters)}} bind:value${curveProp}${disabled} />`,
        ];
      case 'Slider':
        return [
          `let value = $state(${demo.volume});`,
          `<FieldSlider label="Volume" bind:value${curveProp}${disabled} />`,
        ];
      case 'Tabs':
        return [
          `let value = $state(${json(demo.period)});`,
          `<FieldTabs label="Period" items={${json(periods)}} bind:value />`,
        ];
      case 'Progress':
        return ['', `<FieldProgress label="Uploading" value={${demo.progress}} />`];
      case 'Superellipse':
        return ['', `<FieldSuperellipse power={${demo.power}}>FL</FieldSuperellipse>`];
      case 'Mark':
        return [
          '',
          `<div style="width: 80px; height: 80px;">\n  <FieldMark name="${shape}"${demo.hover ? ' hover' : ''} />\n</div>\n<span>${shape}</span>`,
        ];
    }
  }
  const code = $derived.by(() => {
    const [state, markup] = example();
    return `<script lang="ts">\n  import '@freeborn-labs/field/field.css';\n  import { Field${selected} } from '@freeborn-labs/field';${state ? '\n  ' + state : ''}\n<\/script>\n\n${markup}`;
  });
  async function copy() {
    const snapshot = code;
    try {
      await navigator.clipboard.writeText(snapshot);
      copiedCode = snapshot;
      copied = 'Copied';
    } catch {
      copiedCode = snapshot;
      copied = 'Select code below';
    }
  }
</script>

<div class="play">
  <div class="choices" role="group" aria-label="Components">
    {#each choices as [name, Icon], i}
      <button
        aria-pressed={name === selected}
        onclick={() => {
          if (selected !== name) {
            current = choices[i];
            demo = defaults();
            copied = '';
          }
        }}
      >
        <Icon size={18} aria-hidden="true" />{name}
      </button>
    {/each}
  </div>
  <div class="panel">
    <div class="row">
      <h3>{selected}</h3>
      <button
        aria-label="Reset preview"
        onclick={() => {
          demo = defaults();
          copied = '';
        }}
      >
        <RotateCcw size={16} /> Reset
      </button>
    </div>
    <p>{current[2]}</p>
    <div class="stage">
      {#if selected === 'Button'}
        <FieldButton
          {superellipse}
          disabled={demo.disabled}
          variant={demo.quiet ? 'quiet' : 'primary'}
          onclick={() => demo.count++}
        >
          Save changes
        </FieldButton>
        <small aria-live="polite">{demo.count ? 'Saved · ' + demo.count : 'Press to try'}</small>
      {:else if selected === 'Switch'}
        <FieldSwitch
          label="Notifications"
          bind:checked={demo.checked}
          {superellipse}
          disabled={demo.disabled}
        />
        <small>Notifications {demo.checked ? 'on' : 'off'}</small>
      {:else if selected === 'Checkbox'}
        <FieldCheckbox
          label="Include notes"
          bind:checked={demo.include}
          {superellipse}
          disabled={demo.disabled}
        />
      {:else if selected === 'Text'}
        <FieldText
          label="Project name"
          maxlength={32}
          bind:value={demo.title}
          {superellipse}
          disabled={demo.disabled}
        />
      {:else if selected === 'Chips'}
        <FieldChips
          label="Filter by topic"
          items={filters}
          bind:value={demo.tags}
          {superellipse}
          disabled={demo.disabled}
        />
        <small>{demo.tags.length ? demo.tags.length + ' selected' : 'All topics'}</small>
      {:else if selected === 'Slider'}
        <FieldSlider
          label="Volume"
          bind:value={demo.volume}
          {superellipse}
          disabled={demo.disabled}
        />
      {:else if selected === 'Tabs'}
        <FieldTabs label="Period" items={periods} bind:value={demo.period} />
        <small>Viewing this {demo.period.toLowerCase()}</small>
      {:else if selected === 'Progress'}
        <FieldProgress label="Uploading" value={demo.progress} />
      {:else if selected === 'Superellipse'}
        <FieldSuperellipse power={demo.power}>FL</FieldSuperellipse>
      {:else}
        <div class="symbol"><FieldMark name={shape} hover={demo.hover} /></div>
        <small aria-live="polite">{shape}</small>
      {/if}
    </div>
    {#if selected !== 'Tabs' && selected !== 'Superellipse'}
      <div class="options">
        {#if selected === 'Button'}<FieldSwitch label="Quiet" bind:checked={demo.quiet} />{/if}
        {#if canDisable}
          <FieldSwitch label="Superellipse" bind:checked={demo.curved} />
          <FieldSwitch label="Disabled" bind:checked={demo.disabled} />
        {:else if selected === 'Progress'}
          <FieldSlider label="Completion" bind:value={demo.progress} />
        {:else if selected === 'Mark'}
          <FieldSwitch label="Hover animation" bind:checked={demo.hover} />
          {#each shapes as entry, i}
            <button aria-pressed={demo.shape === i} onclick={() => (demo.shape = i)}>
              {entry.name}
            </button>
          {/each}
        {/if}
      </div>
    {/if}
    {#if selected === 'Superellipse' || (canDisable && demo.curved)}
      <label class="curve">
        Corner exponent
        <span aria-hidden="true">{demo.power.toFixed(1)}</span>
        <input type="range" min="2" max="6" step="0.1" bind:value={demo.power} />
      </label>
    {/if}
    <div class="row">
      <strong>Svelte usage</strong>
      <button onclick={copy} aria-live="polite">
        <Copy size={16} />{copied && copiedCode === code ? copied : 'Copy code'}
      </button>
    </div>
    <pre><code>{code}</code></pre>
  </div>
</div>

<style>
  .play {
    display: grid;
    grid-template-columns: minmax(184px, 1fr) minmax(0, 4fr);
    gap: 24px;
  }
  .choices {
    display: flex;
    flex-direction: column;
    gap: 5px;
  }
  .choices button,
  .options button {
    justify-content: start;
    padding: 0 18px;
    border-radius: 30px;
    gap: 12px;
  }
  .choices button:hover,
  .options button:hover {
    background: var(--mist);
  }
  .choices button[aria-pressed='true'],
  .options button[aria-pressed='true'] {
    background: var(--selection);
    font-weight: 550;
  }
  .panel {
    min-width: 0;
  }
  p {
    color: var(--secondary);
    font-weight: 400;
    margin: 4px 0 22px;
  }
  .stage {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    justify-items: center;
    align-content: center;
    gap: 18px;
    min-height: 210px;
    background: white;
    border-radius: 18px;
    padding: 20px 12px;
    margin-bottom: 12px;
  }
  .symbol {
    width: 96px;
    height: 96px;
  }
  .options {
    display: flex;
    flex-wrap: wrap;
    gap: 8px 20px;
    padding: 4px 0 16px;
    border-bottom: 1px solid var(--divider);
    margin-bottom: 10px;
  }
  .curve {
    display: grid;
    grid-template-columns: 1fr auto;
    max-width: 360px;
    margin: 12px 0;
  }
  .curve input {
    grid-column: 1/-1;
  }
  .curve span {
    font-variant-numeric: tabular-nums;
    color: var(--focus);
  }
  .row button {
    color: var(--focus);
    font-size: 14px;
  }
  pre {
    white-space: pre-wrap;
    overflow-wrap: anywhere;
    margin: 6px 0 0;
    font-size: 14px;
    line-height: 1.65;
    color: #254761;
  }
  @media (max-width: 720px) {
    .play {
      display: block;
    }
    .choices {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      margin-bottom: 16px;
    }
    .choices button:last-child {
      grid-column: 1/-1;
    }
    .choices button {
      font-size: 14px;
      padding: 0 3px;
      justify-content: center;
      gap: 6px;
    }
    .options {
      gap: 4px 12px;
    }
    .options button {
      padding: 0 10px;
    }
    pre {
      font-size: 12px;
    }
  }
  @media (max-width: 480px) {
    .choices {
      grid-template-columns: repeat(2, 1fr);
    }
    .choices button:last-child {
      grid-column: auto;
    }
    .choices :global(svg) {
      display: none;
    }
  }
</style>
