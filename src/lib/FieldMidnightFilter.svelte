<script lang="ts">
  let { id }: { id: string } = $props();
</script>

<!-- Map luminance to deep Night (#131314) charcoal shadows and restrained silver highlights. -->
<svg width="0" height="0" aria-hidden="true" style="position:absolute">
  <filter {id} color-interpolation-filters="sRGB">
    <feColorMatrix type="saturate" values="0.08" />
    <feComponentTransfer>
      <feFuncR type="table" tableValues=".03 .045 .065 .09 .12 .16 .21 .28 .42" />
      <feFuncG type="table" tableValues=".03 .046 .066 .092 .123 .164 .216 .29 .43" />
      <feFuncB type="table" tableValues=".033 .05 .07 .098 .13 .174 .23 .31 .46" />
    </feComponentTransfer>
  </filter>
</svg>
