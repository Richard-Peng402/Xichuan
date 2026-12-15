// The original v03 files in models/ stay untouched. New exports go under
// models/playable/ and use the same Blender bake as the web application.
import {exportAssets} from '../tools/playable-assets.mjs'
await exportAssets()
