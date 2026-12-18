const assert=require('node:assert/strict'),fs=require('fs');
const source=fs.readFileSync(__dirname+'/../dist/map.js','utf8').replaceAll('\r','');
const section=(s,t)=>source.slice(source.indexOf(s),source.indexOf(t,source.indexOf(s)));
const begin=section("function pair()","plane.addEventListener");
const move=section("const p=pair();\n  if(!moved","});\n});\nfunction endPointer")+"});";
const coords=section("const scale=()","function resizeMap");
const clamp=section("const clamp=","const districts=");
const limits=section("function constrain(","function fly(");
const inspect=Function('assert',clamp+coords+limits+begin+
  'const pointers=new Map(),plane={classList:{add(){}}},minZoom=.72,maxZoom=14;let moved=true,origin,view={x:12,y:2,z:1},px=1,anchorX=180,anchorY=300; function scheduleDraw(){}function testMove(){'+move+'}\n'+
  'pointers.set(1,{x:130,y:285});pointers.set(2,{x:230,y:315});resetDrag();pointers.set(1,{x:80,y:270});pointers.set(2,{x:280,y:330});testMove();assert.equal(view.z,2);assert.deepEqual(world(180,300),{x:12,y:2});'+
  'resetDrag();pointers.set(1,{x:140,y:285});pointers.set(2,{x:240,y:315});testMove();assert.equal(view.z,1);assert.deepEqual(world(190,300),{x:12,y:2});assert.equal(constrain({z:.01,x:0,y:0}).z,.72);assert.equal(constrain({z:20,x:0,y:0}).z,14);');
inspect(assert);
console.log('PASS: two-point 2x zoom, 0.5x zoom and pan, center anchoring, minimum / maximum scale.');
