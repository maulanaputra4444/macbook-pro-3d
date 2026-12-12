import * as T from './three.module.js'
export const initial = {yaw:-.51, pitch:.31, zoom:1}
export function positionCamera(camera, view, width, height) {
  const distance=95
  const span=Math.max(height<550 ? 62 : 56,45*height/width)/view.zoom
  camera.fov=T.MathUtils.radToDeg(2*Math.atan(span/(2*distance)))
  camera.aspect=width/height
  camera.position.setFromSphericalCoords(distance,Math.PI/2-view.pitch,view.yaw)
  camera.lookAt(0,0,0)
  camera.updateProjectionMatrix()
  camera.updateMatrixWorld()
}

export function controls(canvas, draw, tap) {
  const target={...initial}, view={...initial}
  const pointers=new Map()
  const clamp=T.MathUtils.clamp
  let frame=0, last=0, start
  const reduced=matchMedia('(prefers-reduced-motion: reduce)')
  function render(now) {
    frame=0
    const speed=reduced.matches ? 1 : 1-Math.exp(-Math.min(50,now-last)/73)
    last=now
    for (const k in view) {
      view[k]=T.MathUtils.lerp(view[k],target[k],speed)
      if(Math.abs(view[k]-target[k])<.0001) view[k]=target[k]
      else refresh()
    }
    draw(view)
  }
  function refresh() { if(!frame) frame=requestAnimationFrame(render) }
  function zoom(multiplier) {
    target.zoom=clamp(target.zoom*multiplier,.65,3)
    refresh()
  }
  function reset() {
    target.yaw=initial.yaw+Math.round((view.yaw-initial.yaw)/(2*Math.PI))*2*Math.PI
    target.pitch=initial.pitch
    target.zoom=1
    refresh()
  }
  function rotate(dx,dy) {
    target.yaw-=dx
    target.pitch=clamp(target.pitch+dy,-1.53,1.53)
    refresh()
  }
  function gap() {
    const [a,b]=pointers.values()
    return Math.max(1,Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY))
  }
  canvas.onpointerdown=e=>{
    if(e.button!==0)return
    canvas.setPointerCapture(e.pointerId)
    pointers.set(e.pointerId,e)
    start=pointers.size===1 ? e : null
  }
  canvas.onpointermove=e=>{
    const prev=pointers.get(e.pointerId)
    if(!prev)return
    const before=pointers.size===2 && gap()
    pointers.set(e.pointerId,e)
    if(before) return zoom(gap()/before)
    if(start && Math.hypot(e.clientX-start.clientX,e.clientY-start.clientY)<5)return
    start=null
    const scale=4/Math.min(innerWidth,innerHeight)
    rotate((e.clientX-prev.clientX)*scale,(e.clientY-prev.clientY)*scale)
  }
  canvas.onlostpointercapture=canvas.onpointercancel=e=>pointers.delete(e.pointerId)
  canvas.onpointerup=e=>{
    if(start && pointers.has(e.pointerId))tap(e)
    pointers.delete(e.pointerId)
    start=null
  }
  canvas.addEventListener('wheel',e=>{
    // The outer stage and a partially scrolled page remain normal scroll surfaces.
    if(window.scrollY>1 || (!e.ctrlKey && (Math.abs(e.clientX-innerWidth/2)>Math.min(innerWidth*.42,innerHeight*.48)
      || e.clientY<innerHeight*.23 || e.clientY>innerHeight*.85)))return
    e.preventDefault()
    zoom(Math.exp(-clamp(e.deltaY*(e.deltaMode?16:1),-140,140)*.0018))
  },{passive:false})
  document.querySelector('#plus').onclick=()=>zoom(1.2)
  document.querySelector('#minus').onclick=()=>zoom(1/1.2)
  document.querySelector('#reset').onclick=reset
  window.addEventListener('keydown',e=>{
    if(window.scrollY>1||e.ctrlKey||e.metaKey||e.altKey||document.querySelector('dialog[open]'))return
    const actions={ArrowLeft:()=>rotate(.14,0),ArrowRight:()=>rotate(-.14,0),
      ArrowUp:()=>rotate(0,.11),ArrowDown:()=>rotate(0,-.11),
      '+':()=>zoom(1.2),'=':()=>zoom(1.2),'-':()=>zoom(1/1.2),'0':reset,r:reset}
    if(actions[e.key]) {e.preventDefault(); actions[e.key]()}
  })
  window.addEventListener('resize',refresh)
  refresh()
  return refresh
}

// Pick a point on the actual glass, then hide the marker behind any nearer part.
export function screenMarker({screen,group}) {
  const ray=new T.Raycaster(new T.Vector3(8,2,30),new T.Vector3(0,0,-1))
  const anchor=ray.intersectObject(screen)[0].point
  const point=new T.Vector3()
  return camera=>{
    point.copy(anchor).project(camera)
    if(Math.abs(point.x)>1 || Math.abs(point.y)>1)return null
    ray.setFromCamera(point,camera)
    return ray.intersectObjects(group.children)[0]?.object===screen ? point : null
  }
}

// Keep the card clear of the marker and aim the line at its nearest edge.
export function calloutLayout(x,y,w,h,cw,ch){
  const clamp=T.MathUtils.clamp
  const margin=clamp(w*.04,12,64)
  const upper=Math.min(h-ch-12,Math.max(56,h*.11))
  const lower=Math.max(upper,h-ch-(w<=740 && h>650?168:Math.max(65,h*.13)))
  const right=w-margin-cw
  let left,top,dx,dy
  if(right-x>=58 || x-margin-cw>=58){
    const onRight=right-x>=58
    left=onRight?right:margin
    top=clamp(y-ch*.85,upper,lower)
    dx=left+(onRight?0:cw)-x
    dy=top+ch*.5-y
  }else{
    const above=y-upper-ch>lower-y
    left=clamp(x-cw*.5,12,w-cw-12)
    top=above?clamp(y-ch-94,upper,lower):clamp(y+94,upper,lower)
    dx=left+cw*.5-x
    dy=top+(above?ch:0)-y
  }
  return {left,top,dx,dy}
}
