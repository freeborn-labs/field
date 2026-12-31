<script lang="ts">
  let { id }: { id: string } = $props();
</script>

<!-- Map luminance to Night (#131314 / #1e1f20) charcoal shadows and soft silver highlights. -->
<svg width="0" height="0" aria-hidden="true" style="position:absolute">
  <filter {id} color-interpolation-filters="sRGB">
    <feColorMatrix type="saturate" values="0.1" />
    <feComponentTransfer>
      <feFuncR type="table" tableValues=".075 .085 .105 .13 .17 .23 .31 .42 .62" />
      <feFuncG type="table" tableValues=".075 .086 .106 .132 .175 .235 .318 .43 .64" />
      <feFuncB type="table" tableValues=".08 .092 .114 .142 .188 .25 .34 .46 .68" />
    </feComponentTransfer>
  </filter>
</svg>
