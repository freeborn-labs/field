<script lang="ts">
  import FieldMark from './FieldMark.svelte';
  import FieldTabs from './FieldTabs.svelte';
  import FieldButton from './FieldButton.svelte';
  import FieldSwitch from './FieldSwitch.svelte';
  let demo = $state('Workspace'),
    compact = $state(false),
    filter = $state(false),
    title = $state('');
  const groups = ['In Progress', 'Backlog'] as const;
  const priorities = ['High', 'Medium', 'Low'] as const;
  type Group = (typeof groups)[number];
  type Priority = (typeof priorities)[number];
  let active = $state<Group>('In Progress');
  let priority = $state<Priority>('Medium');
  let issues = $state<
    { id: number; text: string; group: Group; priority: Priority; done: boolean }[]
  >([
    { id: 104, text: 'Refine the focus ring', group: 'In Progress', priority: 'High', done: false },
    {
      id: 105,
      text: 'Tune page transitions',
      group: 'In Progress',
      priority: 'Medium',
      done: false,
    },
    {
      id: 106,
      text: 'Build the color picker',
      group: 'In Progress',
      priority: 'Medium',
      done: false,
    },
    { id: 201, text: 'Document corner curves', group: 'Backlog', priority: 'High', done: false },
    { id: 202, text: 'Review reduced motion', group: 'Backlog', priority: 'Medium', done: false },
    { id: 203, text: 'Test compact navigation', group: 'Backlog', priority: 'Low', done: false },
  ]);
  const sections = $derived(
    groups.map((group) => ({
      group,
      complete: issues.every((issue) => issue.group !== group || issue.done),
      rows: issues.filter((issue) => issue.group === group && (!filter || !issue.done)),
    })),
  );
  let nextId = 204;
  const moods = ['Daylight', 'Dusk', 'Midnight'] as const;
  let cover = $state<(typeof moods)[number]>('Daylight');
</script>

<div class="selector">
  <FieldTabs label="Examples" items={['Workspace', 'Appearance']} bind:value={demo} />
</div>
<div class="panel">
  <div class="preview">
    <div class="sky" aria-hidden="true">
      <!-- Map luminance to navy shadows and silver-blue highlights. -->
      <svg width="0" height="0" style="position:absolute">
        <filter id="midnight-tone" color-interpolation-filters="sRGB">
          <feColorMatrix type="saturate" values="0.12" />
          <feComponentTransfer>
            <feFuncR type="table" tableValues=".01 .02 .03 .045 .07 .10 .16 .25 .58" />
            <feFuncG type="table" tableValues=".025 .04 .065 .095 .14 .20 .29 .41 .70" />
            <feFuncB type="table" tableValues=".065 .095 .15 .22 .3 .39 .51 .64 .87" />
          </feComponentTransfer>
        </filter>
      </svg>
      {#each moods as mood}
        <div class="light" data-light={mood} style:opacity={cover === mood ? 1 : 0}></div>
      {/each}
    </div>
    <div class="inside">
      {#if demo === 'Workspace'}
        <div class="row">
          <h3>Field issues</h3>
          <FieldSwitch label="Hide done" bind:checked={filter} />
        </div>
        <form
          onsubmit={(e) => {
            e.preventDefault();
            if (title.trim()) {
              issues.push({
                id: nextId++,
                group: active,
                priority,
                text: title.trim(),
                done: false,
              });
              title = '';
            }
          }}
        >
          <input
            aria-label="Issue title"
            placeholder="Issue title"
            maxlength="96"
            bind:value={title}
          />
          <select aria-label="Issue priority" bind:value={priority}>
            {#each priorities as level}<option>{level}</option>{/each}
          </select>
          <FieldButton type="submit" disabled={!title.trim()}>Add issue</FieldButton>
        </form>
        {#each sections as { group, rows, complete } (group)}
          <div class="group">
            <h4>
              <button
                aria-pressed={active === group}
                title={`Add new issues to ${group}`}
                onclick={() => (active = group)}
              >
                <span class="symbol">
                  <FieldMark
                    name={complete ? 'Clover' : group === 'In Progress' ? 'Bloom' : 'Sunburst'}
                    active={complete || active === group}
                    {complete}
                    amount={70}
                  />
                </span>
                {group} <span>{rows.length}</span>
              </button>
            </h4>
            {#each rows as issue (issue.id)}
              <label class={['issue', { compact }]}>
                <input type="checkbox" bind:checked={issue.done} />
                <small>FLD-{issue.id}</small>
                <span>{issue.text}</span>
                <span class="priority" data-priority={issue.priority}>{issue.priority}</span>
              </label>
            {/each}
          </div>
        {/each}
        {#if filter && issues.every((issue) => issue.done)}<p>All issues complete.</p>{/if}
        <small aria-live="polite">
          {issues.filter((issue) => issue.done).length} of {issues.length} complete
        </small>
      {:else}
        <h3>Appearance</h3>
        <div class="row">
          <label for="sky">Cover light</label>
          <select id="sky" bind:value={cover}>
            {#each moods as name}<option>{name}</option>{/each}
          </select>
        </div>
        <FieldSwitch label="Compact issue rows" bind:checked={compact} />
        <p>Switch to Workspace to try the new row spacing.</p>
      {/if}
    </div>
  </div>
  <small>Interactive example · Changes reset on reload</small>
</div>

<style>
  .selector {
    max-width: 330px;
    margin-bottom: 24px;
  }
  .preview {
    background: white;
    overflow: hidden;
    border-radius: 20px;
    margin-bottom: 12px;
  }
  .sky {
    height: clamp(114px, 24vw, 340px);
    display: grid;
    isolation: isolate;
  }
  .light {
    grid-area: 1/1;
    background: url(/meadow.webp) center 81% / cover;
    /* Blend only the cover layers, keeping brightness stable during the fade. */
    mix-blend-mode: plus-lighter;
    transition: opacity 850ms cubic-bezier(0.4, 0, 0.2, 1);
  }
  .light[data-light='Dusk'] {
    filter: sepia(0.5) hue-rotate(305deg) saturate(1.6);
  }
  .light[data-light='Midnight'] {
    filter: url(#midnight-tone);
  }
  .inside {
    padding: clamp(16px, 3vw, 44px);
    display: grid;
    gap: 16px;
  }
  h4 {
    margin: 0;
    border-bottom: 1px solid var(--divider);
  }
  h4 button {
    font-size: 1.2rem;
    font-weight: 550;
    gap: 14px;
    min-height: 52px;
  }
  h4 span {
    font-weight: 400;
    color: var(--secondary);
  }
  .symbol {
    width: 30px;
    height: 30px;
    transition: transform 0.35s ease;
  }
  button:hover .symbol {
    transform: rotate(18deg);
  }
  .priority {
    display: flex;
    align-items: center;
    gap: 10px;
    font-size: 0.925rem;
  }
  .priority::before {
    content: '';
    width: 12px;
    height: 12px;
    border-radius: 50%;
    background: #f2c44e;
  }
  [data-priority='High']::before {
    background: #f37466;
  }
  [data-priority='Low']::before {
    background: #7bbd71;
  }
  .issue {
    display: grid;
    grid-template-columns: 20px 6rem minmax(0, 1fr) 16%;
    padding-left: 32px;
    align-items: center;
    gap: 16px;
    min-height: 55px;
    border-bottom: 1px solid var(--divider);
    cursor: pointer;
  }
  .compact {
    min-height: 44px;
  }
  .issue span {
    overflow-wrap: anywhere;
  }
  .issue small {
    white-space: nowrap;
  }
  input[type='checkbox'] {
    appearance: none;
    margin: 0;
    border: 2px solid #9ca6ae;
    border-radius: 50%;
    width: 20px;
    height: 20px;
    flex-shrink: 0;
  }
  .group:has([aria-pressed='true']) input {
    border-color: #329cdb;
  }
  input[type='checkbox']:checked {
    background: var(--focus);
    box-shadow: inset 0 0 0 3px white;
  }
  input:checked ~ span:not(.priority) {
    text-decoration: line-through;
    color: var(--secondary);
  }
  form {
    display: flex;
    gap: 10px;
    flex-wrap: wrap;
  }
  form input,
  select {
    border: 1px solid #8998a6;
    border-radius: 14px;
    padding: 10px 16px;
    background: white;
    color: inherit;
  }
  form input {
    flex: 1;
    min-width: 0;
    width: 100%;
  }
  .row {
    flex-wrap: wrap;
  }
  @media (max-width: 580px) {
    form input {
      flex-basis: 100%;
    }
    .issue {
      grid-template-columns: 20px minmax(0, 1fr) 5rem;
      gap: 8px;
      padding: 6px 0;
      font-size: 0.9rem;
    }
    .priority {
      font-size: 0.83rem;
      gap: 6px;
    }
    .issue small {
      display: none;
    }
    .panel {
      padding: 10px;
    }
  }
</style>
