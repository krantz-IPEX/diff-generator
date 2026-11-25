# Image Shift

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
  In Slider mode, before is on the left and after is on the right; each label
  sits at the upper-left of its visible region.
- Different source dimensions display a warning, not an error. Images fit inside
  the after image's aspect ratio without stretching; unused space is neutral.
- Swap exchanges both images and their labels.

## Export

Export a seamlessly looping GIF using the GIF encoder bundled with p5.js.
Exports use a complete before-to-after-to-before cycle, independent of the
current preview position. The preview divider handle is not exported.

Choose duration (0.5–30 seconds), frame rate (10, 20, 25, or 50 fps), and
resolution. Original resolution defaults to the **after image's dimensions**;
HD presets preserve its aspect ratio, and custom dimensions allow a different
output shape. Frame count is rounded to the nearest whole frame.

GIF timing is limited to hundredths of a second; the available frame rates
have exact GIF frame delays. GIF can be inserted as an image in PowerPoint and
animates in Slide Show mode, though playback speed varies between applications.
Source animation, if any, is treated as a static image. Export settings and
uploads are locked while encoding.

To avoid excessive memory use from p5's buffered GIF encoder, export dimensions
are limited to 4096 pixels per side and 64 million total frame pixels
(`width × height × frames`). Larger exports show an actionable message; lower
resolution, duration, or frame rate and retry. Keep the tab open until the
download finishes. All image processing happens locally.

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
