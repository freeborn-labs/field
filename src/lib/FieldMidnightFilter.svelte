<script lang="ts">
  let { id }: { id: string } = $props();
</script>

<!-- Map luminance to navy shadows and silver-blue highlights. -->
<svg width="0" height="0" aria-hidden="true" style="position:absolute">
  <filter {id} color-interpolation-filters="sRGB">
    <feColorMatrix type="saturate" values="0.12" />
    <feComponentTransfer>
      <feFuncR type="table" tableValues=".01 .02 .03 .045 .07 .10 .16 .25 .58" />
      <feFuncG type="table" tableValues=".025 .04 .065 .095 .14 .20 .29 .41 .70" />
      <feFuncB type="table" tableValues=".065 .095 .15 .22 .3 .39 .51 .64 .87" />
    </feComponentTransfer>
  </filter>
</svg>
