import { gzipSync, gunzipSync } from 'node:zlib'
import { cpSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'

// Keep development scripts, reference assets and the offline bundle out of the site.
const files = [
  'index.html', 'style.css', 'app.js', 'features.js', 'camera.js', 'model.js',
  'three.module.js', 'THREE-LICENSE.txt', 'apple.svg', 'finishes.jpg',
  'ports.avif', 'touch.avif', 'model'
]
mkdirSync('dist', { recursive: true })
for (const file of files) cpSync(file, 'dist/' + file, { recursive: true })

// Start geometry and module downloads while the page is still being parsed.
const geometry=readFileSync('model/scene.bin')
const compressed=gzipSync(geometry,{level:9})
if(!gunzipSync(compressed).equals(geometry))throw Error('Geometry compression failed')
writeFileSync('dist/model/geometry.gz',compressed)
const preload=`
<link rel="modulepreload" href="three.module.js">
<link rel="preload" as="fetch" crossorigin href="model/scene.gltf">
<link rel="preload" as="fetch" crossorigin data-geometry href="model/geometry.gz">`
const html=readFileSync('index.html','utf8').replace('</head>',preload+'\n</head>')
writeFileSync('dist/index.html',html)
console.log('Geometry bytes:',geometry.length,'->',compressed.length)
