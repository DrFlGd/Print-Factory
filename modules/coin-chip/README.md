# Coins & Poker Chips

Design custom **two-sided, multicolor** poker chips, challenge coins, decision coins and redeemable tokens.

## Start with a preset

**Are you all in?** prints a classic 40 mm chip. The face reads **ARE YOU / ALL IN?** in white,
and its reverse shows a gold **thumbs-up** (Tabler's MIT-licensed thumbs-up symbol). Other
starter presets include **challenge coin**, **heads / tails**, **yes / no**, **thumbs up /
thumbs down**, **coffee**, **drink**, **winner / try again**, and **go for it / wait**.

## Side A and Side B

Each face has its own artwork source, text, font, size, alignment, rotation, mirroring,
palette and file import. Choose among:

- **Text:** real, sharp font outlines. Newlines let you fit two-line phrases.
- **Icon/emoji:** selectable vector icons; the thumbs-up preset is an SVG pictogram,
  not a platform-dependent emoji font.
- **SVG vector:** any filled closed-path vector file. The SVG is stored in the project.
- **Picture:** PNG, JPG, WebP or SVG traced by the existing Prepare Image tool.
  Trace multiple colors and optionally preserve those source colors as distinct
  3MF filament bodies. Works best with logos and bold silhouettes.
- **Text + icon/image:** stacked artwork combining text and a vector or traced image.

The back face is mirrored *in the generated 3D body coordinates*, ensuring text reads
correctly when the single coin is physically flipped over. In **two separately
printable halves** mode, each side prints face-up without additional mirroring.

## Finish and color

Choose **flush multicolor inlays** (recommended), raised relief, or engraved designs.
Flush inlays are carved into the core and returned as separate color 3D bodies that
perfectly occupy those pockets. The exported **3MF contains real distinct filaments**,
not merely viewport colors or coplanar overlapping meshes. With AMS/MMU, a single
assembled coin can be printed with all colors, including the back face. Many printers
produce the cleanest second face using **Separately printable halves**.

**Separately printable halves** makes two face-up printable discs, plus a separate
alignment ring fitting the shallow grooves on their back faces. Print each disc with
its artwork facing up and the groove against the bed, then fit and glue the ring.
Because the ring is a separate physical component, it is printed on the bed as well;
no tall, unsupported peg is required. Check fit before gluing. The assembly depth
is the requested final thickness (each half is half that thick).

Styles: poker, challenge coin, decision coin and custom token. Decorate the two
rims with thin, double, rope, star or laurel designs. Poker chips have selectable
barrel edge stripes with their own filament color.

## Printing tips

- A 0.4 mm nozzle is best for artwork strokes at least 0.6 mm thick and lettering
  at least 4 mm tall; tiny islands can fail regardless of total area.
- **Flush inlay + 0 mm clearance** is the best AMS/MMU default. For printing inserts
  separately increase clearance a little (0.1–0.2 mm) and test before gluing.
- Single-piece coins with raised artwork on the underside need supports. Flush inlay
  or separately printed face-up halves are better for smooth second-side detailing.
- Save a project file to retain uploaded raster art and SVG content; share links
  do not carry embedded image payloads.
- Use the shared Print Factory Export menu for 3MF, STL, OBJ, vector outlines and ZIP.
  STL is geometry-only and cannot encode filament color; prefer 3MF for multi-color.
