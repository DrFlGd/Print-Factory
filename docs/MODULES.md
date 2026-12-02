# Writing a module

```
pnpm new:module bag-tag "Bag Tag"
pnpm install && pnpm dev     # open http://localhost:5173/#/m/bag-tag
```

That copies `tools/module-template` to `modules/bag-tag`: a working rounded plate to
change into your generator.

## Files

| File | What |
| --- | --- |
| `module.json` | Name, summary, version, engine, process, export formats, category, tags. |
| `params.json` | The settings. The form, presets, share links and project files all read it. |
| `presets.json` | Named starting points; `values` only lists what differs from the defaults. |
| `README.md` | Shown as "About this generator". Say what each group does and what to print it in. |
| `src/build.ts` | Settings in, `BuildResult` out. Runs in a worker and in Node tests. No DOM. |
| `src/worker.ts` | `serve(build)`, two lines. |
| `src/index.ts` | `defineModule({...})`: wires the files together, plus optional `ui`, `migrate`, `fileName`. |
| `tests/*.test.ts` | Geometry tests in Node. |

## Parameters

```json
{ "name": "width", "label": "Width", "type": "number", "default": 60, "min": 10, "max": 200,
  "step": 0.5, "unit": "mm", "group": "Size", "description": "One sentence of help." }
```

- Types: `number`, `integer`, `boolean`, `enum` (with `options` and `widget`: select,
  segmented or cards), `string` (`multiline`, `maxLength`), `color` (`palette` of
  swatches), `font` (a font id from `@pf/text`), `vector`.
- `showIf`: an expression over other parameters, such as `"layers == 3"` or
  `"shape != 'none' && hole"`. Hidden values are kept.
- `advanced: true` folds the field under "More settings".
- `clearance: true` on a number that is a gap between fitting parts: builds get it with
  the printer's fit offset from Settings added.
- `draft`: the value builds use while a slider is dragged, usually the coarsest option of
  a mesh-detail setting (`"draft": "draft"`). The full build follows on release.
- `groups` entries can be objects: `{ "name": "Size", "summary": "{width} × {height} mm",
  "collapsed": true }`. The summary sits under the heading (enum labels, colour swatches;
  a ` · ` part is dropped when its parameter is hidden). `collapsed` folds the section on a
  first visit; `"numbered": true` beside `groups` numbers the sections. For summaries
  that need code, `defineModule({ summaries(values) { … } })`.
- A group object can be `optional: { "param": "text2", "add": "Add text" }`: the section
  stays hidden while that parameter has its default, an "Add text" button after the run of
  such sections shows the next one, and Remove puts the parameter back.
- Write help (`description`) for at least a fifth of the visible settings; the house-style
  test checks it. Help shows one line until the field is hovered or in use.
- Units are `mm`, `deg`, `%`, `x`, `u` or `s` (the form shows `deg` as °).
- Presets take a `category`; with 6 or more presets the shell shows a template gallery,
  tabbed by the manifest's `gallery.categories` (`gallery.view`: `iso` or `top`;
  `gallery.parts: "preview"` pictures the preview parts, such as an assembled kit whose
  pieces print with the design face down). Take
  its pictures with `pnpm build && pnpm shots --presets <id>`, then `pnpm gen`.
- Lengths are always millimetres; the shell converts for display when the user picks
  inches.

## The build

```ts
export async function build(ctx: ManifoldContext<Params>): Promise<BuildResult> {
  const p = ctx.params;
  const t = await text(p.font, p.label, { capHeight: p.size });   // @pf/text
  const plate = ctx.cs([roundedRect(w, h, r)]);                     // contours → section
  const body = ctx.extrude(plate, p.thickness);                     // section → solid on the bed
  const letters = ctx.extrude(ctx.cs(t.contours), 1, p.thickness);
  return { parts: [ctx.part(body, 'Plate', p.baseColor), ctx.part(letters, 'Text', p.textColor)].filter(Boolean) };
}
```

- Put parts that print as one object in the same `group` (one filament per part); give
  separate objects different groups. Use `role: 'preview'` for things shown but not
  exported (a pen in a pen topper).
- Return `diagnostics` for anything the user should know: `info` (how to print it),
  `warning` (probably not what they want), `error` (blocks export).
- Return `drawing` for laser and 2D output; the shell shows a Drawing view and offers SVG
  and DXF.
- Give a warning or error `param` (a name or a list) when one setting causes it: the form
  outlines that field and the message offers Show setting.
- Throwing is fine: the shell shows the message and keeps the last good model.
- `ctx.printer` is the printer from Settings: `bed` [x, y, height], `nozzle`,
  `layerHeight`, `material`, `slots` (colours loaded at once) and `fitOffset`.
  `ctx.fit(c)` adds the fit offset to a clearance the schema can't mark (an enum's mm).
  `ctx.draft` is true while a slider is dragged. Leave the bed check, the colour-slot
  warning and the weight and time estimate to the shell.

## The manifest's extras

- `added` / `updated`: the app version the module arrived in or changed a lot in. The hub
  shows New or Updated for two minor versions.
- `related`: `[{ "id", "name", "why" }]`, other generators to consider, linked beside
  About this generator.
- `optionPictures`: `[{ "param", "with"?, "view"? }]`, choice cards (`widget: cards`) that
  show a picture of each option. `pnpm build && pnpm shots --options <id>` renders them into
  `options/<param>/<value>.webp`, then `pnpm gen`.
- `view: '2d'` opens the Drawing view first (laser modules).
- `backlit: true` offers Lit from behind in the 3D view (`'open'` starts in it): the model
  glows as a printed wall does with a light behind it.

## Extra UI

A picture-based module needs one line: `imageInput` adds the Picture panel (choose or
drop an image, Prepare Image dialog, traced preview, Adjust, Remove) and stores the result
as the `image` input.

```ts
import { imageInput } from '@pf/shell';

ui: (api) => imageInput(api, { maxColors: 6 }),
```

The build reads `ctx.inputs.image` (`{ width, height, silhouette, regions: [{ color,
contours }] }`, contours in px, Y up) and should still build something sensible without it.

Anything else goes in a panel of its own:

```ts
ui(api) {
  const panel = api.panel({ title: 'Extras' });
  panel.append(h('button', { class: 'pf-btn', onclick: () => api.set('size', 100) }, 'Make it 100 mm'));
  return () => {/* teardown */};
}
```

`api.addExport({ label, hint, run(result) })` adds a download to the Export panel (a 1:1
PDF template), so modules don't need a download panel of their own.

`api.setInput` hands data that is not a parameter to the build (`ctx.inputs`) and keeps it
in project files and autosave. `api.onDrop` receives files dropped on the generator.

## Checks

`tools/tests/modules.test.ts` builds every module with its defaults and every preset,
validates the schema and presets, and requires a README. `pnpm test:browser` loads each
module in Chromium, builds, screenshots and exports.
