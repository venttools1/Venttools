// VentTools offset UI for the web. Calculation and drawing use the same result.
(function(){
  'use strict';
  const $=id=>document.getElementById(id);
  const Core=window.VentToolsCore;
  function fmt(value){return Number.isFinite(value)?(Math.round(value*10)/10).toFixed(1):'—'}
  function fmt0(value){return Number.isFinite(value)?String(Math.round(value)):'—'}
  function getAngle(){return $('angle').value==='custom'?(parseFloat($('angleCustom').value)):(parseFloat($('angle').value)||45)}
  function getDiameter(){return $('dia').value==='custom'?(parseFloat($('diaCustom').value)||0):(parseFloat($('dia').value)||0)}
  function offsetUi(){
    const customAngle=$('angle').value==='custom',customDiameter=$('dia').value==='custom',measured=$('bendTakeoffMethod').value==='measured';
    $('angleCustom').hidden=!customAngle;
    if(!customAngle)$('angleCustom').value=$('angle').value;
    $('diaCustom').hidden=!customDiameter;
    $('measuredTakeoffWrap').hidden=!measured;
    $('estimateFactorWrap').hidden=measured;
  }
  function setOffsetStatus(type,message){$('offsetMessage').className=`status ${type}`;$('offsetMessage').textContent=message}
  let rollView=false,lastOffset=null,lastModel='',queued=false;
  function drawOffsetSummary(result){
    lastOffset=result;
    const canvas=$('ductModel'),label=$('offsetDiagram'),lines=$('ductAnnotations');
    const setLabel=t=>label.setAttribute('aria-label',t);
    $('cutView').setAttribute('aria-pressed',String(!rollView));
    $('rollView').setAttribute('aria-pressed',String(rollView));
    $('drawingPlaceholder').hidden=!!result;
    $('drawingHint').textContent=!result?'Enter the measurements to draw the offset.':rollView?'End view. Roll is measured from horizontal.':result.straight<0?'The two bends overlap with these measurements.':result.straight<0.05?'The two bend faces meet.':'Blue shows the straight cut between bends.';
    canvas.hidden=rollView||!result;
    if(!result){
      lines.innerHTML='';
      $('drawingPlaceholder').textContent='Check the measurements below';
      setLabel('Check the measurements below.');
      return;
    }
    if(rollView){
      lines.innerHTML=window.VentOffsetView.endView(result);
      setLabel(result.R===0?'No centreline movement.':'End view. Rise '+fmt(result.V)+' mm, sideways offset '+fmt(result.H)+' mm. Roll '+fmt(result.roll)+' degrees from horizontal.');
      return;
    }
    const desc=result.straight<0?'Bends will not fit.':result.straight<.05?'Bends meet without a straight.':'The blue straight between bend faces is '+fmt(result.straight)+' mm.';
    setLabel('Illustration of two '+(result.segmented?'segmented ':'smooth ')+fmt(result.A)+' degree bends on '+result.D+' mm duct. '+desc);
    lines.innerHTML=window.VentOffsetView.overlay(result);
    const key=r=>[r.D,r.A,r.segmented,r.bend.family,r.bend.l,r.straight].join('/');
    if(key(result)===lastModel){canvas.hidden=false;return;}
    canvas.hidden=true;
    if(queued)return;
    queued=true;
    window.requestAnimationFrame(()=>{
      queued=false;
      if(!lastOffset||rollView)return;
      const ctx=canvas.getContext('2d');
      if(!ctx){
        lines.innerHTML='';
        $('drawingPlaceholder').hidden=false;
        $('drawingPlaceholder').textContent=label.getAttribute('aria-label');
        return;
      }
      const resolution=Math.max(2.5,Math.min(4,Math.ceil(label.clientWidth*(devicePixelRatio||1)/180)/2));
      const frame=window.VentOffsetView.render(lastOffset,resolution);
      canvas.width=frame.width;
      canvas.height=frame.height;
      const data=ctx.createImageData(frame.width,frame.height);
      data.data.set(frame.pixels);
      ctx.putImageData(data,0,0);
      lastModel=key(lastOffset);
      canvas.hidden=false;
    });
  }
  function calculateOffset(){
    const V=parseFloat($('up').value),H=parseFloat($('over').value),A=getAngle(),D=getDiameter(),minS=parseFloat($('minStraight').value),rmF=parseFloat($('rmFactor').value);
    const dualTable=D===250&&A===45;
    const measured=$('bendTakeoffMethod').value==='measured';
    $('tableChoice').hidden=!dualTable;
    const tableFamily=dualTable?$('bendSeries').value:undefined;
    $('choiceLabel').textContent=measured?'Ø250 bend illustration':'Ø250 at 45° · check your bend';
    $('bendSeries').options[0].text=measured?'Segmented':'Segmented BFU · 104 mm per bend';
    $('bendSeries').options[1].text=measured?'Smooth':'Pressed BU · 103 mm per bend';
    const result=Core.calculateOffset({V,H,A,D,minS,rmFactor:rmF,tableFamily,method:$('bendTakeoffMethod').value,measuredTakeoff:parseFloat($('measuredTakeoff').value)});
    const {R,T,roll,bend}=result;
    // Diameter is an illustration rule only. Never select table values from the sketch.
    result.segmented=D>200 && tableFamily!=='BU' && bend?.source!=='Published BU table';
    const differentTable=result.valid&&dualTable&&!measured;
    const notice=document.querySelector('.drawing-note');
    notice.classList.toggle('caution',!!differentTable);
    notice.textContent=!result.valid?'Schematic view. Check your fittings before cutting.':
      differentTable?'Using Lindab '+tableFamily+' · '+fmt0(bend.l)+' mm per bend. Check this matches the fitting.':
      (result.segmented?'Segmented':'Smooth')+' bends shown. Check the actual take-off.';
    $('copyBtn').disabled=!result.valid||result.straight<0;
    if(!result.valid){
      for(const key of ['straightBig','rollBig','takeoffBig','travelBig','minRiseBig','riseChangeBig'])$(key).textContent='—';
      for(const key of ['minRiseSub','riseChangeSub','fittingChip','offsetWorking'])$(key).textContent='';
      $('estimateFactorWrap').hidden=$('bendTakeoffMethod').value==='measured';
      drawOffsetSummary(null);
      setOffsetStatus('bad',result.error);
      return null;
    }
    const {straight,requiredR,minRise,riseChange}=result;
    const working=`VENTTOOLS OFFSET CALCULATOR\n\nInputs\nRise / up: ${fmt(V)} mm\nOffset / over: ${fmt(H)} mm\nBend angle: ${fmt(A)}°\nDuct diameter: Ø${fmt0(D)} mm\nMinimum straight: ${fmt(minS)} mm\n\nResults\nStraight between bends: ${straight<0?'No fit':fmt(straight)+' mm'}\nRoll angle: ${R?fmt(roll)+'°':'No centreline movement'}\nResultant offset: ${fmt(R)} mm\nTravel: ${fmt(T)} mm\nBend take-off (one bend): ${fmt(bend.l)} mm\nMinimum rise required: ${fmt(minRise)} mm\nRise increase required: ${fmt(riseChange)} mm\n\nBend family: ${bend.family}\nDimension source: ${bend.source}\n\nMethod\nR = √(rise² + offset²)\nTravel = R ÷ sin(angle)\nStraight = travel − 2 × bend take-off\n\nCheck the delivered fittings and project requirements before cutting.`;
    $('straightBig').textContent=straight<0?'No fit':`${fmt(straight)} mm`;$('rollBig').textContent=`${fmt(roll)}°`;$('travelBig').textContent=`${fmt(T)} mm`;$('minRiseBig').textContent=`${fmt(minRise)} mm`;$('riseChangeBig').textContent=riseChange>0?`+${fmt(riseChange)} mm`:'No increase';
    $('minRiseSub').textContent=H>=requiredR?`The ${fmt(H)} mm sideways offset already supplies enough resultant distance.`:`With the current ${fmt(H)} mm sideways offset.`;
    $('riseChangeSub').textContent=riseChange>0?`Increase the rise to ${fmt(minRise)} mm.`:`Current rise meets the ${fmt(minS)} mm minimum straight.`;
    $('takeoffBig').textContent=fmt(bend.l)+' mm';
    $('straightBig').classList.toggle('long-reading',$('straightBig').textContent.length>9);
    if(!R)$('rollBig').textContent='—';
    $('estimateFactorWrap').hidden=bend.exact;
    $('fittingChip').textContent=bend.family+' · '+fmt(bend.l)+' mm per bend · '+bend.status;
    $('offsetWorking').textContent=working;
    if(!Number.isFinite(straight))setOffsetStatus('bad','Check the angle input.');
    else if(straight<0)setOffsetStatus('bad',`Impossible fit. Increase rise to at least ${fmt(minRise)} mm for a ${fmt(minS)} mm straight.`);
    else if(straight<minS)setOffsetStatus('warn',`Straight is ${fmt(straight)} mm. Increase rise by ${fmt(riseChange)} mm to achieve the selected minimum.`);
    else if(!bend.exact)setOffsetStatus('warn','This cut uses an estimated bend take-off. Measure the delivered fitting before cutting.');
    else setOffsetStatus('ok','Meets the '+Number(fmt(minS))+' mm minimum straight');
    result.working=working;drawOffsetSummary(result);return result;
  }
  function resetOffset(){
    $('workingPanel').open=false;
    $('bendSeries').value='BFU';
    rollView=false;
    $('up').value=300;$('over').value=250;$('angle').value='45';$('angleCustom').value=45;$('dia').value='315';$('diaCustom').value=315;$('minStraight').value=120;$('rmFactor').value=1;$('bendTakeoffMethod').value='published';$('measuredTakeoff').value='';offsetUi();calculateOffset();
  }

  function update(){
    offsetUi();
    $('copyStatus').textContent='';
    calculateOffset();
  }
  $('cutView').addEventListener('click',()=>{rollView=false;drawOffsetSummary(lastOffset)});
  $('rollView').addEventListener('click',()=>{rollView=true;drawOffsetSummary(lastOffset)});
  for(const id of ['up','over','angle','angleCustom','dia','diaCustom','minStraight','rmFactor','bendSeries','bendTakeoffMethod','measuredTakeoff']){
    $(id).addEventListener('input',update);
    $(id).addEventListener('change',update);
  }
  $('resetBtn').addEventListener('click',()=>{
    $('copyStatus').textContent='';
    resetOffset();
    $('main-content').scrollIntoView({block:'start'});
  });
  $('copyBtn').addEventListener('click',async()=>{
    const r=calculateOffset();
    if(!r||r.straight<0)return;
    try{
      await navigator.clipboard.writeText(r.working);
      $('copyStatus').textContent='Result copied.';
    }catch{
      $('workingPanel').open=true;
      $('copyStatus').textContent='Select the working below to copy the result.';
    }
  });
  update();
})();
