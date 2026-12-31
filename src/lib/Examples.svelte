<script lang="ts">
  import Cinema from './Cinema.svelte';
  import { onMount, tick } from 'svelte';
  import { Plus } from '@lucide/svelte';
  import FieldMark from './FieldMark.svelte';
  import FieldTabs from './FieldTabs.svelte';
  import FieldButton from './FieldButton.svelte';
  import FieldSwitch from './FieldSwitch.svelte';
  import {
    FieldCoverLight,
    FieldThemeSwitcher,
    fieldThemes,
    type FieldTheme,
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
    filter = $state(false);
  const groups = ['In Progress', 'Backlog'] as const;
  const priorities = ['High', 'Medium', 'Low'] as const;
  type Group = (typeof groups)[number];
  type Priority = (typeof priorities)[number];
  let active = $state<Group>('In Progress');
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
  type Draft = Required<Pick<Issue, 'text' | 'group' | 'priority' | 'assignee'>>;
  let draft = $state<Draft>({
    text: '',
    group: 'In Progress',
    priority: 'Medium',
    assignee: members[0],
  });
  let editingId = $state<number>();
  let editor: HTMLFormElement;
  async function openEditor(issue?: Issue) {
    editingId = issue?.id;
    draft = {
      text: issue?.text ?? '',
      group: issue?.group ?? active,
      priority: issue?.priority ?? 'Medium',
      assignee: issue?.assignee ?? members[0],
    };
    editing = true;
    await tick();
    if (editing) editor.querySelector('input')?.focus();
  }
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
    const text = draft.text.trim();
    if (!text) return;
    const fields = { ...draft, text };
    if (editingId === undefined) {
      const id = nextId++;
      issues.push({ ...fields, id, done: false });
      query = '';
      notify('FLD-' + id + ' created', () => {
        issues = issues.filter((issue) => issue.id !== id);
      });
    } else {
      const target = issues.find((issue) => issue.id === editingId);
      if (!target) return;
      const previous = {
        text: target.text,
        group: target.group,
        priority: target.priority,
        assignee: target.assignee,
      };
      Object.assign(target, fields);
      notify('FLD-' + target.id + ' updated', () => Object.assign(target, previous));
    }
    editing = false;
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
  let theme = $state<FieldTheme>('System');
  let sync = $state(false);
  let cover = $state<FieldTheme>('System');
  onMount(() => {
    if (new URLSearchParams(location.search).get('preview') === 'cinema') demo = 'Cinema';
  });
</script>

<div class="selector">
  <FieldTabs label="Examples" items={['Workspace', 'Appearance', 'Cinema']} bind:value={demo} />
</div>
{#if demo === 'Cinema'}<Cinema {theme} />{:else}
  <div class="panel">
    <div class="preview" data-field-theme={theme}>
      <FieldCoverLight src="/meadow.webp" position="center 81%" preset={sync ? theme : cover} />
      <div class="inside">
        {#if demo === 'Workspace'}
          <div class="row">
            <h3>Field issues</h3>
            <FieldButton onclick={() => openEditor()}>
              <Plus size={18} aria-hidden="true" />Add issue
            </FieldButton>
          </div>
          <div class="row">
            <FieldSearch label="Search issues" bind:value={query} />
            <FieldSwitch label="Hide done" bind:checked={filter} />
          </div>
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
                  <button class="title" onclick={() => openEditor(issue)}>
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
          <FieldThemeSwitcher label="Workspace and Cinema theme" bind:value={theme} />
          <FieldSwitch label="Sync cover light" bind:checked={sync} />
          <div class="row">
            <span>Cover light</span>
            <FieldSelect
              label="Cover light"
              items={fieldThemes}
              disabled={sync}
              bind:value={() => (sync ? theme : cover), (v) => (cover = v)}
            />
          </div>
          <FieldSwitch label="Compact issue rows" bind:checked={compact} />
          <p class="hint">Switch to Workspace to try the new row spacing.</p>
        {/if}
      </div>
    </div>
    <small>Interactive example · Changes reset on reload</small>
  </div>
{/if}
<div class="overlays" data-field-theme={theme}>
  <FieldDialog
    title={editingId === undefined ? 'New issue' : 'Edit FLD-' + editingId}
    bind:open={editing}
  >
    <form class="editor" bind:this={editor} onsubmit={save}>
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
      <div class="actions">
        <FieldButton variant="quiet" onclick={() => (editing = false)}>Cancel</FieldButton>
        <FieldButton type="submit" disabled={!draft.text.trim()}>
          {editingId === undefined ? 'Create issue' : 'Save issue'}
        </FieldButton>
      </div>
    </form>
  </FieldDialog>
  {#if visible}
    <div class="notice">
      <FieldToast {message} action="Undo" onaction={undo} bind:open={visible} />
    </div>
  {/if}
</div>

<style>
  .overlays {
    display: contents;
  }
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
  .hint {
    text-align: center;
  }
  .group {
    --field-ring: var(--field-border);
  }
  .group:has(h4 [aria-pressed='true']) {
    --field-ring: var(--field-focus);
  }

  .selector {
    max-width: 485px;
    overflow-x: auto;
    margin-bottom: 24px;
  }
  .preview {
    overflow: hidden;
    border-radius: 20px;
    margin-bottom: 12px;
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
  .editor > :global(label) {
    width: 100%;
  }
  .actions {
    display: flex;
    flex-wrap: wrap;
    justify-content: flex-end;
    gap: 8px;
  }
  .editor .row > :global(span) {
    width: min(60%, 180px);
  }
  .row {
    flex-wrap: wrap;
  }
  @media (max-width: 780px) {
    .actions > :global(button) {
      padding-inline: 14px;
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
