/* VentTools offset drawings. Calculated values come only from calculator-core.
   Side view is a schematic in the plane of the two bends. The fitting width,
   collars and stub lengths are illustrative. Roll view uses the true H,V ratio. */
(function(root){
'use strict';
const {sin,cos,tan,abs,PI,min,max,round,sqrt,exp,ceil,floor,hypot}=Math;
const clamp=(x,lo,hi)=>max(lo,min(hi,x));
const n=x=>Number(x.toFixed(2));
const dim=x=>String(Number(x.toFixed(1)));
const W=360,H=210;
const az=0.335,C=cos(az),S=sin(az);
const count=112;
const rings=Array.from({length:count+1},(_,i)=>[cos(2*PI*i/count),sin(2*PI*i/count),i/count]);
const metal=0, blue=1, gasket=2, bore=3, edge=4, dark=5;

function layout(r){
 const angle=r.A*PI/180, u=cos(angle),v=sin(angle);
 const q=clamp(r.bend.l/(r.D*tan(angle/2)),.78,1.32);
 const fit=r.straight>=0, cut=r.straight>.049;
 const span=fit?(cut?clamp(1.2+1.18*Math.log1p(r.straight/r.D),1.22,4.6):0):1.32;
 const x=span*u/2, y=span*v/2;
 const arcX=x+q*v,arcY=y+q*(1-u);
 const scale=min(72,(H/2-15)/(arcY+.557),(W/2-16)/((arcX+.82)*C+.55*S));
 const stub=clamp(((W/2-16)/scale-.55*S)/C-arcX,.82,2.38);
 return {angle,u,v,q,fit,cut,span,x,y,arcX,arcY,scale,stub};
}

// Orthographic software rendering makes the same illustration available on
// older WebViews, in flight mode and without third-party graphics libraries.
function render(r,ratio=2){
 const l=layout(r);
 const {angle,u,v,q,span,x,y,arcX,arcY,scale,stub,cut}=l;
 const width=round(W*ratio), height=round(H*ratio), zbuf=new Float32Array(width*height).fill(-1e9);
 const pixels=new Uint8ClampedArray(width*height*4), k=scale*ratio;
 function triangle(a,b,c) {
  const x0=a[0], y0=a[1], bx=b[0]-x0,by=b[1]-y0,cx=c[0]-x0,cy=c[1]-y0;
  const det=bx*cy-by*cx;
  if(abs(det)<1e-7)return;
  const left=max(0,ceil(min(x0,b[0],c[0]))),right=min(width-1,floor(max(x0,b[0],c[0])));
  const top=max(0,ceil(min(y0,b[1],c[1]))),bottom=min(height-1,floor(max(y0,b[1],c[1])));
  const du=cy/det,dv=-by/det,uz=b[2]-a[2],vz=c[2]-a[2];
  for(let j=top;j<=bottom;j++){
   let s=((left-x0)*cy-(j-y0)*cx)/det,t=((j-y0)*bx-(left-x0)*by)/det;
   for(let i=left,id=j*width+i;i<=right;i++,id++,s+=du,t+=dv){
    if(s< -1e-5||t< -1e-5||s+t>1.00001)continue;
    const z=a[2]+s*uz+t*vz;
    if(z<zbuf[id])continue;
    zbuf[id]=z;
    const base=4*id;
    // Fine grain on galvanised metal.
    const rnd=(Math.imul(id,0x19660d)^Math.imul(i,0x45d9f3b)^Math.imul(j,0x348ca21))>>>0;
    const grain=(((rnd>>>12)&255)/255-.5)*7;
    for(let c0=0;c0<3;c0++){
     const m=c0+3;
     pixels[base+c0]=a[m]*(1-s-t)+b[m]*s+c[m]*t+grain;
    }
    pixels[base+3]=255;
   }
  }
 }
 function bridge(a,b){
  for(let i=0;i<count;i++){
   triangle(a[i],b[i],b[i+1]);triangle(a[i],b[i+1],a[i+1]);
  }
 }
 const bell=(t,s)=>exp(-(t/s)*(t/s));
 function vertex(x0,y0,a,radius,c,s,material,tone,slope=0){
  const sn=sin(a),cs=cos(a);
  const X=x0-sn*radius*c,Y=y0+cs*radius*c,Z=radius*s;
  const px=width*.5+k*(X*C+Z*S),py=height*.5-Y*k,pz=Z*C-X*S;
  const inv=1/sqrt(1+slope*slope);
  const nx=(-sn*c-cs*slope)*inv,ny=(cs*c-sn*slope)*inv,nz=s*inv;
  const face=abs(nz*C-nx*S),f=clamp((c*.75+ny*.25)+nx*.12, -1,1);
  const sheen=.4*bell(f-.45,.22)+.42*bell(f-.42,.08)+.34*bell(f+.72,.13)+.18*bell(f-.94,.056);
  const fres=.22*bell(face,.21);
  const diffuse=.43+.2*f+.055*ny-.2*bell(f+.34,.18)+.10*bell(f-.82,.16);
  const gleam=(sheen+fres)*(.85+.15*cos(a*2.4)+.07*sin(s*3));
  let R,G,B;
  if(material===blue || material===dark){
   const light=.92+.14*ny;
   R=7+57*diffuse+112*gleam;G=36+166*diffuse+109*gleam;B=65+235*diffuse+83*gleam;
   tone*=material===dark?.54:light;
  }else if(material===bore){
   const v0=clamp(.20-.11*c+.08*s+.12*bell(c+.83,.15),.05,.45);
   R=125*v0;G=165*v0;B=200*v0;
  }else if(material===gasket){
   const v0=diffuse+gleam;R=8+23*v0;G=14+32*v0;B=21+42*v0;
  }else{
   const d=clamp(diffuse+gleam,.04,1.08);
   R=5+212*d;G=23+208*d;B=40+202*d;
   if(material===edge){R+=38;G+=37;B+=29;}
  }
  return [px,py,pz,R*tone,G*tone,B*tone];
 }
 function ring(px,py,a,radius,mat=metal,tone=1,slope=0){
  return rings.map(t=>vertex(px,py,a,radius,t[0],t[1],mat,tone,slope));
 }
 function profile(px,py,a,points){
  let prev;
  for(const [z,r0,m,b,slope] of points){
   const now=ring(px+cos(a)*z,py+sin(a)*z,a,r0,m,b,slope);
   if(prev)bridge(prev,now);
   prev=now;
  }
 }
 // The spiral is a continuous helical ridge with two shadows and a folded lip.
 function straight(px,py,a,len,mat){
  if(len<=0)return;
  const cx=cos(a),sy=sin(a),first=ring(px,py,a,.5,mat);
  bridge(first,ring(px+cx*len,py+sy*len,a,.5,mat));
  const pitch=clamp(160/r.D,.58,1.00);
  for(let j=-1;j<len/pitch+1;j++){
   let prev;
   for(const [off,rad,value,sl] of [[-.035,.501,.64,0],[-.012,.512,.55,.14],[-.004,.516,1.22,.22],[.012,.515,1.29,-.07],[.03,.501,1.01,0]]){
    const pts=rings.map(([c,s,t])=>{
     const z=clamp((j+.32+t)*pitch+off,.015,len-.015);
     return vertex(px+z*cx,py+z*sy,a,rad,c,s,mat,value,sl);
    });
    if(prev)bridge(prev,pts);prev=pts;
   }
  }
 }
 // Face rings and beaded collars locate the start and finish of the cut.
 function collar(px,py,a,sign,atCut){
  const pts=[[-.094,.5,metal,.74],[-.078,.51,metal,.91],
   [-.06,.531,edge,1.1,.42],[-.043,.535,metal,1.15,.14],[-.028,.528,metal,.76,-.25],
   [-.019,.513,metal,.41,-.4],[-.015,.508,gasket,1.04],[-.009,.511,gasket,.98],
   [-.002,.524,metal,.68,.35],[.007,.532,edge,1.14,.2],[.019,.532,metal,1.18],
   [.031,.521,metal,.81,-.2],[.04,.501,metal,.58,-.25]];
  if(atCut)pts.push([.042,.502,blue,.86],[.046,.502,blue,1.12]);
  profile(px,py,a,pts.map(([h,r0,m,b,s])=>[sign*h,r0,m,b,s]));
 }
 for(const dir of [-1,1]){
  const X=dir*arcX,Y=dir*arcY;
  straight(dir<0?X-stub:X,Y,0,stub,metal);
  // Join straight cylindrical sections on their true mitre planes.
  // Geometry affects the picture only. The selected take-off is authoritative.
  function segmentedElbow(){
    const cuts=clamp(round(r.A/22.5),1,4);
    const step=angle/cuts, half=step/2, sec=1/cos(half);
    // The first and last sections terminate at the external swages.
    let prev=ring(X,Y,0,.5,metal);
    for(let i=0;i<cuts;i++){
      const left=i*step,right=(i+1)*step,mid=left+half;
      const hx=cos(mid),hy=sin(mid);
      const mx=dir*(arcX-q*hy*sec),my=dir*(arcY-q+q*hx*sec);
      function mitre(mat,radius,tone,normal,offset=0,slope=0){
        return rings.map(([c,s])=>{
          // Stretch only the in-plane axis. Adjacent gores share each
          // elliptical rim but retain their own cylindrical surface normals.
          const m=vertex(mx,my,normal,radius,c,s,mat,tone,slope);
          const px=mx-dir*offset*hx-hy*sec*radius*c;
          const py=my-dir*offset*hy+hx*sec*radius*c;
          const pz=radius*s;
          m[0]=width*.5+k*(px*C+pz*S);
          m[1]=height*.5-py*k;
          m[2]=pz*C-px*S;
          return m;
        });
      }
      const join=mitre(metal,.5,1,left);
      bridge(prev,join);
      let base=join;
      const widthFactor=clamp(angle*q*1.8,.4,1);
      for(const [offset,rr,tone,mat,slope] of [
          [-.039,.501,.67,metal,0],[-.025,.509,.41,metal,.25],
          [-.011,.522,.94,metal,.36],[0,.527,1.18,edge,.05],
          [.013,.526,1,metal,-.14],[.024,.514,.48,metal,-.45],
          [.033,.501,.80,metal,0]]) {
        const lip=mitre(mat,rr,tone,mid,offset*widthFactor,slope*dir);
        bridge(base,lip);base=lip;
      }
      prev=mitre(metal,.5,1,right);
    }
    bridge(prev,ring(dir*x,dir*y,angle,.5,metal));
  }
  if(r.segmented ?? (r.D>200))segmentedElbow();
  else{
    const arc=t=>ring(dir*(arcX-q*sin(t)),dir*(arcY-q*(1-cos(t))),t,.5,metal);
    let prev=arc(0);
    const steps=max(24,ceil(angle*48));
    for(let i=1;i<=steps;i++){
      const next=arc(angle*i/steps);
      bridge(prev,next);prev=next;
    }
  }
  collar(X,Y,0,dir,false);
  collar(dir*x,dir*y,angle,-dir,cut);
  // The inside of the open duct is visible at the near end only.
  const endX=X+dir*stub;
  const lip=[[-.06,.502,metal,.92],[-.032,.505,edge,1.01],[-.018,.512,metal,1.1],[0,.51,edge,1.02],
   [.005,.482,edge,1.22],[.001,.465,metal,.66],[-.01,.464,bore,1.3],[-.04,.46,bore,1.1],
   [-.12,.458,bore,.9],[-.38,.45,bore,.56],[-.6,0,bore,.27]];
  profile(endX,Y,0,lip.map(([z,r0,m,b])=>[z*dir,r0,m,b]));
 }
 if(cut)straight(-x,-y,angle,span,blue);
 return {width,height,pixels,layout:l};
}
// These annotations use the same projection as the collars. A very short
// piece gets an uninterrupted dimension line so the two arrows stay legible.
function overlay(r){
 const l=layout(r);
 const a=Math.atan2(l.v,C*l.u),t=n(l.span*.5*hypot(C*l.u,l.v)*l.scale);
 const cyan='#77e5ff', face=n(.5*l.scale),d=n(face+17);
 let svg='<g font-family="Arial, sans-serif" font-weight="700">';
 if(l.cut){
  svg+='<g transform="translate(180 105) rotate('+n(-a*180/PI)+')" fill="'+cyan+'">';
  for(const dir of [-1,1]){
   svg+='<g transform="scale('+dir+' 1)"><path d="M'+t+' -'+face+' V-'+n(d+5)+'" stroke="'+cyan+'" stroke-width="1.3"/>'+
    '<circle cx="'+t+'" cy="-'+face+'" r="2.3" stroke="#133e59" stroke-width=".7"/>'+
    '<path d="M'+t+' -'+d+' l-8 -3 v6 Z"/></g>';
  }
  const word=t>=33&&r.A<80;
  svg+='<path d="M-'+t+' -'+d+' H-'+(word?19:0)+' M'+t+' -'+d+' H'+(word?19:0)+'" stroke="'+cyan+'" stroke-width="1.5"/>';
  if(word)svg+='<text x="0" y="-'+n(d-4.5)+'" text-anchor="middle" font-size="14" letter-spacing=".7" fill="#cbf7ff">CUT</text>';
  svg+='</g>';
 }else if(!l.fit){
  svg+='<circle cx="180" cy="105" r="13" fill="#6f2633" stroke="#ffaaa2" stroke-width="1.5"/><path d="M175 100l10 10m0 -10l-10 10" stroke="#fff0eb" stroke-width="2.7" stroke-linecap="round"/>';
 }
 const tag='Ø'+dim(r.D)+'   ·   2 × '+dim(r.A)+'°';
 if(tag.length<24)svg+='<text x="342" y="192" text-anchor="end" fill="#d9edf9" font-size="15.5" style="white-space:pre">'+tag+'</text>';
 return svg+'</g>';
}

function endView(r){
 const angle=Math.atan2(r.V,r.H);
 const sc=Math.min(195/Math.max(r.H,1e-100),114/Math.max(r.V,1e-100));
 const dx=r.H*sc,dy=r.V*sc;
 const x=n(141-dx/2), y=n(90+dy/2), X=n(x+dx), Y=n(y-dy);
 const cyan='#79e6ff',grey='#91aec2',white='#f4fbff';
 const text=(cx,cy,txt,size=15,colour=white,anchor='middle')=>
  '<text x="'+n(cx)+'" y="'+n(cy)+'" text-anchor="'+anchor+'" font-size="'+size+'" fill="'+colour+'">'+txt+'</text>';
 const path=(d,col=grey,w=1.2,dashes='')=>'<path d="'+d+'" fill="none" stroke="'+col+'" stroke-width="'+w+'"'+(dashes?' stroke-dasharray="'+dashes+'"':'')+'/>';
 const point=(cx,cy,colour)=>'<g transform="translate('+cx+' '+cy+')"><circle r="17" fill="#10283b" stroke="'+colour+'" stroke-width="2"/><circle r="13" fill="none" stroke="'+colour+'" opacity=".46"/><path d="M-6 0H6M0 -6V6" stroke="'+colour+'" stroke-width="1.5"/></g>';
 let svg='<g font-family="Arial, sans-serif" font-weight="700">';
 if(r.R===0)return svg+text(180,110,'No centreline movement',17)+'</g>';
 svg+=path('M'+x+' '+y+' H265 M'+X+' '+Y+' V'+y,grey,1.35,'5 4');
 if(dx>20&&dy>20)svg+=path('M'+n(X-10)+' '+y+' v-10 h10');
 if(dy>12){
  const h=n(x+47*cos(angle)),k=n(y-47*sin(angle));
  svg+='<path d="M'+x+' '+y+' h47 A47 47 0 0 0 '+h+' '+k+' Z" fill="#2199dd" opacity=".24"/>';
  svg+=path('M'+n(x+47)+' '+y+' A47 47 0 0 0 '+h+' '+k,cyan,2.4);
 }
 svg+=path('M'+x+' '+y+' L'+X+' '+Y,cyan,3);
 svg+=point(x,y,'#becfdf')+point(X,Y,cyan);
 // Outside the plot, labels remain readable even for a purely vertical run.
 if(dy>19){
  svg+=path('M'+n(X+20)+' '+Y+' H276 M265 '+y+' H276 M271 '+Y+' V'+y);
  svg+='<path fill="'+grey+'" d="M271 '+Y+' l-3 7 h6 Z M271 '+y+' l-3 -7 h6 Z"/>';
 }
 if(dx>19){
  svg+=path('M'+x+' '+n(y+20)+' V178 M'+X+' '+n(Math.max(y+2,Y+20))+' V178 M'+x+' 173 H'+X);
  svg+='<path fill="'+grey+'" d="M'+x+' 173 l7 -3 v6 Z M'+X+' 173 l-7 -3 v6 Z"/>';
 }
 const fitText=(value,w)=>{const s=dim(value)+' mm';return s.length>w?value.toExponential(2)+' mm':s};
 svg+=text(314,85,'RISE',13,'#b2c9da')+text(314,105,fitText(r.V,10),dim(r.V).length>5?11.5:15);
 svg+=text(142,198,'Over   '+fitText(r.H,18),16);
 // The top left stays clear of the centreline even at 0 and 90 degrees.
 svg+=text(17,32,dim(r.roll)+'°',22,cyan,'start')+text(17,50,'from horizontal',13,'#c6ddeb','start');
 return svg+'</g>';
}
const api={layout,render,overlay,endView};
root.VentOffsetView=api;
if(typeof module!=='undefined')module.exports=api;
})(typeof globalThis!=='undefined'?globalThis:this);
