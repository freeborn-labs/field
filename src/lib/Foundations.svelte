<script lang="ts">
  import tokens from './tokens.json';
  let amount = $state(55);
  const names = ['Superellipse', 'Flow', 'Expression', 'Space'];
  const prompts = [
    'Soften a corner without changing the size of an icon.',
    'Bend a line to carry focus between tabs.',
    'Give a status mark a scalloped edge.',
    'Let related controls breathe as a group.',
  ];
  function outline(power: number, depth = 0) {
    const curve = (v: number) => Math.sign(v) * Math.abs(v) ** (2 / power);
    return Array.from({ length: 160 }, (_, i) => {
      const a = (i * Math.PI) / 80;
      const r = 46 - depth * (1 + Math.cos(8 * a));
      return [80 + r * curve(Math.cos(a)), 60 + r * curve(Math.sin(a))].join(',');
    }).join(' ');
  }
</script>

<div class="grid">
  {#each names as name, i}
    <div>
      <svg viewBox="0 0 160 120" aria-hidden="true">
        {#if i === 0}
          <polygon points={outline(2 + amount / 25)} fill="#9ecff9" />
        {:else if i === 1}
          {#each [0, 1, 2, 3, 4] as n}
            <path
              d={'M 6 ' + (45 + n * 7) + ' q 37 ' + (-amount * 0.62 + n * 3) + ' 74 0 t 74 0'}
              stroke="#1878a4"
              fill="none"
              stroke-width="3"
            />
          {/each}
        {:else if i === 2}
          <polygon points={outline(2, amount / 12)} fill="#aca0f7" />
        {:else}
          {#each [-1, 0, 1] as n}
            <circle cx={80 + n * (26 + amount * 0.32)} cy="60" r="13" fill="#6b9b65" />
          {/each}
        {/if}
      </svg>
      <h3>{name}</h3>
      <p>{prompts[i]}</p>
    </div>
  {/each}
</div>
<label>
  Adjust the shapes <input type="range" bind:value={amount} /><output>{amount}%</output>
</label>
<details>
  <summary>Color tokens</summary>
  <div class="swatches">
    {#each Object.entries(tokens.colors) as [name, color]}
      <div><span style:background={color}></span>{name} <code>{color}</code></div>
    {/each}
  </div>
</details>

<style>
  .grid,
  .swatches {
    display: grid;
    grid-template-columns: repeat(4, 1fr);
    gap: 24px;
  }
  svg {
    background: #eef4f8;
    width: 100%;
    height: clamp(126px, 14vw, 210px);
    border-radius: 24px;
    padding: 18px;
    margin-bottom: 16px;
  }
  p {
    font-size: 15px;
    color: #445464;
    max-width: 26ch;
    margin-top: 6px;
  }
  label {
    display: grid;
    grid-template-columns: auto minmax(60px, 300px) 48px;
    gap: 20px;
    align-items: center;
    margin: 30px 0;
  }
  summary {
    cursor: pointer;
    padding: 12px 0;
  }
  .swatches {
    padding-top: 20px;
  }
  span {
    display: block;
    height: 56px;
    border-radius: 14px;
    box-shadow: 0 0 0 1px #1231 inset;
    margin-bottom: 8px;
  }
  code {
    font-size: 13px;
    margin-left: 6px;
  }
  @media (max-width: 780px) {
    .grid,
    .swatches {
      grid-template-columns: repeat(2, 1fr);
      gap: 20px 12px;
    }
    h3 {
      font-size: 20px;
    }
    label {
      gap: 8px;
      font-size: 14px;
    }
    code {
      display: block;
      margin: 0;
    }
  }
</style>
