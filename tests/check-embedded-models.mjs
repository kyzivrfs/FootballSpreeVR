import assert from 'node:assert/strict';
import {createEmbeddedModel} from '../src/models.js';

class FakeGroup {
  constructor(){this.children=[];}
  add(item){this.children.push(item);}
}
class FakeGeometry {
  constructor(){this.attributes={};this.index=null;}
  setAttribute(name,value){this.attributes[name]=value;}
  setIndex(value){this.index=value;}
  computeVertexNormals(){}
  computeBoundingBox(){}
  computeBoundingSphere(){}
}
class FakeAttribute {
  constructor(array,itemSize,normalized=false){this.array=array;this.itemSize=itemSize;this.normalized=normalized;this.count=array.length/itemSize;}
}
class FakeMesh {
  constructor(geometry,material){this.geometry=geometry;this.material=material;this.userData={};}
}
class FakeMaterial {constructor(options){this.options=options;}}
const THREE={
  Group:FakeGroup,
  BufferGeometry:FakeGeometry,
  BufferAttribute:FakeAttribute,
  Mesh:FakeMesh,
  MeshStandardMaterial:FakeMaterial
};
for (const kind of ['player','keeper']) {
  const model=await createEmbeddedModel(kind,THREE);
  assert.ok(model.children.length>0,kind+' model has no meshes');
  const vertices=model.children.reduce((sum,mesh)=>sum+mesh.geometry.attributes.position.count,0);
  const indices=model.children.reduce((sum,mesh)=>sum+mesh.geometry.index.array.length,0);
  assert.ok(vertices>0,kind+' model has no vertices');
  assert.ok(indices>0,kind+' model has no indices');
  console.log(kind+': '+model.children.map(mesh=>mesh.name).join(', ')+' | '+model.children.length+' meshes, '+vertices+' vertices, '+indices+' indices');
}
