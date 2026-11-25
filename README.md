# Image comparison

A private, browser-only p5.js image comparison studio. No build step, account,
remote fonts, or uploads to a server are required.

## Compare images

- Start with the included, locally generated demo or choose your own images.
- Drop one image onto the left of the preview/page for **before**, or the right
  for **after**. The two upload cards also support browsing and dropping.
- Choose **Slider**, **Fade**, **Iris**, **Blinds**, or **Mosaic**. Drag the preview,
  use its arrow keys, or scrub the timeline. Play previews the looping animation.
- Edit the **Old** and **New** labels or hide them. Labels appear in the upper-left
  of their own image layer and are revealed/blended with that image.
  In Slider mode, before is on the left with its label at the top left, and
  after is on the right with its label fixed at the top right. Labels remain
  clipped to their respective images, rather than moving with the divider.
- Different source dimensions display a warning, not an error. Images fit inside
  the after image's aspect ratio without stretching; unused space is neutral.
- Swap exchanges both images and their labels.
- Enter optional **Lower-left caption** text for a fixed label over the comparison.
  It is included in every comparison mode and in exports, independently of the
  before/after label toggle. Leave it empty to hide it.

## Export

Export a WebM video using CCapture.js 1.1.0, loaded from unpkg via a script tag.
An internet connection is required to load CCapture; image processing stays local.
Exports use a complete before-to-after-to-before cycle, independent of the
current preview position. The preview divider handle is not exported.

Set **Hold** and **Transition** in seconds. The same hold duration applies to
both images. The cycle is:
before hold → transition to after → after hold → transition to before.
Transition duration applies equally to both directions. Total duration is
calculated as `2 × (hold + transition)` and must be 0.5–30 seconds.
Zero holds skip the pause; a zero transition makes an instantaneous cut.
Defaults are 1 second per hold and 1.5 seconds per transition, for a five-second cycle.

Choose **Linear**, **Ease-in-out** (sinusoidal), or **Ease-out** (cubic).
The curve is applied to progress toward the destination in both directions:
ease-out moves quickly at the start and slows down into either the new or old
image. Preview, timeline scrubbing, and export use the same timing settings.
Dragging the preview directly adjusts the paused comparison, even with cuts.
Invalid timing pauses playback and displays an error until corrected.

Choose frame rate (10, 20, 24, 25, 30, 50, or 60 fps; default **60 fps**) and
resolution. Original resolution defaults to the **after image's dimensions**;
HD presets preserve its aspect ratio, and custom dimensions allow a different
output shape. Frame count is rounded to the nearest whole frame; holds and
transitions are sampled at the selected frame rate.

CCapture captures a fixed number of frames independently of rendering speed.
The output filename uses the longest case-sensitive common prefix of the two
input filenames, excluding their final file extensions. If that prefix has
at least five characters, `comparison` is appended directly; otherwise the
name is `comparison.webm`. For example, `diagram_old.png` and `diagram_new.jpg`
produce `diagram_comparison.webm`. Looping is controlled by the playback app.
Chrome or Edge is recommended because the encoder requires canvas WebP support.
PowerPoint support for WebM varies; conversion to MP4 may be necessary.
Source animation, if any, is treated as a static image. Export settings and
uploads are locked while encoding.
An export overlay shows the captured-frame count and progress bar. At 100%,
all frames have been captured; the overlay stays open while WebM finalization
finishes, then closes on download or error. It is not included in the video.

Export dimensions are limited to 4096 pixels per side. The GIF-specific raw
frame buffering limit no longer applies: CCapture encodes frames into WebM
as they are rendered. Large videos can still consume significant memory;
reduce resolution or duration if encoding fails. Keep the tab open until the
download finishes.

## Getting Started

Open `index.html` in a modern browser, or serve the folder locally as below.

## Running Locally

For projects with media files, use a local server:

```bash
# Using Python
python -m http.server 8000

# Using Node.js
npx http-server

# Using VS Code Live Server extension
# Right-click index.html -> "Open with Live Server"
```

## Resources

- [p5.js Reference](https://p5js.org/reference/)

## Tests

Run the timing tests with Node.js: `node --test tests/timing.test.js`.
