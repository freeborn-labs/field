<script lang="ts">
  import { onMount } from 'svelte';
  let { video }: { video: HTMLVideoElement } = $props();
  let rows = $state<Record<string, string>>({});
  onMount(() => {
    function sample() {
      const quality = video.getVideoPlaybackQuality?.();
      const ranges = video.buffered;
      const now = video.currentTime;
      let ahead = 0;
      for (let i = 0; i < ranges.length; i++) {
        if (ranges.start(i) <= now && now <= ranges.end(i)) ahead = ranges.end(i) - now;
      }
      rows = {
        Source: video.videoWidth
          ? video.videoWidth + ' × ' + video.videoHeight
          : 'Waiting for media',
        Viewport: video.clientWidth + ' × ' + video.clientHeight,
        'Frames dropped': quality
          ? quality.droppedVideoFrames + ' / ' + quality.totalVideoFrames
          : 'Unavailable',
        'Buffered ahead': ahead.toFixed(2) + ' s',
        Playback: now.toFixed(2) + ' s · ' + video.playbackRate + '×',
        Audio: video.muted ? 'Muted' : Math.round(video.volume * 100) + '%',
      };
    }
    sample();
    const timer = setInterval(sample, 500);
    return () => clearInterval(timer);
  });
</script>

<dl>
  {#each Object.entries(rows) as [name, value]}
    <dt>{name}</dt>
    <dd>{value}</dd>
  {/each}
</dl>

<style>
  dl {
    display: grid;
    grid-template-columns: auto 1fr;
    gap: 8px;
    margin: 4px 0 8px;
    font-size: 13px;
    font-variant-numeric: tabular-nums;
  }
  dt {
    color: var(--video-secondary);
  }
  dd {
    text-align: right;
    margin: 0;
  }
</style>
