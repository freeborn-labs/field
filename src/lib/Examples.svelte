<script lang="ts">
  import FieldMark from './FieldMark.svelte';
  import FieldTabs from './FieldTabs.svelte';
  import FieldButton from './FieldButton.svelte';
  import FieldSwitch from './FieldSwitch.svelte';
  import {
    FieldSelect,
    FieldCheckbox,
    FieldSearch,
    FieldAvatar,
    FieldBadge,
    FieldDialog,
    FieldToast,
    FieldText,
  } from './index';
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
  const members = ['Unassigned', 'Mika Chen', 'Sam Park', 'Alex Lane'];
  const tones = { High: 'red', Medium: 'gold', Low: 'green' } as const;
  type Issue = {
    id: number;
    text: string;
    group: Group;
    priority: Priority;
    done: boolean;
    assignee?: string;
  };
  let query = $state('');
  let editing = $state(false);
  let draft = $state<Required<Issue>>();
  let undo = $state<(() => void) | undefined>();
  let message = $state('');
  let visible = $state(false);
  function notify(text: string, restore: () => void) {
    message = text;
    undo = restore;
    visible = true;
  }
  function save(e: SubmitEvent) {
    e.preventDefault();
    if (!draft?.text.trim()) return;
    const target = issues.find((i) => i.id === draft?.id);
    if (!target) return;
    const { text, priority, group, assignee } = target;
    Object.assign(target, { ...draft, text: draft.text.trim() });
    editing = false;
    notify('FLD-' + target.id + ' updated', () =>
      Object.assign(target, { text, priority, group, assignee }),
    );
  }
  let issues = $state<Issue[]>([
    {
      id: 104,
      assignee: members[1],
      text: 'Refine the focus ring',
      group: 'In Progress',
      priority: 'High',
      done: false,
    },
    {
      id: 105,
      assignee: members[2],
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
    {
      id: 202,
      assignee: members[3],
      text: 'Review reduced motion',
      group: 'Backlog',
      priority: 'Medium',
      done: false,
    },
    { id: 203, text: 'Test compact navigation', group: 'Backlog', priority: 'Low', done: false },
  ]);
  const sections = $derived(
    groups.map((group) => ({
      group,
      complete:
        issues.some((issue) => issue.group === group) &&
        issues.every((issue) => issue.group !== group || issue.done),
      rows: issues.filter(
        (issue) =>
          issue.group === group &&
          (!filter || !issue.done) &&
          `FLD-${issue.id} ${issue.text} ${issue.assignee ?? 'Unassigned'}`
            .toLowerCase()
            .includes(query.trim().toLowerCase()),
      ),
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
          <FieldSearch label="Search issues" bind:value={query} />
          <FieldSwitch label="Hide done" bind:checked={filter} />
        </div>
        <form
          onsubmit={(e) => {
            e.preventDefault();
            if (title.trim()) {
              const id = nextId++;
              issues.push({
                id,
                group: active,
                priority,
                text: title.trim(),
                done: false,
              });
              title = '';
              query = '';
              notify('FLD-' + id + ' created', () => {
                issues = issues.filter((i) => i.id !== id);
              });
            }
          }}
        >
          <input
            aria-label="Issue title"
            placeholder="Issue title"
            maxlength="96"
            bind:value={title}
          />
          <FieldSelect label="Issue priority" items={priorities} bind:value={priority} />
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
                    hover
                  />
                </span>
                {group} <span>{rows.length}</span>
              </button>
            </h4>
            {#each rows as issue (issue.id)}
              <div class={['issue', { compact, done: issue.done }]}>
                <FieldCheckbox
                  hideLabel
                  variant="circle"
                  label={`FLD-${issue.id} ${issue.text} ${issue.priority}`}
                  bind:checked={issue.done}
                />
                <small>FLD-{issue.id}</small>
                <button
                  class="title"
                  onclick={() => {
                    draft = { ...issue, assignee: issue.assignee ?? members[0] };
                    editing = true;
                  }}
                >
                  {issue.text}
                </button>
                <FieldBadge label={issue.priority} tone={tones[issue.priority]} />
                {#if issue.assignee && issue.assignee !== members[0]}<FieldAvatar
                    name={issue.assignee}
                    size={28}
                  />{:else}<span class="empty" aria-label="Unassigned" role="img">–</span>{/if}
              </div>
            {/each}
          </div>
        {/each}
        {#if query.trim() && sections.every((section) => !section.rows.length)}<p>
            No matching issues.
          </p>{:else if filter && issues.every((issue) => issue.done)}<p>
            All issues complete.
          </p>{/if}
        <small aria-live="polite">
          {issues.filter((issue) => issue.done).length} of {issues.length} complete
        </small>
      {:else}
        <h3>Appearance</h3>
        <div class="row">
          <span>Cover light</span>
          <FieldSelect label="Cover light" items={moods} bind:value={cover} />
        </div>
        <FieldSwitch label="Compact issue rows" bind:checked={compact} />
        <p>Switch to Workspace to try the new row spacing.</p>
      {/if}
    </div>
  </div>
  <small>Interactive example · Changes reset on reload</small>
</div>

<FieldDialog title={draft ? 'Edit FLD-' + draft.id : 'Edit issue'} bind:open={editing}>
  {#if draft}
    <form class="editor" onsubmit={save}>
      <FieldText label="Title" maxlength={96} bind:value={draft.text} />
      <div class="row">
        Priority<FieldSelect label="Priority" items={priorities} bind:value={draft.priority} />
      </div>
      <div class="row">
        Status<FieldSelect label="Status" items={groups} bind:value={draft.group} />
      </div>
      <div class="row">
        Assignee<FieldSelect label="Assignee" items={members} bind:value={draft.assignee} />
      </div>
      <FieldButton type="submit" disabled={!draft.text.trim()}>Save issue</FieldButton>
    </form>
  {/if}
</FieldDialog>
{#if visible}
  <div class="notice">
    <FieldToast {message} action="Undo" onaction={undo} bind:open={visible} />
  </div>
{/if}

<style>
  .notice {
    position: fixed;
    bottom: 18px;
    left: 50%;
    transform: translateX(-50%);
    z-index: 5;
    width: max-content;
  }
  .editor {
    display: grid;
    gap: 16px;
    grid-template-columns: minmax(0, 1fr);
  }
  .title {
    text-align: left;
    justify-content: start;
    overflow-wrap: anywhere;
  }
  .title:hover {
    text-decoration: underline;
  }
  .done .title {
    text-decoration: line-through;
    color: var(--secondary);
  }
  .empty {
    text-align: center;
    color: var(--secondary);
  }
  .group {
    --field-ring: #9ca6ae;
  }
  .group:has(h4 [aria-pressed='true']) {
    --field-ring: #329cdb;
  }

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
  }
  .issue {
    display: grid;
    grid-template-columns: 20px 6rem minmax(0, 1fr) 100px 28px;
    padding-left: 32px;
    align-items: center;
    gap: 16px;
    min-height: 55px;
    border-bottom: 1px solid var(--divider);
  }
  .compact {
    min-height: 44px;
  }

  .issue small {
    white-space: nowrap;
  }
  form {
    display: flex;
    gap: 10px;
    flex-wrap: wrap;
  }
  form input {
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
  @media (max-width: 780px) {
    form input {
      flex-basis: 100%;
    }
    .issue {
      grid-template-columns: 20px minmax(0, 1fr) 76px 28px;
      gap: 8px;
      padding: 6px 0;
      font-size: 0.9rem;
    }
    .issue small {
      display: none;
    }
    .panel {
      padding: 10px;
    }
  }
</style>
