# Aurelle of Tampines 3D (unofficial)

Backup of an unofficial interactive 3D model of Aurelle of Tampines. It is not made or endorsed by the developer or HDB, and every figure in it, including traffic noise, is an estimate.

## Open it

`index.html` is the whole page. Open it in a recent browser while online: Three.js and the font load from public servers. It draws with WebGPU where available and WebGL 2 otherwise.

## Rebuild it

```
cd src
python3 assemble.py
```

This writes `index.src.html` and `index.html` in the top folder. It needs only Python 3.

| File | What it is |
| --- | --- |
| `src/head.html` | Page layout and styles |
| `src/m1.js` | Renderer, sky, ground, water, trees, blocks |
| `src/fac2.js` | Clubhouse, pavilions, pods, playground |
| `src/walk.js` | Walk mode |
| `src/ui.js` | Panel, unit lookup, sun, picture quality |
| `src/assemble.py` | Joins the parts into one page |
| `src/aerial.txt` | Opening viewpoint |
| `index.v1.src.html` | First version. The build takes the traced plan data and noise calculation from it, so keep it |
| `ground2.webp`, `shrubs.json` | Ground image and planting positions |

Surrounding building outlines and roads: © OpenStreetMap contributors.
