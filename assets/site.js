(() => {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const intro = $('introScreen');
  let finished = false;
  function finishIntro() {
    if (finished || !intro) return;
    finished = true;
    intro.classList.add('is-leaving');
    for (const el of document.querySelectorAll('nav,main,footer')) el.inert = false;
    document.body.classList.add('intro-done');
    setTimeout(() => intro.remove(), reduced ? 0 : 850);
  }
  if (intro) {
    if (!reduced) {
      for (const el of document.querySelectorAll('nav,main,footer')) el.inert = true;
      $('introSkip').addEventListener('click', finishIntro);
      setTimeout(finishIntro, 2900);
    } else finishIntro();
  }
  $('year').textContent = String(new Date().getFullYear());
  const nav = $('siteNav'), menu = $('menuBtn'), links = $('navLinks');
  const navSections=[...document.querySelectorAll('main section[id]')];
  let pendingScroll=false;
  const syncNav=()=>{
    pendingScroll=false;
    nav.classList.toggle('scrolled',scrollY>12);
    const current=[...navSections].reverse().find(section=>section.getBoundingClientRect().top<=Math.min(220,innerHeight*.28));
    links.querySelectorAll('a').forEach(a=>{
      if(current && a.getAttribute('href')==='#'+current.id)a.setAttribute('aria-current','true');
      else a.removeAttribute('aria-current');
    });
  };
  const onScroll=()=>{if(!pendingScroll){pendingScroll=true;requestAnimationFrame(syncNav);}};
  onScroll();
  addEventListener('scroll', onScroll, {passive:true});
  function closeMenu() {
    links.classList.remove('open');
    menu.setAttribute('aria-expanded', 'false');
    menu.setAttribute('aria-label', 'Open navigation');
  }
  menu.addEventListener('click', () => {
    const open = links.classList.toggle('open');
    menu.setAttribute('aria-expanded', String(open));
    menu.setAttribute('aria-label', open ? 'Close navigation' : 'Open navigation');
  });
  menu.setAttribute('aria-controls', 'navLinks');
  links.querySelectorAll('a').forEach(a => a.addEventListener('click', closeMenu));
  addEventListener('keydown', e => { if(e.key === 'Escape') { if(!finished) finishIntro(); else closeMenu(); } });
  addEventListener('resize', () => { if(innerWidth > 820) closeMenu(); });
  if ('IntersectionObserver' in window && !reduced) {
    const reveal = new IntersectionObserver(entries => {
      entries.forEach(entry => { if(entry.isIntersecting) { entry.target.classList.add('visible'); reveal.unobserve(entry.target); } });
    }, {threshold:.08});
    document.querySelectorAll('.reveal').forEach(el => reveal.observe(el));
    document.documentElement.classList.add('js');

  }
  // A fixed, deterministic waveform; this is deliberately not a live feed.
  const wave = Array.from({length:411}, (_, i) => {
    const t=i/410, a=13+12*Math.sin(t*8)**2+34*Math.exp(-(((t-.69)/.15)**2));
    return (i?'L':'M') + (t*820).toFixed(1) + ' ' + (120+a*(Math.sin(i*1.42)+.37*Math.sin(i*2.71)+.35*Math.sin(i*.16))).toFixed(1);
  }).join(' ');
  $('wavePath').setAttribute('d', wave);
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
  function setPressed(selector,key,value) {
    document.querySelectorAll(selector).forEach(el => {
      const active = el.dataset[key] === value;
      el.classList.toggle('active',active);
      el.setAttribute('aria-pressed',String(active));
    });
  }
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
    $('conditionMeter').style.background=warning?'#f8b66c':'#63e4cd';
    ['condition','vibration','temperature'].forEach((name,i)=>$(name+'Trend').textContent=d.trends[i]);
    $('plotTitle').textContent=m.title;
    $('chartAxis').replaceChildren(...m.ticks.map(t=>Object.assign(document.createElement('span'),{textContent:t})));
    const points=d[metric].map((v,i)=>[5+(i/(d[metric].length-1))*785, 1+(m.max-v)/(m.max-m.min)*200]);
    const line=points.map((p,i)=>(i?'L':'M')+p[0].toFixed(2)+' '+p[1].toFixed(2)).join(' ');
    $('plotLine').setAttribute('d',line);
    $('plotFill').setAttribute('d',line+' L790 201 L5 201Z');
    const color=warning?'#ffc273':'#39d6ee';
    $('plotLine').style.stroke=color;
    $('plotGradient').setAttribute('stop-color',color);
    $('plotDot').setAttribute('cx',points.at(-1)[0]);$('plotDot').setAttribute('cy',points.at(-1)[1]);
    $('plotDot').style.fill=color;
    $('chartSvg').setAttribute('aria-label','Simulated '+m.title+', '+scenario+' scenario, latest value '+last(d[metric])+' '+m.unit);
    $('insightText').textContent=d.insights[metric];
    $('dashboard').dataset.scenario=scenario;
  }
  document.querySelectorAll('button[data-scenario]').forEach(b=>b.addEventListener('click',()=>{scenario=b.dataset.scenario;renderDashboard();}));
  document.querySelectorAll('[data-chart]').forEach(b=>b.addEventListener('click',()=>{metric=b.dataset.chart;renderDashboard();}));
  renderDashboard();
  const sensorData={
    bearing:{code:'01',title:'Bearing vibration',desc:'Monitor vibration behaviour around the bearing housing to help identify changes in rotating dynamics.',parameter:'Vibration RMS',value:'2.4 mm/s',observation:'Stable trend',why:'A shift in vibration behaviour may be an early reason to investigate bearing condition and operating context.'},
    motor:{code:'02',title:'Motor condition',desc:'Follow the behaviour of the motor body and drive-end assembly as operating conditions change.',parameter:'Velocity RMS',value:'1.8 mm/s',observation:'Normal sample',why:'Comparing the same operating window can help distinguish normal variation from an emerging pattern.'},
    thermal:{code:'03',title:'Thermal monitoring',desc:'Track temperature around key motor zones and compare readings with load and ambient conditions.',parameter:'Surface temperature',value:'61 °C',observation:'Within sample band',why:'A sustained temperature shift may justify checking cooling, loading, lubrication and nearby conditions.'}
  };
  let activeSensor='bearing';
  function selectSensor(key) {
    const d=sensorData[key];
    if(!d)return;
    activeSensor=key;setPressed('[data-sensor]','sensor',key);
    const fields={sensorCode:'code',sensorTitle:'title',sensorDescription:'desc',sensorParameter:'parameter',sensorValue:'value',sensorObservation:'observation',sensorWhy:'why'};
    for(const [id,k] of Object.entries(fields)) $(id).textContent=d[k];
    dispatchEvent(new CustomEvent('mg-sensor',{detail:{sensor:key}}));
  }
  document.querySelectorAll('[data-sensor]').forEach(b=>b.addEventListener('click',()=>selectSensor(b.dataset.sensor)));
  // Keep photo-based sensor markers attached to the actual image under object-fit: cover.
  const twinStage=$('twinStage'),hotspots=twinStage.querySelector('.photo-hotspots');
  function placeHotspots(){
    const w=twinStage.clientWidth,h=twinStage.clientHeight,aspect=1500/844;
    const photoW=matchMedia("(max-width:520px)").matches?Math.min(w,h*aspect):Math.max(w,h*aspect), photoH=photoW/aspect;
    hotspots.style.width=photoW+'px';hotspots.style.height=photoH+'px';
  }
  placeHotspots();
  if('ResizeObserver' in window)new ResizeObserver(placeHotspots).observe(twinStage);
  document.querySelectorAll('[data-equipment]').forEach(a=>a.addEventListener('click',()=>{
    if(!$('equipment').value.trim())$('equipment').value=a.dataset.equipment;
  }));
  // The interactive photo is the default visual; request a 3D context only near the twin.
  let started=false;
  async function loadTwin() {
    if(started)return;started=true;
    try {
      const canvas=$('explorerMachine');
      const context=canvas.getContext('webgl2',{alpha:true,antialias:true,powerPreference:'low-power'});
      if(!context)throw new Error('WebGL2 unavailable');
      const {createTwin}=await import('./machine.js');
      await createTwin(canvas,{reduced,activeSensor,context});
    } catch {
      $('twinMode').textContent='MACHINE VISUAL / SIMULATED ASSET';
      $('twinHint').textContent='Select a numbered point on the illustration';
    }
  }
  if('IntersectionObserver' in window) {
    const io=new IntersectionObserver(entries=>{if(entries.some(e=>e.isIntersecting)){io.disconnect();loadTwin();}},{rootMargin:'250px'});
    io.observe($('twinStage'));
  } else loadTwin();
  $('contactForm').addEventListener('submit', e=>{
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
})();
