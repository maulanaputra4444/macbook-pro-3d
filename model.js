import * as T from './three.module.js'

// The supplied static glTF has packed attributes and a single shared coordinate frame.
export function assemble(gltf, buffer, textures) {
  function attribute(index) {
    const a = gltf.accessors[index], view = gltf.bufferViews[a.bufferView]
    const size = {SCALAR:1,VEC2:2,VEC3:3,VEC4:4}[a.type]
    const Type = a.componentType === 5125 ? Uint32Array : Float32Array
    return new T.BufferAttribute(new Type(buffer, (view.byteOffset||0)+(a.byteOffset||0), a.count*size), size)
  }
  const texture = (ref, color=false) => {
    if (!ref) return null
    const map = textures[gltf.textures[ref.index].source]
    map.flipY = false
    map.wrapS = map.wrapT = T.RepeatWrapping
    map.anisotropy = 4
    if (color) map.colorSpace = T.SRGBColorSpace
    return map
  }
  const materials = gltf.materials.map((m,i) => {
    if (m.emissiveTexture) return new T.MeshBasicMaterial({
      map:texture(m.emissiveTexture,true), color:new T.Color(2.5,2.6,2.8), side:T.DoubleSide
    })
    const p = m.pbrMetallicRoughness
    const rgba = p.baseColorFactor || [1,1,1,1]
    const metalMap = texture(p.metallicRoughnessTexture)
    return new T.MeshStandardMaterial({
      color:new T.Color(...rgba.slice(0,3)), map:texture(p.baseColorTexture,true),
      normalMap:texture(m.normalTexture), normalScale:new T.Vector2(1,-1),
      metalness:p.metallicFactor ?? 1, roughness:p.roughnessFactor ?? 1,
      metalnessMap:metalMap, roughnessMap:metalMap,
      side:T.DoubleSide, transparent:m.alphaMode==='BLEND', opacity:rgba[3]
    })
  })
  const group = new T.Group()
  let screen
  for (const mesh of gltf.meshes) for (const p of mesh.primitives) {
    const geometry = new T.BufferGeometry()
    for (const [key,name] of Object.entries({POSITION:'position',NORMAL:'normal',TEXCOORD_0:'uv',TANGENT:'tangent'})) {
      if (key in p.attributes) geometry.setAttribute(name,attribute(p.attributes[key]))
    }
    geometry.setIndex(attribute(p.indices))
    const part = new T.Mesh(geometry,materials[p.material])
    if (p.material===27) screen=part
    group.add(part)
  }
  group.rotation.x = Math.PI/2
  group.position.set(0,-9,4)
  group.updateMatrixWorld()
  function finish(silver) {
    for (const i of [0,1,8,12,21]) {
      materials[i].color.set(silver ? 0xd8d9dc : 0x626369)
      materials[i].metalness = .78
      materials[i].roughness = materials[i].roughnessMap ? .86 : .43
    }
  }
  finish(false)
  return { group, screen, finish }
}

async function fetchAsset(url) {
  const response=await fetch(url)
  if(!response.ok)throw new Error(url+' returned '+response.status)
  return response
}

async function geometryBuffer() {
  const compressed=document.querySelector('link[data-geometry]')
  if(compressed && typeof DecompressionStream==='function'){
    try {
      const response=await fetchAsset(compressed.href)
      const stream=response.body.pipeThrough(new DecompressionStream('gzip'))
      return await new Response(stream).arrayBuffer()
    } catch(error) {
      console.warn('Falling back to the original geometry',error)
    }
  }
  return (await fetchAsset('model/scene.bin')).arrayBuffer()
}

export async function loadModel() {
  const data=globalThis.showroomData
  const loader=new T.TextureLoader()
  const metadata=data?.gltf ?? fetchAsset('model/scene.gltf').then(r=>r.json())
  const bufferTask=data ? Uint8Array.from(atob(data.bin),c=>c.charCodeAt(0)).buffer : geometryBuffer()
  const [gltf,buffer,textures]=await Promise.all([
    metadata,bufferTask,
    Promise.resolve(metadata).then(g=>Promise.all(g.images.map((item,i)=>
      loader.loadAsync(data?.images[i] ?? 'model/'+item.uri))))
  ])
  return assemble(gltf,buffer,textures)
}
