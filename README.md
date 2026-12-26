# Aurelle of Tampines 3D (unofficial)

Backup of an unofficial interactive 3D model of Aurelle of Tampines. It is not made or endorsed by the developer or HDB, and every figure in it, including traffic noise, is an estimate.

## Open it

Serve this folder with any web server, for example `python3 -m http.server`, then open it in a recent browser while online: Three.js and the font load from public servers. It draws with WebGPU where available and WebGL 2 otherwise.

Opening `index.html` straight from disk shows the estate, but the walk-in homes need the `home/` folder and a web server.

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
| `src/fac2.js` | Clubhouse, pods, playground |
| `src/pav.js` | Waterside pavilions, walkway, walls and genset cage (`pav.json`, traced by `tools/fp/pav.py`) |
| `src/facs.js` | Names and places of all facilities (`facs.json`, read off the site plan by `tools/fp/facs.py`) |
| `src/far.js` | Condos, houses and roads across the TPE |
| `src/walk.js` | Walk mode |
| `src/indoor.js` | Walk-in homes for all nine unit types, plain and mirrored, with sunlight indoors |
| `src/studio.js` | Furnish it: opens the design tool in `home/` and brings the layout back |
| `src/ui.js` | Panel, unit lookup, sun and time of day, picture quality |
| `src/assemble.py`, `src/aerial.txt` | Joins the parts into one page, and the opening viewpoint |
| `home/` | Interiors, furniture and the built design tool. Its source is kept in a separate repository |
| `index.v1.src.html` | First version. The build takes the traced plan data and noise calculation from it, so keep it |
| `stacks2.json` | Outline, balcony, unit type and window bays of all 56 stacks |
| `homes.json` | Rooms, viewpoints and outer walls of each walk-in home |
| `near.json`, `far.json` | Tenet, HDB blocks and Parktown Residence; the buildings across the TPE |
| `ntab2.json`, `ntab.js` | Traffic noise table, and the script that recalculates it (`node ntab.js new`) |
| `ground2.webp`, `shrubs.json`, `pools_auto.json` | Ground image, planting positions and pool shapes |
| `tools/` | Working scripts that made the data files. Kept for reference: some expect images and folders that are not in this repository |

HDB floor counts: HDB Property Information, data.gov.sg.
Surrounding building outlines and roads: © OpenStreetMap contributors.
