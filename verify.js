import * as T from './three.module.js'
import { assemble } from './model.js'
import { initial, positionCamera, controls } from './camera.js'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const g=JSON.parse(fs.readFileSync('model/scene.gltf'))
const {group,screen,finish}=assemble(g,fs.readFileSync('model/scene.bin').buffer,g.images.map(()=>new T.Texture()))
const cam=new T.PerspectiveCamera()
assert.equal(group.children.length,44)
for(const mesh of group.children) {
  const a=mesh.geometry.attributes.position
  assert.ok(mesh.geometry.index.array.every(i=>i<a.count))
  assert.ok(a.array.every(Number.isFinite))
}
const black=group.children[0].material.color.getHex()
finish(true)
assert.notEqual(group.children[0].material.color.getHex(),black)
finish(false)
assert.equal(group.children[0].material.color.getHex(),black)
for(const [w,h] of [[1440,900],[1366,768],[1024,768],[390,844],[375,667],[844,390]]){
  positionCamera(cam,initial,w,h)
  const v=new T.Vector3(),box=new T.Box3()
  for (const mesh of group.children) {
    const a=mesh.geometry.attributes.position
    for (let i=0;i<a.count;i++) box.expandByPoint(v.fromBufferAttribute(a,i).applyMatrix4(mesh.matrixWorld).project(cam))
  }
  assert.ok(box.min.x>-1 && box.max.x<1 && box.min.y>-1 && box.max.y<1)
  const ray=new T.Raycaster()
  ray.setFromCamera({x:0,y:0},cam)
  assert.equal(ray.intersectObjects(group.children)[0].object,screen)
  console.log(w,h,'model bounds in px',[(1+box.min.x)*w/2,(1-box.max.y)*h/2,(1+box.max.x)*w/2,(1-box.min.y)*h/2].map(Math.round))
}
let render, view, taps=0
const buttons={'#plus':{},'#minus':{},'#reset':{}}
const canvas={setPointerCapture(){},addEventListener(k,f){this[k]=f}}
Object.assign(globalThis,{innerWidth:1280,innerHeight:800,window:{addEventListener(){}},
  document:{querySelector:k=>buttons[k]},matchMedia:()=>({matches:true}),
  requestAnimationFrame:f=>{render=f;return 1}})
controls(canvas,v=>view={...v},()=>taps++)
const point=(pointerId,clientX,clientY=0)=>({pointerId,clientX,clientY,button:0})
canvas.onpointerdown(point(1,0))
canvas.onpointermove(point(1,80,30))
canvas.onpointerup(point(1,80,30))
render(1)
assert.notEqual(view.yaw,initial.yaw)
assert.notEqual(view.pitch,initial.pitch)
assert.equal(taps,0)
buttons['#plus'].onclick()
render(2)
assert.equal(view.zoom,1.2)
buttons['#minus'].onclick()
render(3)
assert.equal(view.zoom,1)
canvas.onpointerdown(point(1,0))
canvas.onpointerdown(point(2,100))
canvas.onpointermove(point(2,200))
render(4)
assert.equal(view.zoom,2)
canvas.onpointerup(point(1,0))
canvas.onpointerup(point(2,200))
canvas.wheel({preventDefault(){},deltaY:100})
render(5)
assert.ok(view.zoom<2)
buttons['#reset'].onclick()
render(6)
assert.deepEqual(view,initial)
canvas.onpointerdown(point(1,20))
canvas.onpointerup(point(1,20))
assert.equal(taps,1)
console.log('Passed geometry, framing, finish, touch, orbit, zoom and reset checks')

const {screenMarker}=await import('./camera.js')
const projectMarker=screenMarker({screen,group})
for(const [w,h] of [[375,667],[1440,900]]) {
  for(const zoom of [.65,1,1.5]){
    positionCamera(cam,{...initial,zoom},w,h)
    const marker=projectMarker(cam)
    assert.ok(marker)
    const pick=new T.Raycaster()
    pick.setFromCamera(marker,cam)
    assert.equal(pick.intersectObjects(group.children)[0].object,screen)
  }
  positionCamera(cam,{...initial,yaw:Math.PI},w,h)
  assert.equal(projectMarker(cam),null)
}
console.log('Screen marker follows the display and hides behind the lid')
const {calloutLayout}=await import('./camera.js')
for(const [w,h,cw,ch] of [[1440,900,256,170],[1024,768,256,170],[768,1024,256,170],[375,667,228,119],[320,568,228,119],[844,390,228,119]]){
  for(const yaw of [-1,-.51,0,.7])for(const zoom of [.65,1,1.5,2]){
    positionCamera(cam,{...initial,yaw,zoom},w,h)
    const pos=projectMarker(cam)
    if(!pos)continue
    const x=(1+pos.x)*w/2,y=(1-pos.y)*h/2
    const {left,top,dx,dy}=calloutLayout(x,y,w,h,cw,ch)
    assert.ok(left>=0 && left+cw<=w && top>=0 && top+ch<=h)
    assert.ok(x<left-21 || x>left+cw+21 || y<top-21 || y>top+ch+21)
    const edgeX=Math.abs(x+dx-left-cw/2),edgeY=Math.abs(y+dy-top-ch/2)
    assert.ok(Math.abs(Math.max(edgeX/(cw/2),edgeY/(ch/2))-1)<.001)
  }
}
console.log('Floating specs card fits and connector meets its edge')

canvas.wheel({clientX:4,clientY:420,preventDefault(){assert.fail('edge should scroll')}})
window.scrollY=140
canvas.wheel({clientX:640,clientY:420,preventDefault(){assert.fail('partial stage should scroll')}})
window.scrollY=0

// Exercise the same feature and demo handlers with a minimal dialog fixture.
const {setupFeatures}=await import('./features.js')
const html=fs.readFileSync('index.html','utf8')
assert.match(html,/required type="email"/)
assert.match(html,/required maxlength="80" pattern=".*?"/)
const element=()=>{
  const children=new Map()
  return {
    querySelector(key){
      if(!children.has(key))children.set(key,element())
      return children.get(key)
    },
    showModal(){this.open=true},
    close(){this.open=false;this.onclose?.()},
    reset(){this.cleared=true},
    focus(){this.focused=true}
  }
}
const page=element()
const cards=[...html.matchAll(/class="feature"[^>]*data-copy="([^"]+)">\s*<img src="([^"]+)"[^>]*>\s*<span><small>([^<]+)<\/small><strong>([^<]+)/g)].map(([,copy,src,label,title])=>{
  const card=element()
  card.dataset={copy}
  assert.ok(fs.existsSync(src))
  card.querySelector('img').src=src
  card.querySelector('small').textContent=label
  card.querySelector('strong').textContent=title
  return card
})
assert.equal(cards.length,3)
const ctas=[...html.matchAll(/ data-interest /g)].map(()=>element())
assert.equal(ctas.length,3)
page.querySelectorAll=selector=>selector==='.feature'?cards:ctas
setupFeatures(page)
const get=s=>page.querySelector(s)
const detail=get('#feature-detail'),interest=get('#interest'),demo=get('#demo')
for(const [i,card] of cards.entries()){
  card.onclick()
  assert.ok(detail.open)
  assert.equal(detail.querySelector('h2').textContent,card.querySelector('strong').textContent)
  assert.equal(detail.querySelector('p').textContent,card.dataset.copy)
  get('#finish').textContent=i===0?'Space Black':'Silver'
  ctas[i].onclick()
  assert.ok(interest.open && !detail.open)
  assert.equal(get('#preference').value,get('#finish').textContent)
  let cancelled=false
  demo.onsubmit({preventDefault(){cancelled=true}})
  assert.ok(cancelled && demo.cleared && demo.hidden && !get('#confirmation').hidden)
  get('#done').onclick()
  assert.ok(!interest.open && !demo.hidden && get('#confirmation').hidden)
}
console.log('Passed page scrolling, feature cards, CTA, finish selection, demo submit and reset checks')

// Run app.js through its first animation frame, including its actual camera imports.
// Stub the browser and GPU only. A missing binding in draw must fail this test.
const elements=new Map()
const readyClasses=new Set()
document.body={classList:{add:k=>readyClasses.add(k),remove:k=>readyClasses.delete(k)}}
document.querySelector=key=>{
  if(!elements.has(key))elements.set(key,{style:{},addEventListener(){},querySelector:document.querySelector})
  return elements.get(key)
}
document.querySelectorAll=()=>[]
document.addEventListener=()=>{}
document.createElement=()=>({getContext:()=>({
  createLinearGradient:()=>({addColorStop(){}}),fillRect(){}
})})
Object.assign(document.querySelector('canvas'),{clientWidth:1280,clientHeight:800})
globalThis.devicePixelRatio=1
let rendered=false
globalThis.testThree={...T,
  WebGLRenderer:class {setPixelRatio(){} setSize(){} render(){rendered=true}},
  PMREMGenerator:class {fromEquirectangular(){return {texture:new T.Texture()}} dispose(){}}
}
globalThis.testModel={group,screen,finish}
const entry=fs.readFileSync('app.js','utf8')
  .replace("import * as T from './three.module.js'","const T=globalThis.testThree")
  .replace("import { loadModel } from './model.js'","const loadModel=async()=>globalThis.testModel")
  .replaceAll("from './","from '"+new URL('.',import.meta.url).href)
render=null
await import('data:text/javascript;base64,'+Buffer.from(entry).toString('base64'))
assert.equal(typeof render,'function')
render(100)
assert.ok(rendered && readyClasses.has('ready'),'First frame should render and clear loading status')
console.log('Passed first-frame startup check')
