<script lang="ts">
  let { id }: { id: string } = $props();
</script>

<!-- Map daylight cover into deep charcoal-twilight Night exposure while keeping glass highlights luminous. -->
<svg width="0" height="0" aria-hidden="true" style="position:absolute">
  <filter {id} color-interpolation-filters="sRGB">
    <feColorMatrix type="saturate" values="0.88" />
    <feComponentTransfer>
      <feFuncR type="table" tableValues=".02 .06 .15 .25 .36 .48 .62 .77 .91" />
      <feFuncG type="table" tableValues=".022 .064 .156 .26 .374 .495 .635 .782 .92" />
      <feFuncB type="table" tableValues=".028 .076 .175 .285 .405 .53 .668 .81 .94" />
    </feComponentTransfer>
  </filter>
</svg>
