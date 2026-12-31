(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const compact = matchMedia('(max-width: 820px)');
  const menu = $('menuBtn'), nav = $('navLinks'), header = $('siteNav');
  const closeMenu = () => { nav.classList.remove('open'); menu.setAttribute('aria-expanded','false'); menu.setAttribute('aria-label','Open navigation'); };
  menu.addEventListener('click', () => { if (nav.classList.contains('open')) closeMenu(); else { nav.classList.add('open'); menu.setAttribute('aria-expanded','true'); menu.setAttribute('aria-label','Close navigation'); } });
  nav.querySelectorAll('a').forEach(a => a.addEventListener('click',closeMenu));
  document.addEventListener('keydown',e => { if(e.key==='Escape' && nav.classList.contains('open')) { closeMenu(); menu.focus(); } });
  compact.addEventListener('change',closeMenu);
  $('year').textContent = new Date().getFullYear();

  const chapters=[...document.querySelectorAll('[data-chapter]')];
  const journey=$('spatialJourney'), rail=$('timelineRail'), visual=$('storyVisual'), canvas=$('machineCanvas'), mode=$('modeToggle'), markers=$('modelMarkers');
  const frames=[...document.querySelectorAll('[data-frame]')];
  const stageLinks=[...$('storyNav').querySelectorAll('a')];
  const spatialQuery=matchMedia('(min-width: 900px) and (min-height: 600px)');
  const stages=[
    ['Motor & pump assembly','Overview','Assembly / MG-042'],
    ['Rotating industrial equipment','Machine','Physical assembly'],
    ['Sensor positions','Sensors','Measurement points'],
    ['Exploded assembly','Assembly','Component relationships'],
    ['Internal rotating components','Inside','Shaft and rotor'],
    ['Digital twin concept','Digital twin','Illustrative signal visualization'],
    ['Simulated condition record','Monitoring','No live equipment connection'],
    ['Equipment in context','Decisions','Maintenance workflow'],
    ['Critical rotating equipment','Industries','Potential applications'],
    ['MachineGuard AI','Contact','Pilot enquiries']
  ];
  const clamp=(v,min,max)=>Math.max(min,Math.min(max,v));
  const smooth=t=>t*t*(3-2*t);
  let spatial=false,anchors=[],pending=false,stage=-1,progress=0,live=null,liveOn=false,loadingLive=false,sensor='bearing',userMode=null;
  const fallbackFrames=[0,0,1,3,2,2,1,4,4,0];
  function loadFrame(i){const f=frames[i];if(f?.dataset.src&&!f.getAttribute('src')){f.src=f.dataset.src;f.addEventListener('load',schedule,{once:true});}}
  function showFrames(p){
    const i=Math.min(chapters.length-1,Math.floor(p)),j=Math.min(chapters.length-1,i+1),f=p-i;
    let a=fallbackFrames[i],b=fallbackFrames[j],mix=smooth(f);
    if(reduced.matches){a=b=fallbackFrames[Math.round(p)];mix=0;}
    loadFrame(a);loadFrame(b);
    const ready=n=>frames[n]?.complete&&frames[n].naturalWidth>0;
    if(!ready(a))a=frames.findIndex((_,n)=>ready(n));if(a<0)a=0;if(!ready(b))b=a;
    frames.forEach((el,n)=>{
      el.style.opacity=liveOn?'0':String(n===a?(a===b?1:1-mix):n===b?mix:0);
      if(!liveOn&&!reduced.matches){
        const orbit=0;
        el.style.transform=`translate3d(${Math.sin(p*.8)*.7}%,${Math.cos(p*.7)*.6}%,0) rotate(${orbit}deg) scale(${1})`;
      }else el.style.transform='';
    });
    markers.hidden=liveOn||stage!==2||Math.abs(p-2)>.22||!ready(1)||spatial;
    visual.dataset.frame=String(a);
  }
  function setupLayout(){
    const next=spatialQuery.matches&&!reduced.matches;
    if(next===spatial&&anchors.length)return;
    const previous=stage;
    const hash=location.hash;
    spatial=next;
    anchors=[];
    rail.replaceChildren();
    chapters.forEach((panel,i)=>{
      panel.inert=false;panel.removeAttribute('aria-hidden');panel.classList.remove('scene-visible','scene-active');
      panel.id=panel.dataset.anchor;
      if(spatial){
        panel.removeAttribute('id');
        const stop=document.createElement('div');stop.id=panel.dataset.anchor;stop.className='timeline-stop';rail.append(stop);anchors.push(stop);
      }else anchors.push(panel);
    });
    document.documentElement.classList.toggle('spatial-enabled',spatial);
    if(previous>=0){requestAnimationFrame(()=>anchors[previous]?.scrollIntoView({behavior:'instant',block:'start'}));}
    else if(hash){requestAnimationFrame(()=>document.getElementById(hash.slice(1))?.scrollIntoView({behavior:'instant',block:'start'}));}
    stage=-1;schedule();
  }
  function update(){
    pending=false;
    const y=scrollY, hh=header.offsetHeight;
    const starts=anchors.map(a=>a.getBoundingClientRect().top+y);
    let cursor=y+hh+2;
    if(!spatial&&!reduced.matches){const detail=cursor+visual.offsetHeight>=starts[6];journey.classList.toggle('mobile-detail',detail);cursor=detail?Math.max(cursor,starts[6]):cursor+visual.offsetHeight;}else journey.classList.remove('mobile-detail');
    let p=0;
    for(let i=0;i<starts.length-1;i++)if(cursor>=starts[i])p=i+clamp((cursor-starts[i])/Math.max(1,starts[i+1]-starts[i]),0,1);
    if(cursor>=starts.at(-1))p=chapters.length-1;
    progress=p;
    const current=clamp(Math.round(p),0,chapters.length-1);
    if(spatial){
      chapters.forEach((panel,i)=>{
        const distance=Math.abs(p-i);
        // Two adjacent editorial layers blend while the camera travels; only the active layer is interactive.
        const opacity=1-smooth(clamp((distance-.21)/.47,0,1));
        const visible=opacity>0.005;
        panel.classList.toggle('scene-visible',visible);
        panel.classList.toggle('scene-active',i===current);
        panel.inert=i!==current;
        panel.setAttribute('aria-hidden',String(i!==current));
        panel.style.setProperty('--panel-opacity',String(opacity));
        panel.style.setProperty('--panel-shift',((i-p)*55).toFixed(2)+'px');
        panel.style.setProperty('--panel-scale',String(1-Math.min(distance,1)*.028));
      });
    }
    if(stage!==current){
      stage=current;journey.dataset.active=String(stage);visual.dataset.stage=String(stage);
      const [title,label,detail]=stages[stage];
      $('stageTitle').textContent=title;$('stageCaption').textContent=label==='Digital twin'?'Illustrative signal visualization':'Motor & pump · Blender model';$('stageDetail').textContent=detail;
      $('stageNumber').textContent=String(stage+1).padStart(2,'0');$('journeyNumber').textContent=String(stage+1).padStart(2,'0')+' / '+chapters.length;$('journeyLabel').textContent=label;
      $('prevScene').disabled=stage===0;$('nextScene').disabled=stage===chapters.length-1;
      stageLinks.forEach((a,i)=>{a.classList.toggle('passed',i<stage);if(i===stage)a.setAttribute('aria-current','step');else a.removeAttribute('aria-current');});
      let active=stage===6?'#platform':stage===8?'#industries':stage===9?'#contact':'#intelligence';
      header.querySelectorAll('.site-links a, .nav-contact').forEach(a=>{if(a.getAttribute('href')===active)a.setAttribute('aria-current','true');else a.removeAttribute('aria-current');});
    }
    visual.dataset.progress=p.toFixed(3);
    visual.querySelector('.stage-type').textContent=liveOn?'INTERACTIVE 3D MODEL':'BLENDER STUDIO VIEW';
    showFrames(p);
    if(liveOn&&live)live.setProgress(reduced.matches?Math.round(p):p);
    const alpha=1-.81*Math.max(0,1-Math.abs(p-6)/.8)-.5*Math.max(0,1-Math.abs(p-9)/.7);
    visual.style.opacity=spatial?String(Math.max(.16,alpha)):'1';
  }
  function schedule(){if(!pending){pending=true;requestAnimationFrame(update);}}
  function go(i){
    const index=clamp(i,0,anchors.length-1);const target=anchors[index];
    if(!target)return;
    history.pushState(null,'','#'+chapters[index].dataset.anchor);
    const mobileOffset=!spatial&&!reduced.matches&&index<6?visual.offsetHeight:0;
    const top=target.getBoundingClientRect().top+scrollY-header.offsetHeight-mobileOffset;
    scrollTo({top:Math.max(0,top),behavior:reduced.matches?'instant':'smooth'});
  }
  $('prevScene').addEventListener('click',()=>go(stage-1));$('nextScene').addEventListener('click',()=>go(stage+1));
  document.querySelectorAll('a[href^="#"]').forEach(a=>a.addEventListener('click',e=>{
    const hash=a.getAttribute('href');const i=hash==='#top'?0:chapters.findIndex(p=>p.dataset.anchor===hash.slice(1));
    if(i<0||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey||e.button!==0)return;e.preventDefault();go(i);
  }));
  addEventListener('scroll',schedule,{passive:true});addEventListener('resize',schedule,{passive:true});
  spatialQuery.addEventListener('change',setupLayout);reduced.addEventListener('change',()=>{setupLayout();if(reduced.matches&&liveOn)setMode(false);else if(!reduced.matches&&userMode!==false)startLive();});
  compact.addEventListener('change',schedule);
  setupLayout();
  const warm=()=>[1,2,3,4].forEach(loadFrame);
  if('requestIdleCallback'in window)requestIdleCallback(warm,{timeout:2000});else setTimeout(warm,650);

  const setPressed=(selector,key,value)=>document.querySelectorAll(selector).forEach(el=>{el.classList.toggle('active',el.dataset[key]===value);el.setAttribute('aria-pressed',String(el.dataset[key]===value));});
  const sensorData={
    bearing:{parameter:'Vibration RMS',value:'2.4',unit:'mm/s',desc:'Observe changes in vibration around the bearing housing and rotating components.'},
    motor:{parameter:'Velocity RMS',value:'1.8',unit:'mm/s',desc:'Compare motor vibration across similar operating conditions to make changes more visible.'},
    thermal:{parameter:'Surface temperature',value:'61',unit:'°C',desc:'Compare temperature with load and ambient conditions; a sustained shift may warrant investigation.'}
  };
  function selectSensor(key) {
    const data=sensorData[key];if(!data)return;sensor=key;
    setPressed('button[data-sensor]','sensor',key);
    $('sensorParameter').textContent=data.parameter;
    $('sensorValue').replaceChildren(data.value+' ',Object.assign(document.createElement('span'),{textContent:data.unit}));
    $('sensorDescription').textContent=data.desc;
    if(live)live.setSensor(key);
  }
  document.querySelectorAll('button[data-sensor]').forEach(b=>b.addEventListener('click',()=>selectSensor(b.dataset.sensor)));
  selectSensor(sensor);
  $('wavePath').setAttribute('d', Array.from({length:441},(_,i)=>{
    const t=i/440,a=6+5*Math.sin(t*8)**2+16*Math.exp(-(((t-.69)/.15)**2));
    return (i?'L':'M')+i+' '+(56+a*(Math.sin(i*1.42)+.37*Math.sin(i*2.71)+.35*Math.sin(i*.16))).toFixed(1);
  }).join(' '));

  // The numeric records are explicitly simulated, not connected to equipment.
  const scenarios = {
    normal: {
      label:'Normal sample', condition:[95,94,94,93,94,92,93,92,93,92,92,92,92],
      vibration:[2.1,2.3,2.2,2.4,2.2,2.3,2.5,2.2,2.3,2.4,2.3,2.4,2.4],
      temperature:[58,59,58,59,60,61,60,61,60,61,60,61,61],
      trends:['Stable sample','Within sample range','Within sample range'],
      insights:{vibration:'The sample vibration series remains within its expected band. Compare future changes against a consistent operating baseline.',temperature:'Sample temperature remains relatively stable. Compare like-for-like operating load and ambient conditions.',condition:'The sample condition index remains high. This is an illustrative score, not a fault diagnosis.'}
    },
    anomaly: {
      label:'Review recommended', condition:[94,94,93,92,90,89,85,84,81,78,76,73,70],
      vibration:[2.2,2.3,2.4,2.3,2.7,3.0,3.2,3.5,4.1,4.5,5.2,5.6,6.1],
      temperature:[60,60,61,61,62,63,66,68,70,73,75,77,79],
      trends:['Falling sample index','Rising sample trend','Rising sample trend'],
      insights:{vibration:'The simulated vibration increase is accompanied by rising temperature. Review load and inspect the relevant rotating components before drawing conclusions.',temperature:'The simulated temperature trend is rising. Check cooling, ambient conditions and operating load alongside the vibration evidence.',condition:'The illustrative condition index is falling across the sample window. Prioritize investigation; this score alone cannot identify a failure mode.'}
    }
  };
  const metrics = {vibration:{title:'Vibration trend · mm/s',min:0,max:8,ticks:['8','6','4','2','0'],unit:'mm/s',digits:1},temperature:{title:'Temperature trend · °C',min:40,max:100,ticks:['100','85','70','55','40'],unit:'°C',digits:0},condition:{title:'Condition index · / 100',min:0,max:100,ticks:['100','75','50','25','0'],unit:'/ 100',digits:0}};
  let scenario='normal', metric='vibration';
  const last = arr => arr[arr.length-1];
  function renderDashboard() {
    const d=scenarios[scenario], m=metrics[metric], warning=scenario==='anomaly';
    setPressed('button[data-scenario]','scenario',scenario);
    setPressed('[data-chart]','chart',metric);
    const status=$('conditionState');
    status.classList.toggle('warning',warning);
    status.replaceChildren(document.createElement('i'),d.label);
    for(const name of ['condition','vibration','temperature']) {
      const info=metrics[name],v=last(d[name]);
      const span=document.createElement('span');span.textContent=info.unit;
      $(name+'Kpi').replaceChildren(v.toFixed(info.digits)+' ',span);
    }
    $('conditionMeter').style.width=last(d.condition)+'%';
    $('conditionMeter').style.background=warning?'#af6928':'#0086a0';
    ['condition','vibration','temperature'].forEach((name,i)=>$(name+'Trend').textContent=d.trends[i]);
    $('plotTitle').textContent=m.title;
    $('chartAxis').replaceChildren(...m.ticks.map(t=>Object.assign(document.createElement('span'),{textContent:t})));
    const points=d[metric].map((v,i)=>[8+(i/(d[metric].length-1))*782, 1+(m.max-v)/(m.max-m.min)*232]);
    const line=points.map((p,i)=>(i?'L':'M')+p[0].toFixed(2)+' '+p[1].toFixed(2)).join(' ');
    $('plotLine').setAttribute('d',line);
    $('plotFill').setAttribute('d',line+' L790 233 L8 233Z');
    const color=warning?'#af6928':'#0086a0';
    $('plotLine').style.stroke=color;
    $('plotGradient').setAttribute('stop-color',color);
    $('plotDot').setAttribute('cx',points.at(-1)[0]);$('plotDot').setAttribute('cy',points.at(-1)[1]);
    $('plotDot').style.fill=color;
    $('chartSvg').setAttribute('aria-label','Simulated '+m.title+', '+scenario+' scenario, latest value '+last(d[metric])+' '+m.unit);
    $('insightHeading').textContent=warning?'A change worth investigating':'Stable operating context';
    $('insightText').textContent=d.insights[metric];
    $('dashboard').dataset.scenario=scenario;
  }
  document.querySelectorAll('button[data-scenario]').forEach(b=>b.addEventListener('click',()=>{scenario=b.dataset.scenario;renderDashboard();}));
  document.querySelectorAll('[data-chart]').forEach(b=>b.addEventListener('click',()=>{metric=b.dataset.chart;renderDashboard();}));
  renderDashboard();

  // Prefer the true, persistent GLB scene. Renders stay visible while it loads or if WebGL fails.
  let context=null;
  try{context=canvas.getContext('webgl2',{alpha:true,antialias:true,powerPreference:'high-performance'});}catch{}
  function setMode(on){
    liveOn=on;canvas.hidden=!on;visual.dataset.renderMode=on?'webgl':'studio';mode.setAttribute('aria-pressed',String(on));
    mode.textContent=on?'Studio view':'3D experience';
    if(on&&live){live.resize();live.setProgress(progress);}
    schedule();
  }
  async function startLive(){
    if(!context||loadingLive||reduced.matches||userMode===false)return;
    if(live){setMode(true);return;}
    loadingLive=true;mode.hidden=false;mode.disabled=true;mode.textContent='Preparing 3D…';
    try{
      const {createModel}=await import('./live-model.js');
      live=await createModel(canvas,context,()=>{setMode(false);mode.hidden=true;context=null;});
      live.setSensor(sensor);
      if(!reduced.matches&&userMode!==false)setMode(true);
    }catch(error){console.warn('MachineGuard 3D fallback:',error.message);context=null;setMode(false);mode.hidden=true;}
    finally{loadingLive=false;mode.disabled=false;}
  }
  visual.dataset.renderMode='studio';
  if(!context)document.querySelector('[data-anchor=architecture] .engineering-note').textContent='Illustrative Blender studio views are shown on devices without real-time 3D support.';
  if(context){
    mode.hidden=false;mode.textContent='3D experience';
    mode.addEventListener('click',()=>{if(loadingLive)return;userMode=!liveOn;if(liveOn)setMode(false);else startLive();});
    // Core visuals and intro do not wait for the model.
    if(!reduced.matches){if('requestIdleCallback'in window)requestIdleCallback(startLive,{timeout:1200});else setTimeout(startLive,300);}
  }
  document.querySelectorAll('[data-equipment]').forEach(a=>a.addEventListener('click',()=>{if(!$('equipment').value.trim())$('equipment').value=a.dataset.equipment;}));
  $('contactForm').addEventListener('submit',e=>{
    e.preventDefault();
    if(!e.currentTarget.reportValidity())return;
    const data=new FormData(e.currentTarget);
    const enquiry=['MachineGuard AI — Pilot enquiry','',...[
      ['Name','name'],['Company','company'],['Work email','email'],['Equipment type','equipment'],['Monitoring challenge','message']
    ].map(([label,key])=>label+': '+String(data.get(key)||'Not specified').trim()),'','Prepared locally. This enquiry has not been sent.'].join('\n');
    const url=URL.createObjectURL(new Blob([enquiry],{type:'text/plain;charset=utf-8'}));
    const a=document.createElement('a');a.href=url;a.download='MachineGuard-AI-Pilot-Enquiry.txt';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),3000);
    $('formStatus').textContent='Enquiry file prepared. Share it with the MachineGuard AI team when ready.';
  });
  schedule();
})();
