import {PLAYER_LEGS_GZIP_B64 as PLAYER_HEAD} from './model-player-head.js';
import {PLAYER_LEGS_GZIP_B64 as PLAYER_TAIL} from './model-player-data.js';
import {KEEPER_GZIP_B64} from './model-keeper-data.js';

const PLAYER_LEGS_GZIP_B64=PLAYER_HEAD+PLAYER_TAIL;

async function unpackGzip(base64){
  const binary=atob(base64);
  const bytes=new Uint8Array(binary.length);
  for(let i=0;i<binary.length;i++)bytes[i]=binary.charCodeAt(i);
  if(typeof DecompressionStream==='undefined')throw new Error('This browser does not support compressed model data.');
  const stream=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));
  return new Uint8Array(await new Response(stream).arrayBuffer());
}

export async function createEmbeddedModel(kind,THREE){
  const packed=await unpackGzip(kind==='keeper'?KEEPER_GZIP_B64:PLAYER_LEGS_GZIP_B64);
  const view=new DataView(packed.buffer,packed.byteOffset,packed.byteLength);
  const magic=String.fromCharCode(packed[0],packed[1],packed[2],packed[3]);
  if(magic!=='FSP2')throw new Error('Embedded '+kind+' model data is invalid.');
  let cursor=4;
  const count=view.getUint16(cursor,true);cursor+=2;
  const group=new THREE.Group();
  const material=new THREE.MeshStandardMaterial({color:0xffffff,vertexColors:true,roughness:.86,metalness:0});
  const decoder=new TextDecoder();
  for(let part=0;part<count;part++){
    const nameLength=view.getUint8(cursor);cursor++;
    const name=decoder.decode(packed.subarray(cursor,cursor+nameLength));cursor+=nameLength;
    const vertexCount=view.getUint32(cursor,true);cursor+=4;
    const indexCount=view.getUint32(cursor,true);cursor+=4;
    const min=[view.getFloat32(cursor,true),view.getFloat32(cursor+4,true),view.getFloat32(cursor+8,true)];cursor+=12;
    const max=[view.getFloat32(cursor,true),view.getFloat32(cursor+4,true),view.getFloat32(cursor+8,true)];cursor+=12;
    const positions=new Float32Array(vertexCount*3);
    for(let v=0;v<vertexCount;v++)for(let axis=0;axis<3;axis++){
      const q=view.getUint16(cursor,true);cursor+=2;
      positions[v*3+axis]=min[axis]+(q/65535)*(max[axis]-min[axis]);
    }
    const colors=packed.slice(cursor,cursor+vertexCount*4);cursor+=vertexCount*4;
    const indexBytes=packed.slice(cursor,cursor+indexCount*2);cursor+=indexCount*2;
    const indices=new Uint16Array(indexBytes.buffer,indexBytes.byteOffset,indexCount).slice();
    const geometry=new THREE.BufferGeometry();
    geometry.setAttribute('position',new THREE.BufferAttribute(positions,3));
    geometry.setAttribute('color',new THREE.BufferAttribute(colors,4,true));
    geometry.setIndex(new THREE.BufferAttribute(indices,1));
    geometry.computeVertexNormals();geometry.computeBoundingBox();geometry.computeBoundingSphere();
    const mesh=new THREE.Mesh(geometry,material);
    mesh.name=name;mesh.castShadow=true;mesh.receiveShadow=true;
    group.add(mesh);
  }
  if(cursor!==packed.length)console.warn('Embedded model has trailing data bytes:',packed.length-cursor);
  return group;
}
