import { setupFeatures } from './features.js'
import * as T from './three.module.js'
import { loadModel } from './model.js'
import { initial, calloutLayout, screenMarker, positionCamera, controls } from './camera.js'

const $=s=>document.querySelector(s)
setupFeatures(document)
const canvas=$('canvas')
const details=$('dialog')
$('#details').onclick=()=>details.showModal()
details.onclick=e=>{ if(e.target===details) details.close() }
$('#expand').hidden=!document.fullscreenEnabled
$('#expand').onclick=()=>document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()
document.onfullscreenchange=()=>$('#expand').setAttribute('aria-label',document.fullscreenElement?'Exit fullscreen':'Fullscreen')

// Broad studio softboxes reflected in the anodized aluminum.
function studio(renderer,scene) {
  const sky=document.createElement('canvas')
  sky.width=1024
  sky.height=512
  const ctx=sky.getContext('2d')
  const grad=ctx.createLinearGradient(0,0,0,512)
  for(const [p,c] of [[0,'#ffffff'],[.25,'#bac0cf'],[.49,'#35363a'],[.53,'#9496a1'],[.8,'#292931'],[1,'#55555a']])grad.addColorStop(p,c)
  ctx.fillStyle=grad
  ctx.fillRect(0,0,1024,512)
  ctx.fillStyle='white'
  for(const x of [80,430,850])ctx.fillRect(x,50,95,230)
  const map=new T.CanvasTexture(sky)
  map.mapping=T.EquirectangularReflectionMapping
  map.colorSpace=T.SRGBColorSpace
  const pmrem=new T.PMREMGenerator(renderer)
  scene.environment=pmrem.fromEquirectangular(map).texture
  scene.environmentIntensity=1.45
  map.dispose()
  pmrem.dispose()
  for(const [x,y,z,power] of [[-5,8,4,2],[3,3,-6,4],[6,1,4,1.3]]){
    const light=new T.DirectionalLight(0xf5f7ff,power)
    light.position.set(x,y,z)
    scene.add(light)
  }
}

async function main(){
  const renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true})
  const scene=new T.Scene(), camera=new T.PerspectiveCamera(35,1,.5,200)
  const model=await loadModel()
  scene.add(model.group)
  studio(renderer,scene)
  const ray=new T.Raycaster()
  const pulse={value:2}, center={value:new T.Vector2()}
  model.screen.material.onBeforeCompile=shader=>{
    shader.uniforms.pulse=pulse
    shader.uniforms.center=center
    shader.fragmentShader='uniform float pulse; uniform vec2 center;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
      vec2 d=(vMapUv-center)*vec2(1.54,1.);
      float radius=length(d);
      float band=radius-pulse*.85;
      float strength=max(0.,1.-pulse);
      float wave=exp(-abs(band)*24.)*strength;
      vec2 uv=vMapUv-d*wave*.15;
      diffuseColor*=texture2D(map,uv);
      diffuseColor.rgb+=vec3(.79,.88,1.)*(wave*.85+strength*exp(-radius*8.)*.32);
    `)
  }
  const cue=$('#screen-marker')
  const specs=$('#screen-specs')
  const leader=$('#leader')
  let expanded=false
  function toggleSpecs(open){
    expanded=open
    cue.setAttribute('aria-expanded',String(open))
    if(!open)specs.hidden=leader.hidden=true
    refresh()
  }
  cue.onclick=()=>toggleSpecs(!expanded)
  $('#close-specs').onclick=()=>{
    toggleSpecs(false)
    cue.focus({preventScroll:true})
  }
  document.addEventListener('keydown',e=>{
    if(expanded && e.key==='Escape' && !details.open)$('#close-specs').click()
  })
  function placeSpecs(pos){
    specs.hidden=leader.hidden=!expanded || !pos
    if(!pos)return
    const x=(1+pos.x)*w/2, y=(1-pos.y)*h/2
    cue.style.left=x+'px'
    cue.style.top=y+'px'
    if(!expanded)return
    const cardWidth=specs.offsetWidth, cardHeight=specs.offsetHeight
    const {left,top,dx,dy}=calloutLayout(x,y,w,h,cardWidth,cardHeight)
    specs.style.left=left+'px'
    specs.style.top=top+'px'
    leader.style.left=x+'px'
    leader.style.top=y+'px'
    leader.style.width=Math.hypot(dx,dy)+'px'
    leader.style.transform='rotate('+Math.atan2(dy,dx)+'rad)'
  }
  const projectMarker=screenMarker(model)
  let touched=-5000
  function tap(e) {
    if(expanded)toggleSpecs(false)
    const rect=canvas.getBoundingClientRect()
    ray.setFromCamera({x:(e.clientX-rect.left)/rect.width*2-1,y:1-(e.clientY-rect.top)/rect.height*2},camera)
    const hit=ray.intersectObjects(model.group.children)[0]
    if(hit?.object!==model.screen)return
    center.value.copy(hit.uv)
    touched=performance.now()
    refresh()
  }
  let w,h
  function draw(view){
    if(w!==canvas.clientWidth || h!==canvas.clientHeight){
      w=canvas.clientWidth
      h=canvas.clientHeight
      renderer.setPixelRatio(Math.min(devicePixelRatio,2))
      renderer.setSize(w,h,false)
    }
    positionCamera(camera,view,w,h)
    const pos=projectMarker(camera)
    cue.hidden=!pos
    placeSpecs(pos)
    pulse.value=Math.min(2,(performance.now()-touched)/1050)
    if(pulse.value<1)refresh()
    $('#percent').textContent=Math.round(view.zoom*100)+'%'
    $('#minus').disabled=view.zoom<=.65
    $('#plus').disabled=view.zoom>=3
    $('.shadow').style.opacity=Math.max(0,1-Math.abs(view.pitch-initial.pitch)*2-Math.abs(view.zoom-1)*3)
    renderer.render(scene,camera)
    document.body.classList.add('ready')
  }
  const refresh=controls(canvas,view=>{
    try {
      draw(view)
    } catch(error) {
      reportFailure(error)
    }
  },tap)
  for(const swatch of document.querySelectorAll('[data-finish]'))swatch.onclick=()=>{
    model.finish(swatch.dataset.finish==='Silver')
    $('[data-finish][aria-pressed=true]').setAttribute('aria-pressed','false')
    swatch.setAttribute('aria-pressed','true')
    $('#finish').textContent=swatch.dataset.finish
    refresh()
  }
}
function reportFailure(error){
  document.body.classList.remove('ready')
  $('#screen-marker').hidden=true
  $('#screen-specs').hidden=true
  $('#leader').hidden=true
  console.error(error)
  $('#status').textContent='Could not display the 3D model. Reload the page or try a browser with WebGL 2 enabled.'
}
main().catch(reportFailure)
