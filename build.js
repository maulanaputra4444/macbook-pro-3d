import fs from 'node:fs'
const read=file=>fs.readFileSync(file,'utf8')
const base64=file=>fs.readFileSync(file).toString('base64')
const uri=(file,type)=>'data:image/'+type+';base64,'+base64(file)
const gltf=JSON.parse(read('model/scene.gltf'))
const data={gltf,bin:base64('model/scene.bin'),images:gltf.images.map(({uri:path})=>uri('model/'+path,path.split('.').pop()))}
const three=read('three.module.js').replace(/export \{([^}]+)\}\s*$/,(_,names)=>
  'return {'+names.split(',').map(n=>n.split(' as ').reverse().join(':')).join(',')+'}')
const code=['model.js','camera.js','features.js','app.js'].map(file=>read(file).replace(/^import .+$/gm,'').replace(/^export /gm,'')).join('\n')
const script='const T=(()=>{'+three+'})();\n globalThis.showroomData='+JSON.stringify(data)+';\n'+code
const html=read('index.html')
 .replace('apple.svg',uri('apple.svg','svg+xml'))
 .replaceAll('touch.avif',uri('touch.avif','avif'))
 .replaceAll('ports.avif',uri('ports.avif','avif'))
 .replaceAll('finishes.jpg',uri('finishes.jpg','jpeg'))
 .replace('<link rel="stylesheet" href="style.css">','<style>'+read('style.css')+'</style>')
 .replace('<script type="module" src="app.js"></script>',()=>'<script type="module">\n/*'+read('THREE-LICENSE.txt')+'\n'+read('model/license.txt')+'*/\n'+script.replace(/<\/script/gi,'<\\/script')+'</script>')
new Function(script)
fs.writeFileSync('Showroom.html',html)
