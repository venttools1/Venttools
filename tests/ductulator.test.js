/* Run from the website root with node tests/ductulator.test.js */
const assert=require('node:assert/strict');
const core=require('../calculator-core.js');
const result=core.calculateConverter;
const base={source:'round',sourceD:355,dimension:'height',target:200};
const rect={source:'rect',sourceW:500,sourceH:300,output:'round'};
let r=result(base);
assert.deepEqual([r.newW,r.newH,r.areaDiff.toFixed(2),r.ratio],[500,200,'1.03',2.5]);
assert.equal(result(rect).newD,450);
assert.equal(result({...rect,sourceW:500,sourceH:200}).newD,400);
assert.equal(result({...rect,sourceW:5000,sourceH:5000}).valid,false);
assert.equal(result({...rect,sourceW:2000,sourceH:1000}).newD,1600);
assert.equal(result({...rect,sourceW:2200,sourceH:1000}).valid,false);
r=result({source:'rect',sourceW:1200,sourceH:330,dimension:'width',target:650});
assert.deepEqual([r.newW,r.newH,r.newArea],[650,625,406250]);
r=result({...base,target:224});
assert.deepEqual([r.target,r.newH,r.newW],[200,200,500]);
r=result({...base,target:225});assert.deepEqual([r.newW,r.newH],[450,225]);
for(const target of ['',0,-1,10,NaN,123.4,5001,Infinity])assert.equal(result({...base,target}).valid,false);
for(const d of ['',0,-1,NaN,122.6,3001,Infinity])assert.equal(result({...base,sourceD:d}).valid,false);
for(const w of ['',0,123.1,NaN,-1,5001])assert.equal(result({...rect,sourceW:w}).valid,false);
const variant={...rect,output:'rect',sourceW:800,sourceH:200,dimension:'height',target:200};
assert.equal(result(variant).ratio,4);
assert.ok(result({...variant,sourceW:801}).ratio>4);
let count=0;
const piArea=diameter=>Math.PI*(diameter/2)**2;
const listed=core.STANDARD_SPIRAL;
for(const shape of [
  ...[...listed,79,87,109,124,128,211,359,499,721,1001,1631,2600,3000].map(sourceD=>({source:'round',sourceD})),
  ...[25,100,273,355,510,635,1200,1600,2500,5000].flatMap(sourceW=>[75,125,200,210,450,600,1200,2150,5000].map(sourceH=>({source:'rect',sourceW,sourceH})))
]){
 const area=shape.source==='rect'?shape.sourceW*shape.sourceH:piArea(shape.sourceD);
 if(shape.source==='rect'){
   const round=result({...shape,output:'round'});
   const first=listed.find(x=>piArea(x)>=area);
   assert.equal(round.valid,first!==undefined);
   if(first)assert.equal(round.newD,first);
   count++;
 }
 for(const target of [25,26,48,50,100,124,125,175,199,201,225,277,301,350,433,525,1111,1250,1375,1599,1645,3000,4988,5000]){
   for(const dimension of ['height','width']){
     const r=result({...shape,target,dimension});
     const fixed=target-(target%25);
     assert.equal(r.valid,(fixed*5000)>=area);
     if(r.valid){
       const [limit,other]=dimension==='height'?[r.newH,r.newW]:[r.newW,r.newH];
       assert.ok(limit<=target&&limit+25>target);
       assert.equal(limit%25,0);assert.equal(other%25,0);
       assert.ok(other*limit>=area);assert.ok((other-25)*limit<area);
       assert.ok(Number.isFinite(r.frictionDiff)&&r.ratio>=1);
     }
     count++;
   }
 }
}
console.log(count+' comparisons passed, plus sizing and invalid-input examples.');
