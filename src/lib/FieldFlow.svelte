<svelte:options namespace="svg" />

<script lang="ts">
  let {
    paused,
    amount = 55,
    single = false,
    speed = 1,
    amplitude,
    wavelength,
  }: {
    paused: boolean;
    amount?: number;
    single?: boolean;
    speed?: number;
    amplitude?: number;
    wavelength?: number;
  } = $props();
  const stopped = $derived(paused || !Number.isFinite(speed) || speed <= 0);
  let ribbon = $state<SVGGElement>();
  let visible = $state(false);
  let seconds = $state(0);

  $effect(() => {
    if (!ribbon) return;
    const observer = new IntersectionObserver(([entry]) => (visible = entry.isIntersecting));
    observer.observe(ribbon);
    return () => observer.disconnect();
  });

  $effect(() => {
    if (stopped || !visible) return;
    let previous = performance.now();
    function tick(now: number) {
      seconds += (speed * Math.min(64, Math.max(0, now - previous))) / 1000;
      previous = now;
      frame = requestAnimationFrame(tick);
    }
    let frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  });
  // All strands share one curve. Only their vertical spacing varies.
  function wave(index: number, amount: number, time: number) {
    const offset = index - 2;
    const y = 60 + offset * 8;
    if (wavelength !== undefined || amplitude !== undefined) {
      const period = Number.isFinite(wavelength) ? Math.max(20, Math.min(240, wavelength!)) : 148;
      const height = Number.isFinite(amplitude)
        ? Math.max(0, Math.min(12, amplitude!))
        : amount * 0.11;
      const k = (2 * Math.PI) / period;
      const angle = (x: number) => k * (x - 6) - time * 1.5;
      const at = (x: number) => y - height * Math.sin(angle(x));
      const slope = (x: number) => -k * height * Math.cos(angle(x));
      let d = 'M6 ' + at(6);
      for (let x = 6; x < 154; x += 4) {
        const h = 4 / 3;
        d += `C${x + h} ${at(x) + h * slope(x)} ${x + 4 - h} ${at(x + 4) - h * slope(x + 4)} ${x + 4} ${at(x + 4)}`;
      }
      return d;
    }
    const strength = amount / 100;
    const sway = strength * (34 + 9 * Math.sin(time * 0.53));
    const rise = strength * 15 * Math.sin(time * 0.67);
    const drift = strength * 7 * Math.sin(time * 0.41 + 0.8);
    const spread = offset * strength * 1.2 * Math.sin(time * 0.37);
    const left = y - sway + rise + spread;
    const right = y + sway + rise - spread;
    return `M6 ${y + drift} C54 ${left} 106 ${right} 154 ${y - drift}`;
  }
</script>

<g bind:this={ribbon} stroke-linecap="round" data-paused={stopped} fill="none">
  {#each single ? [2] : [0, 1, 2, 3, 4] as n}
    <path
      class="wave"
      d={wave(n, amount, seconds)}
      vector-effect={single ? 'non-scaling-stroke' : undefined}
    />
  {/each}
</g>
