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

  const chapters = [...document.querySelectorAll('[data-chapter]')];
  const visual = $('storyVisual'), deck = $('renderDeck'), markers = $('modelMarkers'), canvas = $('machineCanvas'), mode = $('modeToggle');
  const frames = [...document.querySelectorAll('[data-frame]')];
  const stageLinks = [...$('storyNav').querySelectorAll('a')];
  const stages = [
    ['Motor & pump assembly','Illustrative equipment assembly • modeled in Blender','ASSEMBLY / REFERENCE MG-042'],
    ['Measurement points','Select a sensing point to explore its measurement.','SENSING / THREE ILLUSTRATIVE POINTS'],
    ['Internal assembly','Explore the rotating components behind the readings.','EXPLODED ENGINEERING VIEW / ILLUSTRATIVE'],
    ['Equipment in context','Return to the equipment with a clearer picture.','ASSEMBLY / MAINTENANCE CONTEXT']
  ];
  let pending = false, stage = -1, progress = 0, live = null, liveOn = false, loadingLive = false, sensor = 'bearing';
  const clamp = (n,min,max) => Math.max(min,Math.min(max,n));
  const smooth = x => x*x*(3-2*x);
  const frameAt = p => p <= 1 ? p : p <= 2 ? 1+2*(p-1) : 3+(p-2);
  function loadFrame(i) {
    const f=frames[i]; if(f && f.dataset.src && !f.getAttribute('src')) { f.src=f.dataset.src; f.addEventListener('load',schedule,{once:true}); }
  }
  function showFrames(p) {
    const fi = frameAt(p);
    let a = Math.floor(fi), b = Math.min(frames.length-1,a+1), mix=smooth(clamp((fi-a-.20)/.60,0,1));
    if(reduced.matches) {a=b=[0,1,3,4][clamp(Math.round(p),0,3)];mix=0;}
    loadFrame(a);loadFrame(b);loadFrame(b+1);
    const ready = i => frames[i] && frames[i].complete && frames[i].naturalWidth>0;
    if(!ready(a)) { const nearest=frames.map((_,j)=>j).filter(ready).sort((x,y)=>Math.abs(x-fi)-Math.abs(y-fi))[0]; if(nearest!==undefined) a=nearest; }
    if(!ready(b))b=a;
    frames.forEach((f,i)=>{f.style.opacity=liveOn?'0':String(i===a?(a===b?1:1-mix):i===b?mix:0);});
    // Markers are registered against the exact sensor-view camera, so do not show during crossfades.
    markers.hidden=liveOn || stage!==1 || Math.abs(fi-1)>.57 || !ready(1);
    visual.dataset.frame=fi.toFixed(2);
  }
  function update() {
    pending=false;
    const scroll=window.scrollY;
    const anchor=scroll+header.offsetHeight+(compact.matches?visual.offsetHeight:0)+2;
    const starts=chapters.map(c=>c.getBoundingClientRect().top+scroll);
    let p=0;
    for(let i=0;i<starts.length-1;i++) if(anchor>=starts[i])p=i+clamp((anchor-starts[i])/(starts[i+1]-starts[i]),0,1);
    if(anchor>=starts.at(-1))p=3;
    // Hold each editorial view until the visitor approaches the next chapter.
    progress=p;
    const chapter=Math.floor(p), t=p-chapter, eased=chapter+smooth(clamp((t-.55)/.45,0,1));
    const current=clamp(Math.floor(eased+.5),0,3);
    if(stage!==current) {
      stage=current;
      const [title,caption,detail]=stages[stage];
      $('stageTitle').textContent=title;$('stageCaption').textContent=caption;$('stageDetail').textContent=detail;
      $('stageNumber').textContent=String(stage+1).padStart(2,'0');
      stageLinks.forEach((a,i)=>{if(i===stage)a.setAttribute('aria-current','step');else a.removeAttribute('aria-current');});
      visual.dataset.stage=String(stage);
    }
    // Each chapter owns a complete shot; the final 30% of its distance brings in the next.
    visual.dataset.progress=p.toFixed(3);
    showFrames(eased);
    if(liveOn && live)live.setProgress(reduced.matches?Math.round(eased):eased);
    let active='#intelligence';
    for(const id of ['platform','industries','contact']) if($(id).getBoundingClientRect().top<=header.offsetHeight+95)active='#'+id;
    if(document.documentElement.scrollHeight-scroll-innerHeight<80)active='#contact';
    header.querySelectorAll('.site-links a, .nav-contact').forEach(a=>{if(a.getAttribute('href')===active)a.setAttribute('aria-current','true');else a.removeAttribute('aria-current');});
  }
  function schedule(){if(!pending){pending=true;requestAnimationFrame(update);}}
  addEventListener('scroll',schedule,{passive:true});addEventListener('resize',schedule,{passive:true});
  reduced.addEventListener('change',schedule);compact.addEventListener('change',schedule);
  // WebP is the default (actual Cycles renders); the GLB and renderer are lazy-loaded by request.
  const warm=()=>{loadFrame(1);loadFrame(2);};
  if('requestIdleCallback' in window)requestIdleCallback(warm,{timeout:2000});else setTimeout(warm,650);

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

  // WebGL capability check uses the actual canvas, with no network requests until selected.
  let context=null;
  try { context=canvas.getContext('webgl2',{alpha:true,antialias:true,powerPreference:'low-power'}); } catch {}
  if(context)mode.hidden=false;
  function setMode(on) {
    liveOn=on;canvas.hidden=!on;mode.setAttribute('aria-pressed',String(on));
    mode.textContent=on?'Studio view ↗':'3D view ↗';
    if(on && live)live.resize();
    schedule();
  }
  mode.addEventListener('click',async()=>{
    if(loadingLive)return;
    if(live){setMode(!liveOn);return;}
    loadingLive=true;mode.disabled=true;mode.textContent='Loading model…';
    try {
      const {createModel}=await import('./live-model.js');
      live=await createModel(canvas,context,()=>{setMode(false);mode.hidden=true;});
      live.setSensor(sensor);setMode(true);
    } catch {mode.textContent='3D unavailable';mode.hidden=true;setMode(false);}
    finally {loadingLive=false;mode.disabled=false;}
  });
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
