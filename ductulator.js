/* VentTools ductulator. Keep reading and rendering separate from the maths. */
(function(){
  'use strict';
  const Core=window.VentToolsCore;
  const root=document.getElementById('ductulator');
  const get=id=>root.querySelector('#'+id);
  const inputs=Array.from(root.querySelectorAll('input,select'));
  const modes=Array.from(root.querySelectorAll('[data-mode]'));
  const sides=Array.from(root.querySelectorAll('[data-side]'));
  let mode='toRect',side='height',copyText='';
  const one=value=>String(Number(value.toFixed(1)));
  const mm2=area=>area.toLocaleString('en-GB',{maximumFractionDigits:1})+' mm²';
  const pc=value=>value===0?'0%':(value>0?'+':'−')+(Math.abs(value)<.005?'<0.01':Math.abs(value).toFixed(2))+'%';
  const dia=n=>'Ø'+one(n);
  const pair=(w,h)=>one(w)+' × '+one(h);
  function draw(r,oldSize,newSize){
    const fromCircle=r.source==='round',toCircle=r.output==='round';
    const w=fromCircle?r.sourceD:r.sourceW,h=fromCircle?r.sourceD:r.sourceH;
    const W=toCircle?r.newD:r.newW,H=toCircle?r.newD:r.newH;
    const k=Math.min(134/Math.max(w,W),64/Math.max(h,H));
    const f=v=>Number(v.toFixed(2));
    function section(x,width,height,round,tint,title){
      const a=f(width*k),b=f(height*k);
      const geo=round?'<circle cx="'+x+'" cy="40" r="'+f(a/2)+'"/>':'<rect x="'+f(x-a/2)+'" y="'+f(40-b/2)+'" width="'+a+'" height="'+b+'"/>';
      const centre='<path d="M'+f(x-a/2-5)+' 40h'+f(a+10)+' M'+x+' '+f(40-b/2-5)+'v'+f(b+10)+'" opacity=".53" stroke="'+tint+'" stroke-dasharray="5 3 1 3" stroke-width=".9"/>';
      return '<g stroke="'+tint+'" fill="'+tint+'" stroke-width="3" fill-opacity=".13">'+geo+'</g><g stroke="#081e30" stroke-width="1" fill="none">'+geo+'</g>'+centre+
        '<text x="'+x+'" y="94" font-family="Arial,sans-serif" font-size="14" font-weight="700" fill="'+tint+'" text-anchor="middle">'+title+'</text>';
    }
    get('duSketch').innerHTML=section(78,w,h,fromCircle,'#d1e0ec',oldSize)+
      '<path d="M154 40h31m-8-8 8 8-8 8" stroke="#ff942e" stroke-linecap="round" stroke-linejoin="round" fill="none" stroke-width="2.7"/>'+
      section(262,W,H,toCircle,'#73e1ff',newSize);
    get('duSketch').setAttribute('aria-label','Cross-sections at the same scale. Drawing '+oldSize+' mm, proposed '+newSize+' mm.');
  }
  function line(label,value){
    const name=document.createElement('dt'),answer=document.createElement('dd');
    name.textContent=label;answer.textContent=value;
    get('duDetails').append(name,answer);
  }
  function clear(){
    for(const input of inputs)input.removeAttribute('aria-invalid');
    for(const id of ['duError','duRounded','dcRatioWarning','duMoreInfo'])get(id).hidden=true;
    for(const id of ['duCopyStatus','dcRoundedSize','duSketch','duMethod','duDetails','dcCalculationDetails','dcAreaDiff','dcRatio','dcRatioWarning','duError','duRounded'])get(id).textContent='';
    get('duSketch').removeAttribute('aria-label');
    get('copyDuctBtn').querySelector('span').textContent='Copy';
    get('copyDuctBtn').disabled=true;
    copyText='';
  }
  function update(){
    clear();
    const fromCircle=mode==='toRect',toCircle=mode==='toRound';
    const custom=get('roundD').value==='other';
    const diaID=custom?'duCustomDia':'roundD';
    get('duDiameter').hidden=!fromCircle;
    get('duCustom').hidden=!fromCircle||!custom;
    get('duRectangle').hidden=fromCircle;
    get('duLimit').hidden=toCircle;
    for(const b of modes)b.setAttribute('aria-pressed',String(b.dataset.mode===mode));
    for(const b of sides)b.setAttribute('aria-pressed',String(b.dataset.side===side));
    get('duTarget').setAttribute('aria-label','Maximum duct '+side+' in millimetres');
    const max=Number(get('duTarget').value);
    get('duLess').disabled=!(max>25&&max<=5000);
    get('duMore').disabled=!(max>=25&&max<5000);
    const r=Core.calculateConverter({
      source:fromCircle?'round':'rect',output:toCircle?'round':'rect',
      dimension:side,target:max,sourceD:get(diaID).value,
      sourceW:get('rectW').value,sourceH:get('rectH').value
    });
    get('dcResultMain').hidden=!r.valid;
    if(!r.valid){
      const field={diameter:diaID,width:'rectW',height:'rectH',target:'duTarget'}[r.field];
      if(field)get(field).setAttribute('aria-invalid','true');
      get('duError').hidden=false;
      get('duError').textContent=r.error;
      return;
    }
    if(!toCircle&&max!==r.target){
      get('duRounded').textContent='Using '+r.target+' mm '+side+' to stay within '+max+' mm in 25 mm steps.';
      get('duRounded').hidden=false;
    }
    const oldSize=fromCircle?dia(r.sourceD):pair(r.sourceW,r.sourceH);
    const size=toCircle?dia(r.newD):pair(r.newW,r.newH);
    get('duKind').textContent=toCircle?'Next listed spiral size':'New duct · width × height';
    const units=document.createElement('small');units.textContent=' mm';
    get('dcRoundedSize').replaceChildren(size,units);
    get('dcRoundedSize').classList.toggle('du-long',size.length>=11);
    get('dcAreaDiff').textContent=pc(r.areaDiff);
    get('duStatLabel').textContent=toCircle?'Equal area':'Aspect ratio';
    get('dcRatio').textContent=toCircle?dia(r.sourceEqArea):oneRatio(r.ratio);
    const warn=!toCircle&&r.ratio>4;
    get('duSecondary').classList.toggle('du-over',warn);
    get('dcRatioWarning').hidden=!warn;
    if(warn)get('dcRatioWarning').textContent='Over 4:1. Check this shape with the designer before use.';
    draw(r,oldSize,size);
    get('duMoreInfo').hidden=false;
    const other=side==='width'?'height':'width';
    let method;
    if(toCircle){
      method='A round duct with the same area would be about '+dia(r.sourceEqArea)+' mm. '+size+' mm is the first diameter in the list with at least that area.';
    }else{
      const needed=r.area/r.target,partner=side==='width'?r.newH:r.newW;
      method='At '+r.target+' mm '+side+', the original area needs '+one(needed)+' mm '+other+' before rounding. '+
        (needed===partner?'This already fits a 25 mm step.':'Rounding up to '+partner+' mm keeps the full area.')+
        ' The maximum '+side+' rounds down to a 25 mm step.';
    }
    get('duMethod').textContent=method;
    line('On drawing',oldSize+' mm');
    if(!toCircle)line('Maximum '+side,max+' mm');
    line('Original area',mm2(r.area));
    if(!fromCircle)line('Original ratio',oneRatio(Core.aspectRatio(r.sourceW,r.sourceH)));
    line('Before rounding', (toCircle?dia(r.sourceEqArea):pair(r.exactW,r.exactH))+' mm');
    line('Proposed duct',size+' mm');
    line('New area',mm2(r.newArea));
    line('Area change',pc(r.areaDiff));
    if(!toCircle)line('New ratio',oneRatio(r.ratio));
    if(!fromCircle&&!toCircle){
      line('Original equal-area round',dia(r.sourceEqArea)+' mm');
      line('First listed round that fits',r.safeRound?dia(r.safeRound)+' mm':'Outside list');
    }
    if(!toCircle)line('New equal-area round',dia(Core.equalAreaDiameter(r.newW,r.newH))+' mm');
    line('Original friction equivalent',dia(r.sourceEqFriction)+' mm');
    line('New friction equivalent',dia(r.newEqFriction)+' mm');
    line('Change in equivalent diameter',pc(r.frictionDiff));
    const data=get('duDetails');
    const lines=Array.from(data.querySelectorAll('dt'),item=>item.textContent+'  '+item.nextElementSibling.textContent);
    copyText=['VENTTOOLS  /  DUCTULATOR',oldSize+' mm → '+size+' mm','',...lines,'',method,
      warn?get('dcRatioWarning').textContent:'',root.querySelector('.du-approval').textContent].join('\n');
    get('dcCalculationDetails').textContent=copyText;
    get('copyDuctBtn').disabled=false;
  }
  function oneRatio(val){return val.toFixed(2).replace(/0$/,'').replace(/\.0$/,'')+':1'}
  get('roundD').replaceChildren(...Core.STANDARD_SPIRAL.map(d=>new Option('Ø'+d+' mm',String(d))),new Option('Other size…','other'));
  function reset(){
    mode='toRect';side='height';
    for(const [id,val] of Object.entries({duTarget:200,rectW:500,rectH:300,roundD:355,duCustomDia:''}))get(id).value=val;
    get('duMoreInfo').open=false;get('duRecord').open=false;update();
  }
  for(const b of modes)b.addEventListener('click',()=>{mode=b.dataset.mode;update()});
  for(const b of sides)b.addEventListener('click',()=>{side=b.dataset.side;update()});
  for(const input of inputs){
    if(input.tagName==='SELECT')input.addEventListener('change',()=>{update();if(input.value==='other')get('duCustomDia').focus()});
    else{
      input.addEventListener('input',update);
      input.addEventListener('focus',()=>input.select());
    }
  }
  for(const [id,delta] of [['duLess',-25],['duMore',25]])get(id).addEventListener('click',()=>{
    const input=get('duTarget');input.value=Math.max(25,Math.min(5000,Number(input.value)+delta));update();
  });
  get('resetDuctBtn').addEventListener('click',reset);
  get('copyDuctBtn').addEventListener('click',async()=>{
    const text=copyText;
    if(!text)return;
    try{
      await navigator.clipboard.writeText(text);
      if(text===copyText)get('copyDuctBtn').querySelector('span').textContent='Copied';
    }catch{
      if(text!==copyText)return;
      get('duMoreInfo').open=true;get('duRecord').open=true;
      const record=get('dcCalculationDetails'),selection=window.getSelection(),range=document.createRange();
      range.selectNodeContents(record);selection.removeAllRanges();selection.addRange(range);
      get('duCopyStatus').textContent='The calculation is selected. Use Copy on your device.';
      record.scrollIntoView({block:'center'});
    }
  });
  reset();
})();
