# Touch Beyond Limits

An interactive Three.js showroom for a 14-inch MacBook Pro touchscreen concept. This is a concept visualization. The interest form is a local simulation and does not send or store submissions.

## Development

With Node.js 20 or newer, run npm start and open http://127.0.0.1:5173. The project includes all runtime dependencies and assets.

- npm test checks geometry, camera controls, the floating display marker, feature cards and simulated form.
- npm run build copies the deployable site to dist/.
- npm run offline creates a self-contained Showroom.html for local viewing.

## Vercel

Import the GitHub repository, use the repository root, and keep the settings in vercel.json. The build command is npm run build and the output directory is dist. No environment variables are required.

## Controls

Drag to orbit, pinch or scroll over the model to zoom, and press R or 0 to reset. Tap the display to create a ripple. Select the + marker for specifications. Use Features to jump to the cards.

## Credits

Three.js r170 is included under the MIT license in THREE-LICENSE.txt. The model is MacBook Pro 14-inch M5 by Apple User on Sketchfab. See model/license.txt for model attribution and terms. The static loader is tailored to this model. Product images and branding are from the supplied project.
