# SANKHYA SUTRA

A responsive Class 10 Mathematics website for Sanjay Malviya. It uses semantic HTML, CSS, vanilla JavaScript, and a locally stored Three.js runtime for the interactive geometry studio.

## Project files

- `index.html` contains the page content and metadata.
- `css/style.css` contains the lightweight base styles.
- `css/experience.css` contains the full-page visual system and responsive layouts.
- `js/script.js` handles mobile navigation, scroll reveals, and the benefit carousel.
- `js/geometry-scene.js` runs the interactive Three.js geometry studio.
- `assets/vendor/three/` contains the locally stored Three.js runtime and glTF loader.
- `assets/models/` contains the downloaded, licensed glTF models used by the studio.
- `start-site.bat` starts a local preview server.

## Preview the website

Three.js modules and 3D model files need an HTTP origin, so double-clicking `index.html` will not start the 3D studio. Double-click `start-site.bat`, keep its window open, then visit `http://127.0.0.1:8000` in your browser. Press Ctrl+C in the server window when you finish. The preview works offline after the project files have been downloaded.

## Brand images

The supplied channel logo is stored at `assets/channel-logo.jpg`. The portrait is an optimized 800 by 1000 JPEG at `assets/teacher-photo.jpg`. Replace those local files to update the images.

## Edit the site

Update page text in `index.html`. Teacher introduction copy and topic chips are marked as editable. Adjust colors, spacing, or layouts in `css/experience.css`; the site uses local system fonts and makes no remote font requests. Keep the supplied YouTube URL on all channel links.

## Performance and accessibility

The 3D renderer caps pixel density, renders only while the model is visible, pauses when the tab is hidden, and respects reduced motion. If WebGL is unavailable, the rest of the website remains usable. The card carousel keeps native touch scrolling and CSS snap. Navigation and model controls have keyboard support and visible focus rings. Three.js and the GLB files load locally without runtime CDN requests.
