# Three.js 0.147.0 (vendored, unchanged)

The 3D library for GameHub's 3D games (The Wandering Box; Kintsugi later). Copied in from the
npm package `three@0.147.0` (https://github.com/mrdoob/three.js, tag `r147`), not changed, so it
can never disappear or change under us. MIT licence: see `LICENSE`.

| File | From the package | SHA-256 |
|---|---|---|
| `three.module.js` | `build/three.module.js` | `28f87024313146033cae1e2315421c5cc164a20ad82747e6928adc0e5260f6d2` |
| `addons/RoomEnvironment.js` | `examples/jsm/environments/RoomEnvironment.js` | `ab8e9180112ab45255244f57172e2626a9850538bc34127520236865753625f5` |

The add-ons import `'three'`, so a page using them maps it first:

```html
<script type="importmap">
  { "imports": { "three": "/shared/vendor/three-0.147.0/three.module.js" } }
</script>
```

Add more add-ons (for example `GLTFLoader.js` for Blender models) from the same package version
only, unchanged, with a row here.
