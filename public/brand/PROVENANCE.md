# Asset provenance

Primary wordmark and Manta use the previously selected raster originals; approved originals remain byte-for-byte copies in 00-originals. Exports apply canvas trimming, downscaling and format encoding only.

The light-surface wordmark color adaptation and transparent VR extraction were prepared with the built-in image tool using these instructions:

## Light-surface wordmark
Preserve the VolumeRail letter contours, spacing, baseline and distinctive R. Keep the acid-lime V and red R terminal. Change the silver body of the remaining letters and R upper part to graphite #101719 for use on white. Remove background residue and output genuine transparent alpha. No new typography or other objects.

## VR extraction
Extract only the central VR monogram from the approved avatar. Remove the dark background and all decorative diagonal rails. Preserve the frontal lime V, satin-silver R, opening and red diagonal terminal. Output genuine transparent alpha with no plaque, floor or shadow.

These raster adaptations are supplied alongside the untouched originals. They are not an editable vector master or a 3D model.

The extracted VR monogram was the site's icon until 28 December 2026. No page uses it any more.

## The mark of 28 December 2026

One line of the rail draws a V and ends in one red payment. It was drawn for this site: `design/mark/mark.mjs` holds the drawing and writes the vector files beside it and the icons in `app/`.

- `favicon.ico`, `icon.svg` and `icon.png` use a version for small sizes, with a thicker line on whole pixels.
- `apple-icon.png` is the full mark as an object, from `design/mark/tile.webp`, a Blender picture of the same drawing.

The wordmark is unchanged and stays the name's main form.

## Manta motion atlas v2

`manta-poses-v2.webp` is a new six-pose, 3-by-2 transparent atlas generated with the built-in ImageGen tool using the approved original Manta and the supplied `08-manta-storyboard.png` as references. It is a pre-rendered character asset, not an existing asset from the original handoff and not a GLB. The source PNG is retained in `design/manta/pose-atlas-source.png`; the exact prompts and cleanup request are in `docs/manta-asset-prompt.md`. The web export applies only proportional downscaling to 960×640 and WebP encoding. The original posters and wordmark remain available unchanged.

## Exports of 25 December 2026

These files apply only canvas trimming, resizing and WebP encoding to supplied originals:

- `wordmark-wide.webp`: 1720 px wide, from `00-originals/volumerail-wordmark-approved.png`. The large wordmark in the footer.
- `wordmark-paper.webp`: 560 px wide, from the supplied light-surface wordmark. Used on paper surfaces.

`app/opengraph-image.png` is a photograph of the first screen of the home page. The rail, the phone and the Manta on it are drawn by the site's code; that Manta is a surface modelled after the approved image, with the same colours, eyes and red tail tip.

## Rendered pictures

`public/stills/*` were made for this site: scenes built by `design/rail/stills.py` and rendered with Blender's Cycles. No stock pictures, no picture generator. The countries stand on their outlines from Natural Earth (public domain), simplified in `design/rail/countries.json`; their steps rise roughly where the mountains are and do not show measured heights. `hero-flat*.webp` are photographs of the site's own first screen for browsers without WebGL. The `.avif` files are lighter copies made by `scripts/light-pictures.mjs`.
