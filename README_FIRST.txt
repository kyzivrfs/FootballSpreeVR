FOOTBALL SPREE — WEBXR VR PROTOTYPE

This is an early VR-only WebXR scaffold, not a finished game.

RUN LOCALLY
1. Install a recent Node.js version.
2. In this folder run: npx vite --host 0.0.0.0
3. Open the HTTPS hosted page in a compatible headset browser.
   WebXR immersive sessions normally require HTTPS (localhost is an exception).

GITHUB PAGES
- Upload the contents of this folder to the repository root.
- In GitHub: Settings > Pages > Deploy from a branch > main > /(root).
- Wait for the Pages URL, then open it in the headset browser.

CONTROLS
- Enter VR using the browser's WebXR button.
- Left controller Y toggles the in-world menu (button mapping may vary).
- Point a controller ray at a menu row and press trigger to select.

CURRENT LIMITATIONS
- Prototype geometry and simple ball motion only.
- Goalkeeper only tracks laterally; no proper dive/save animation.
- No tracked avatar feet or robust kick collision yet.
- Recalibration, boot selection, and settings are placeholders.
- Map selection currently changes the scene atmosphere only.
- Not tested on a physical headset in this package.
- The supplied GLB mannequin models and logo are not included or integrated.

DEPENDENCIES
Three.js is loaded from jsDelivr CDN. Internet access is required when loading.