# Coins & Poker Chips

Design custom **two-sided, multicolor** poker chips, challenge coins, decision coins and redeemable tokens.

## Start with a preset

**Are you all in?** prints a classic 40 mm chip. The face reads **ARE YOU / ALL IN?** in white,
and its reverse shows a gold **thumbs-up** (a filled vector traced from the supplied design). Other
starter presets include **challenge coin**, **heads / tails**, **yes / no**, **thumbs up /
thumbs down**, **coffee**, **drink**, **winner / try again**, and **go for it / wait**.

## Side A and Side B

Each face has its own artwork source, text, font, size, alignment, rotation, mirroring,
palette and file import. Choose among:

- **Text:** real, sharp font outlines. Newlines let you fit two-line phrases.
- **Icon/emoji:** search and browse the bundled library of ~1,000 filled vector icons by name or category on either face. The custom thumbs-up reference is included as a favorite. These icons are real printable shapes, not platform-dependent emoji font glyphs.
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

## Previewing both faces

The right-hand **Front · Back · Both · Turntable** panel lets you inspect the coin without
changing its printable 3MF geometry:

- **Front:** points the interactive stage at side A.
- **Back:** looks at the underside of a one-piece coin (the print bed is hidden so
  it cannot obscure the design). For separate face-up halves it shows the back disc
  from above.
- **Both:** shows two synchronized color snapshots labelled A and B alongside the
  interactive 3D view; editing either side regenerates both previews.
- **Turntable:** continuously orbits the camera over the front, side barrel and
  reverse, with no rotation baked into the STL/3MF export.

## Casino chip layout controls

The **Borders and edge** section now separates the complete chip design into
independently configurable zones:

- **Center medallion diameter** defines the space reserved for front/back artwork.
- **Outer face band:** body color, solid accent band, or alternating segments.
  Adjust its width and filament colors independently of the main core.
- **Casino edge inserts:** choose **Continuous front-to-back inserts** to turn each
  outer white spot into one true solid that crosses the front face, the
  bevel, the entire barrel and the reverse face. The classic 6/8 stripe,
  Suit Ring, Blank Tournament and Minimal Clay presets use this by default.
  The old separate face + barrel decorations remain available as
  **Separate face and barrel spots (legacy)**. Continuous inserts require
  flush multicolor inlay, and their positions/colors follow the face spot
  count, rotation and alternation controls rather than independent barrel
  segment settings.
- **Edge spots:** 0–24 rounded rectangular spots, with adjustable tangential width,
  radial length, corner radius, rotation offset and optional alternating filaments.
  Six or eight bold ivory blocks reproduce common poker-chip designs.
- **Inner ring:** off, continuous or a segmented dash ring, with independent count,
  size, corners and filament color.
- **Rim symbols:** repeated mixed card suits, individual clubs/spades/hearts/diamonds,
  pip dice or stars. Select symbol count, size, angular offset and filament color.
- **Barrel:** none, classic blocks, staggered Apache mosaics, alternating patches,
  two-row rectangles or short denomination-style markers. Customize count, dimensions,
  angular alignment, colors and overall vertical height.

These details are **real multicolor meshes** carved into the base material, not
flat graphics. The same face profile appears on both sides, but the center artwork
and its colors remain independently editable.

### Reference-inspired presets

The added presets are **Classic 6 Stripe, Classic 8 Stripe, Suit Ring, Dice Ring,
Blank Tournament, Denomination Ring, Apache Spot and Minimal Clay Style**.
The blank chips deliberately leave the center clear so you can add custom lettering,
pictures or vectors to either face.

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
- In Bambu Studio, open the downloaded **.3mf**, not a companion STL from the
  ZIP. When prompted by **Standard 3MF Import color**, map the detected chip
  colors to your loaded filaments. A gray preview or all-one-color filament
  assignment does not by itself mean the 3MF lacks colored bodies.
- The 3MF contains both standard material color references on each triangle
  and slicer-compatible part/filament metadata. Do a sliced layer/filament
  preview before printing; slicer import settings can override colors.
