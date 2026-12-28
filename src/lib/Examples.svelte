<script lang="ts">
  import FieldTabs from './FieldTabs.svelte';
  import FieldButton from './FieldButton.svelte';
  import FieldSwitch from './FieldSwitch.svelte';
  let demo = $state('Workspace'),
    compact = $state(false),
    filter = $state(false),
    title = $state('');
  let issues = $state(
    ['Refine the focus ring', 'Tune page transitions', 'Build the color picker'].map((text, i) => ({
      text,
      done: i === 1,
    })),
  );
  let album = $state('Daylight');
  const moods: Record<string, string> = {
    Daylight: 'none',
    Dusk: 'sepia(.5) hue-rotate(305deg) saturate(1.6)',
    Midnight: 'brightness(.42) saturate(1.5) hue-rotate(26deg)',
  };
</script>

<div class="selector">
  <FieldTabs label="Examples" items={['Workspace', 'Appearance']} bind:value={demo} />
</div>
<div class="panel">
  <div class="preview">
    <div class="sky" style:filter={moods[album]}></div>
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
              issues.push({ text: title.trim(), done: false });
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
          <FieldButton type="submit" disabled={!title.trim()}>Add issue</FieldButton>
        </form>
        {#each issues as issue, i}
          {#if !filter || !issue.done}
            <label class={['issue', { compact }]}>
              <input type="checkbox" bind:checked={issue.done} /><small>FLD-{104 + i}</small><span>
                {issue.text}
              </span>
            </label>
          {/if}
        {/each}
        {#if filter && issues.every((issue) => issue.done)}<p>All issues complete.</p>{/if}
        <small aria-live="polite">
          {issues.filter((issue) => issue.done).length} of {issues.length} complete
        </small>
      {:else}
        <h3>Appearance</h3>
        <div class="row">
          <label for="sky">Cover light</label>
          <select id="sky" bind:value={album}>
            {#each Object.keys(moods) as name}<option>{name}</option>{/each}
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
    height: clamp(110px, 16vw, 225px);
    position: relative;
    background: url(/field.webp) center 68% / cover;
    transition: filter 0.55s;
  }
  .sky::after {
    content: '';
    position: absolute;
    inset: 68% 0 0;
    background: url(/field.webp) center bottom / auto 790% no-repeat;
  }
  .inside {
    padding: clamp(16px, 3vw, 44px);
    display: grid;
    gap: 16px;
  }
  .issue {
    display: flex;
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
    accent-color: var(--focus);
    width: 20px;
    height: 20px;
    flex-shrink: 0;
  }
  input:checked ~ span {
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
    .issue small {
      display: none;
    }
    .panel {
      padding: 10px;
    }
  }
</style>
