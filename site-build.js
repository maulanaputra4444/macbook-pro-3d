import { cpSync, mkdirSync } from 'node:fs'

// Keep development scripts, reference assets and the offline bundle out of the site.
const files = [
  'index.html', 'style.css', 'app.js', 'features.js', 'camera.js', 'model.js',
  'three.module.js', 'THREE-LICENSE.txt', 'apple.svg', 'finishes.jpg',
  'ports.avif', 'touch.avif', 'model'
]
mkdirSync('dist', { recursive: true })
for (const file of files) cpSync(file, 'dist/' + file, { recursive: true })
