(function(root,factory){
  const api=factory();
  if(typeof module==='object'&&module.exports)module.exports=api;
  root.VentToolsCore=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(){
  'use strict';

  const BEND_TAKEOFF_DATA={
    BU:{45:{63:41,80:41,100:41,112:81,125:52,140:56,150:62,160:66,180:76,200:83,224:93,250:103}},
    BFU:{
      15:{250:33,280:37,300:39,315:41,355:47,400:53,450:59,500:66,560:74,600:79,630:83,710:93,800:105,900:118,1000:132,1120:147,1250:165},
      30:{250:67,280:75,300:80,315:84,355:95,400:107,450:121,500:134,560:150,600:161,630:169,710:190,800:214,900:241,1000:268,1120:300,1250:335},
      45:{250:104,280:116,300:124,315:130,355:147,400:166,450:186,500:207,560:232,600:249,630:261,710:294,800:331,900:373,1000:414,1120:464,1250:518},
      60:{250:144,280:162,300:173,315:182,355:205,400:231,450:260,500:289,560:323,600:346,630:364,710:410,800:462,900:520,1000:577,1120:647,1250:722},
      90:{250:250,280:280,300:300,315:315,355:355,400:400,450:450,500:500,560:560,600:600,630:630,710:710,800:800,900:900,1000:1000,1120:1120,1250:1250}
    }
  };
  const STANDARD_SPIRAL=[80,100,125,150,160,180,200,224,250,280,300,315,355,400,450,500,560,600,630,710,800,900,1000,1120,1250,1400,1500,1600];
  const rad=degrees=>degrees*Math.PI/180;
  const deg=radians=>radians*180/Math.PI;
  const floorTo=(value,step)=>Math.floor(value/step)*step;
  const ceilTo=(value,step)=>Math.ceil(value/step)*step;
  const roundArea=d=>Math.PI*d*d/4;
  const equalAreaDiameter=(w,h)=>Math.sqrt((4*w*h)/Math.PI);
  const equivalentDiameter=(w,h)=>1.30*Math.pow(w*h,0.625)/Math.pow(w+h,0.25);
  const aspectRatio=(w,h)=>Math.max(w,h)/Math.min(w,h);
  function nextStandardAtOrAbove(d){for(const size of STANDARD_SPIRAL)if(size>=d)return size;return null}

  function positive(x){return Number.isFinite(Number(x)) && Number(x)>0}
  function nonnegative(x){return x!==null && String(x).trim()!=='' && Number.isFinite(Number(x)) && Number(x)>=0}
  function getBendTakeoff({angle,diameter,rmFactor=1,method='published',measuredTakeoff,tableFamily}){
    if(method==='measured'){
      const measured=Number(measuredTakeoff),valid=positive(measuredTakeoff);
      return{l:valid?measured:NaN,valid,exact:valid,family:'Measured bend',source:'User-entered site measurement',status:'Measured dimension'};
    }
    const a=Number(angle),d=Number(diameter);
    if(a===45&&d<=250&&!(d===250&&tableFamily==='BFU')){const exact=BEND_TAKEOFF_DATA.BU[45][d];if(Number.isFinite(exact))return{l:exact,valid:true,exact:true,family:'Pressed bend',source:'Published BU table',status:'Published table dimension'}}
    const angleTable=BEND_TAKEOFF_DATA.BFU[a];
    if(angleTable){const exact=angleTable[d];if(Number.isFinite(exact))return{l:exact,valid:true,exact:true,family:'Segmented / lockseamed bend',source:'Published BFU table',status:'Published table dimension'}}
    const estimated=(Number(rmFactor)*Number(diameter))*Math.tan(rad(Number(angle))/2);
    return{l:estimated,valid:Number.isFinite(estimated),exact:false,family:'Estimated bend',source:'Calculated estimate: rm × tan(θ/2)',status:'Estimated dimension'};
  }

  function calculateOffset(input){
    const {V:v,H:h,A:a,D:d,minS:m=0,rmFactor:factor=1}=input;
    if(!nonnegative(v)||!nonnegative(h))return {valid:false,error:'Enter rise and offset in mm. Enter 0 for a direction with no movement.'};
    if(!positive(a)||Number(a)>90)return {valid:false,error:'Enter a bend angle above 0° and up to 90°.'};
    if(!positive(d)||!Number.isInteger(Number(d)))return {valid:false,error:'Enter a positive duct diameter in whole millimetres.'};
    if(!nonnegative(m))return {valid:false,error:'Enter a minimum straight of 0 mm or more.'};
    const V=Number(v),H=Number(h),A=Number(a),D=Number(d),minS=Number(m),rmFactor=Number(factor);
    const sinA=Math.sin(rad(A)),R=Math.hypot(V,H),T=sinA>0?R/sinA:NaN,roll=(V===0&&H===0)?0:deg(Math.atan2(V,H));
    const bend=getBendTakeoff({angle:A,diameter:D,rmFactor,method:input.method,measuredTakeoff:input.measuredTakeoff,tableFamily:input.tableFamily});
    if(input.method!=='measured'&&!bend.exact&&!positive(rmFactor))return {valid:false,error:'Enter a positive radius factor or use a measured take-off.'};
    if(!bend.valid)return {valid:false,error:'Enter the measured take-off of one bend in mm.'};
    if(!Number.isFinite(T)||!Number.isFinite(bend.l))return {valid:false,error:'Check the offset and bend dimensions.'};
    const straight=T-(2*bend.l),requiredR=sinA>0?sinA*(minS+(2*bend.l)):NaN,minRise=Number.isFinite(requiredR)?Math.sqrt(Math.max(0,(requiredR*requiredR)-(H*H))):NaN,riseChange=Number.isFinite(minRise)?Math.max(0,minRise-V):NaN;
    if(![straight,requiredR,minRise,riseChange].every(Number.isFinite))return {valid:false,error:'Check the offset and bend dimensions.'};
    return{valid:true,V,H,A,D,minS,R,T,roll,bend,straight,requiredR,minRise,riseChange};
  }

  // Input dimensions are the clear section in millimetres. A limit is a
  // maximum duct dimension, not a builder's opening or an outside size.
  function calculateConverter(input){
    const source=input.source==='round'?'round':'rect';
    const output=input.output==='round'?'round':'rect';
    const dimension=input.dimension==='height'?'height':'width';
    const sourceW=Number(input.sourceW),sourceH=Number(input.sourceH),sourceD=Number(input.sourceD);
    const within=(n,lo,hi)=>Number.isSafeInteger(n)&&n>=lo&&n<=hi;
    const error=(field,error)=>({valid:false,field,error});
    if(source==='round'&&!within(sourceD,1,3000))return error('diameter','Enter a whole diameter from 1 to 3,000 mm.');
    if(source==='rect'){
      if(!within(sourceW,1,5000))return error('width','Enter the drawing width in whole mm from 1 to 5,000.');
      if(!within(sourceH,1,5000))return error('height','Enter the drawing height in whole mm from 1 to 5,000.');
    }
    const area=source==='round'?roundArea(sourceD):sourceW*sourceH;
    const sourceEqArea=source==='round'?sourceD:equalAreaDiameter(sourceW,sourceH);
    const sourceEqFriction=source==='round'?sourceD:equivalentDiameter(sourceW,sourceH);
    // Beyond the last entry there is no known catalogue size to recommend.
    const safeRound=nextStandardAtOrAbove(sourceEqArea);
    let newW,newH,newD,exactW,exactH,target,newArea,newEqFriction;
    if(output==='round'){
      if(!safeRound)return error(null,'Equal area needs about Ø'+sourceEqArea.toFixed(1)+' mm. None of the listed spiral sizes up to Ø'+STANDARD_SPIRAL.at(-1)+' mm is large enough.');
      newD=safeRound;
      newArea=roundArea(newD);
      newEqFriction=newD;
    }else{
      const max=Number(input.target);
      if(!within(max,25,5000))return error('target','Enter the maximum '+dimension+' in whole mm from 25 to 5,000.');
      target=floorTo(max,25);
      const partner=ceilTo(area/target,25);
      if(partner>5000)return error('target','The other side would be '+partner.toLocaleString('en-GB')+' mm, above the 5,000 mm calculator limit. Try a larger maximum '+dimension+'.');
      const horizontal=dimension==='width';
      newW=horizontal?target:partner;newH=horizontal?partner:target;
      exactW=horizontal?target:area/target;exactH=horizontal?area/target:target;
      newArea=newW*newH;
      newEqFriction=equivalentDiameter(newW,newH);
    }
    if(newArea<area)return error(null,'No size found that preserves the original free area.');
    return {valid:true,source,output,dimension,sourceW,sourceH,sourceD,area,target,exactW,exactH,newW,newH,newD,newArea,
      areaDiff:(newArea-area)/area*100,ratio:output==='rect'?aspectRatio(newW,newH):1,
      sourceEqArea,safeRound,sourceEqFriction,newEqFriction,frictionDiff:(newEqFriction-sourceEqFriction)/sourceEqFriction*100};
  }

  return{BEND_TAKEOFF_DATA,STANDARD_SPIRAL,rad,deg,floorTo,ceilTo,roundArea,equalAreaDiameter,equivalentDiameter,aspectRatio,nextStandardAtOrAbove,getBendTakeoff,calculateOffset,calculateConverter};
});
