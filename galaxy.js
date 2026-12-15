/* A procedural canvas atlas. Coordinates come from the original campaign map. */
(() => {
  'use strict';
  const TAU = Math.PI * 2;
  const MIN_ZOOM = .34;
  // The Celestial Tunnel network belongs to the celestial plane, outside planetary orbits.
  const HARVEST_STARS = [
    [-210,780],[-210,390],[-210,-40],[-210,-390],[-210,-710],
    [-330,-860],[-310,-1000],[-260,-1110],[-150,-1220],[0,-1260],
    [150,-1220],[260,-1110],[310,-1000],[330,-860],[210,-710],
    [210,-390],[210,-40],[210,390],[210,780],
    [310,680],[530,680],[690,790],[740,1010],[670,1200],[470,1290],
    [270,1270],[90,1160],[0,1070],[-90,1160],[-270,1270],
    [-470,1290],[-670,1200],[-740,1010],[-690,790],[-530,680],[-310,680]
  ];
  const hash = s => [...s].reduce((n,c) => (Math.imul(n,31) + c.charCodeAt(0)) | 0, 7) >>> 0;
  const rng = seed => () => ((seed = Math.imul(seed,1664525) + 1013904223 >>> 0) / 4294967296);
  const coords = l => {
    if(l.id === 'maw') return {x:850,y:-780};
    if(l.x != null) return {x:l.x-1000,y:l.y-1000};
    const a=(l.angle-90)*Math.PI/180;
    return {x:Math.cos(a)*l.radius,y:Math.sin(a)*l.radius};
  };

  const MAX_ZOOM=5, START=1.12, LABEL_KEY='oratoria-map-labels'
  const clamp=(n,min,max)=>Math.max(min,Math.min(n,max))
  const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
  const midpoint=(a,b)=>({x:(a.x+b.x)/2,y:(a.y+b.y)/2})
  const accent={inner:'#ffcf8b',mid:'#85dadf',outer:'#b3afff',station:'#c3e4ed',unknown:'#bdd1ea',void:'#ea96d8'}
  const bands=['inner','mid','outer']
  const radii=[280,540,820]
  const featured=['oratoria','straleon','velthros','akora','echo','verdantia','drexigar','spanner']
  const names={station:'Stations',unknown:'Off the charts',void:'Beyond the rims'}
  const realm='celestial-tunnel'
  const surface=(w,h)=>{
    const c=document.createElement('canvas')
    c.width=w;c.height=h
    return c
  }
  // Bake the spheres once. Night-side lights, cloud belts and atmospheric limb
  // all use the same seed, so planets keep their identity at every scale.
  function planetTexture(loc){
    const c=surface(144,144),x=c.getContext('2d'),seed=hash(loc.id),r=rng(seed)
    const hue=({verdantia:145,echo:37,oratoria:48,velthros:15,achelion:203})[loc.id]??[191,22,152,269,38,217,337][seed%7]
    const color=(l,s=53)=>'hsl('+hue+' '+s+'% '+l+'%)'
    x.beginPath();x.arc(72,72,69,0,TAU);x.clip()
    x.fillStyle=color(45);x.fillRect(0,0,144,144)
    x.translate(72,72);x.rotate((r()-.5)*.75)
    for(let i=0;i<170;i++){
      x.globalAlpha=.07+r()*.25
      x.fillStyle=i%3===0?'#fbf3ec':color(r()*70+16,32+r()*42)
      x.beginPath();x.ellipse(r()*148-74,r()*148-74,r()*42+4,r()*(seed%2?5:14)+1,r()*.2,0,TAU);x.fill()
    }
    x.resetTransform()
    x.globalAlpha=1
    let shade=x.createRadialGradient(31,35,4,33,36,108)
    shade.addColorStop(0,'#fff3d8b0');shade.addColorStop(.43,'#edfdff14')
    shade.addColorStop(.72,'#050921ae');shade.addColorStop(1,'#020615fa')
    x.fillStyle=shade;x.fillRect(0,0,144,144)
    if(seed%3===0)for(let i=0;i<90;i++){
      const u=r()*144,v=r()*144
      if(u+v>167&&v<112){x.fillStyle='#ffcd83a8';x.fillRect(u,v,1.5,1.5)}
    }
    shade=x.createRadialGradient(72,72,57,72,72,70)
    shade.addColorStop(0,'#8bd9ff00');shade.addColorStop(.78,'#bce9ff3d');shade.addColorStop(1,'#e7f9ffde')
    x.fillStyle=shade;x.fillRect(0,0,144,144)
    return c
  }

  const markup=`
    <div class="chartTools">
      <label>Find a place<select id="worldList"><option value="">All locations</option></select></label>
      <div class="chartZoom" role="group" aria-label="Map zoom">
        <button data-act="out" aria-label="Zoom out">−</button>
        <span id="scale"></span>
        <button data-act="in" aria-label="Zoom in">+</button>
        <button data-act="reset">Reset</button>
      </div>
      <button data-act="chart" aria-pressed="false">Top down</button>
      <button data-act="names" aria-pressed="false">Always show names</button>
    </div>
    <div class="atlasGrid">
      <div class="chartPanel">
        <div class="map-stage" role="group" aria-label="Oratoria star map" aria-describedby="mapHelp">
          <canvas aria-hidden="true"></canvas>
          <div class="map-nodes"></div>
          <button class="realm-pin" hidden>✧ Celestial Tunnel</button>
        </div>
        <div class="mapReadout"><span id="underPointer">Select a place</span><span>◇ Station</span></div>
      </div>
      <aside class="map-selection" aria-label="Selected location"></aside>
    </div>
    <p id="mapHelp">Drag to pan · Wheel or pinch to zoom · Tap a world to inspect it. Use the list or tab to a planet and use the arrow keys to explore. Enter selects, + and − zoom. Names appear as space opens up. “Always show names” fits as many as possible.</p>`

  class Galaxy{
    constructor(host,data,options){
      this.host=host
      this.locations=data.locations
      this.options=options
      this.regions={...data.rims,
        station:{name:names.station,desc:'Beyond the main orbits, crews stop for repairs, introductions and a berth between flights.'},
        unknown:{name:names.unknown,desc:'Even the Outer Rim has worlds missing from the chart. Ask your DM what your character would know.'},
        void:{name:names.void,desc:'The Maw is a wound where memories and names can disappear.'}}
      host.innerHTML=markup
      const find=s=>host.querySelector(s)
      this.stage=find('.map-stage')
      this.canvas=find('canvas')
      this.ctx=this.canvas.getContext('2d',{alpha:false})
      this.list=find('select')
      this.readout=find('#underPointer')
      this.panel=find('aside')
      this.realmPin=find('.realm-pin')
      this.scale=find('#scale')
      this.abort=new AbortController()
      this.pins=new Map()
      this.positions=new Map()
      this.pointers=new Map()
      this.labels=[]
      this.worlds=this.locations.map(l=>({...l,v:coords(l),seed:hash(l.id),
        texture:this.ctx&&l.rim!=='station'&&l.id!=='maw'?planetTexture(l):null}))
      this.reduced=matchMedia('(prefers-reduced-motion: reduce)')
      this.zoom=START;this.pan={x:0,y:0};this.target={x:0,y:0,z:START}
      this.chart=false;this.always=false;this.time=0
      try{this.always=localStorage.getItem(LABEL_KEY)==='true'}catch{}
      this.namesButton=find('[data-act="names"]')
      this.namesButton.setAttribute('aria-pressed',this.always)
      const on=(el,event,fn,opts={})=>el.addEventListener(event,fn,{...opts,signal:this.abort.signal})
      for(const [key,region] of Object.entries(this.regions)){
        const group=document.createElement('optgroup')
        group.label=region.name
        const members=this.worlds.filter(l=>l.rim===key).sort((a,b)=>a.name.localeCompare(b.name))
        for(const l of members)group.append(new Option(l.name,l.id))
        this.list.append(group)
      }
      on(this.list,'change',()=>this.list.value?this.focus(this.list.value):this.reset())
      on(this.panel,'click',e=>{
        const a=e.target.closest('button')?.dataset.act
        if(a==='close')this.select(null)
        if(a==='center')this.center(this.selected)
        if(a==='home')this.options.choose(this.lookup(this.selected).name)
        if(a==='close')this.list.focus({preventScroll:true})
      })
      this.select(null)
      if(!this.ctx){
        this.stage.innerHTML='<p>Drawing unavailable. Use the list to explore every place.</p>'
        host.querySelectorAll('.chartTools button').forEach(b=>b.disabled=true)
        return
      }
      for(const l of this.worlds){
        const pin=document.createElement('button')
        pin.type='button';pin.className='world-pin';pin.tabIndex=-1
        pin.setAttribute('aria-label',l.name+' · '+this.regions[l.rim].name)
        pin.setAttribute('aria-pressed','false')
        find('.map-nodes').append(pin)
        this.pins.set(l.id,pin)
        on(pin,'focus',()=>{this.focused=l.id;this.pointer=null;this.hover=null;this.draw()})
        on(pin,'blur',()=>{this.focused=null;this.schedule()})
        on(pin,'click',()=>this.select(l.id))
      }
      on(this.realmPin,'click',()=>this.select(realm))
      on(find('.chartTools'),'click',e=>{
        const b=e.target.closest('button')
        if(!b)return
        switch(b.dataset.act){
          case 'in':this.changeZoom(1.32);break
          case 'out':this.changeZoom(1/1.32);break
          case 'reset':this.reset();break
          case 'chart':
            this.chart=!this.chart;b.setAttribute('aria-pressed',this.chart)
            this.resize()
            if(this.lookup(this.selected))this.center(this.selected)
            break
          case 'names':
            this.always=!this.always
            try{localStorage.setItem(LABEL_KEY,String(this.always))}catch{}
            b.setAttribute('aria-pressed',this.always)
            this.draw()
        }
      })
      on(this.stage,'keydown',e=>this.key(e))
      on(this.stage,'wheel',e=>{
        if(e.ctrlKey&&e.deltaMode!==0)return
        e.preventDefault()
        const delta=e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?this.height:1)
        this.changeZoom(Math.exp(clamp(-delta*.002,-.5,.5)),this.local(e))
      },{passive:false})
      on(this.stage,'pointerdown',e=>this.pointerDown(e))
      on(this.stage,'pointermove',e=>this.pointerMove(e))
      on(this.stage,'pointerleave',()=>{this.pointer=null;this.hover=null;this.stage.classList.remove('pointing');this.schedule()})
      for(const name of ['pointerup','pointercancel','lostpointercapture'])on(this.stage,name,e=>this.pointerUp(e))
      on(document,'visibilitychange',()=>{if(document.hidden)this.stop();else this.schedule()})
      this.observer=new ResizeObserver(()=>this.resize())
      this.observer.observe(this.stage)
      this.resize()
    }
    lookup(id){return this.worlds.find(l=>l.id===id)}
    select(id){
      this.selected=id
      const l=this.lookup(id)
      this.list.value=l?.id||''
      for(const [key,pin] of this.pins)pin.setAttribute('aria-pressed',key===id)
      this.realmPin.setAttribute('aria-pressed',id===realm)
      const close='<button class="ghost" data-act="close">Close</button>'
      if(id===realm){
        this.panel.innerHTML='<div role="status"><div class="tag">Celestial plane</div><h2>Celestial Tunnel</h2><p>A divine plane of existence beyond the orbits.</p></div>'+close
      }else if(l){
        const r=this.regions[l.rim]
        const canLive=l.rim!=='void'&&l.rim!=='unknown'
        this.panel.innerHTML='<div role="status"><div class="tag" style="color:'+accent[l.rim]+'">'+r.name+'</div>'+
          '<h2>'+l.name+'</h2><p class="subtitle">'+l.subtitle+'</p>'+
          (r.subtitle?'<b>'+r.subtitle+'</b>':'')+'<p>'+r.desc+'</p></div>'+
          (canLive?'<button data-act="home">Use as my home →</button>':'')+
          '<div class="row">'+(this.ctx?'<button class="ghost" data-act="center">Center</button>':'')+close+'</div>'
        if(canLive&&this.options.home){
          const note=document.createElement('small')
          note.textContent=this.options.home===l.name?'Your current home.':'Choosing this place replaces your saved home, '+this.options.home+'.'
          this.panel.querySelector('[data-act=home]').before(note)
        }
      }else{
        this.panel.innerHTML='<div class="tag">Field notes</div><h2>Choose a home</h2><p>What did you see on your walk to school?</p>'+
          ['A shuttle rising past a temple spire.','A shipyard shift changing under neon signs.','Pack animals waiting outside a busy spaceport.'].map((t,i)=>
          '<div class="rimKey"><b style="color:'+accent[bands[i]]+'">'+this.regions[bands[i]].name+'</b> '+t+'</div>').join('')+
          '<p><a href="#roots">Browse origin stories →</a></p>'
      }
      this.draw()
    }


    resize(){
      const rect=this.stage.getBoundingClientRect()
      if(!rect.width||!rect.height)return
      const old=this.base
      this.width=rect.width;this.height=rect.height
      const dpr=Math.min(devicePixelRatio||1,2)
      this.canvas.width=Math.round(this.width*dpr)
      this.canvas.height=Math.round(this.height*dpr)
      this.ctx.setTransform(this.canvas.width/this.width,0,0,this.canvas.height/this.height,0,0)
      this.tilt=this.chart?1:(this.width<700?.78:.59)
      this.rot=this.chart?0:-.12
      this.cx=this.width/2;this.cy=this.height/2+14
      this.base=Math.min((this.width-36)/2110,(this.height-94)/(2260*this.tilt))
      if(old){
        const k=this.base/old
        this.pan.x*=k;this.pan.y*=k;this.target.x*=k;this.target.y*=k
      }
      // Nearest-neighbor spacing changes with projection, never with pan.
      for(const l of this.worlds){
        const pos=this.plane(l.v)
        l.spacing=Math.min(...this.worlds.filter(q=>q!==l).map(q=>distance(pos,this.plane(q.v))))
      }
      this.makeBackground()
      this.pointer=null;this.hover=null
      this.bound(this.target)
      this.draw()
      this.schedule()
    }
    makeBackground(){const c=document.createElement('canvas');c.width=this.width;c.height=this.height;const x=c.getContext('2d'),r=rng(62842);x.fillStyle='#050a14';x.fillRect(0,0,c.width,c.height);
      for(const [px,py,radius,color] of [[.65,.44,.62,'#243c72'],[.22,.55,.45,'#17515c'],[.8,.3,.28,'#683861']]){const g=x.createRadialGradient(c.width*px,c.height*py,0,c.width*px,c.height*py,c.width*radius);g.addColorStop(0,color+'77');g.addColorStop(.4,color+'28');g.addColorStop(1,color+'00');x.fillStyle=g;x.fillRect(0,0,c.width,c.height);}
      // Wisps run behind the orbital plane; generated once per resize.
      for(let i=0;i<38;i++){const y=c.height*(.28+r()*.5),xx=c.width*r(),rr=45+r()*130;const g=x.createRadialGradient(xx,y,0,xx,y,rr);g.addColorStop(0,i%2?'#38556b10':'#444c8510');g.addColorStop(1,'#11182a00');x.fillStyle=g;x.fillRect(xx-rr,y-rr,rr*2,rr*2);}
      const count=this.width<700?380:920;
      for(let i=0;i<count;i++){const star={x:r()*c.width,y:r()*c.height,r:r()*.9+.25,a:r()*.6+.15,phase:r()*TAU};x.globalAlpha=star.a;x.fillStyle=i%9?'#c0d4e9':'#ded0b4';x.fillRect(star.x,star.y,star.r,star.r);if(star.r>1){x.globalAlpha=.05;x.beginPath();x.arc(star.x,star.y,3,0,TAU);x.fill();}}
      x.globalAlpha=1;this.background=c;
    }

    plane(v){
      const c=Math.cos(this.rot),s=Math.sin(this.rot)
      return {x:v.x*c-v.y*s,y:(v.x*s+v.y*c)*this.tilt}
    }
    project(v){
      const p=this.plane(v),s=this.base*this.zoom
      return {x:this.cx+this.pan.x+p.x*s,y:this.cy+this.pan.y+p.y*s,depth:p.y/(1100*this.tilt)}
    }
    fullyZoomedOut(){return this.zoom<=MIN_ZOOM+.005;}
    constellationPoint([xx, yy]) {
      const angle = .25, across = xx * .65, scale=2.48;
      return this.project({x:(across*Math.cos(angle)-yy*Math.sin(angle))*scale,
        y:(across*Math.sin(angle)+yy*Math.cos(angle))*scale*(this.chart?.6:1)});
    }
    drawOverviewSecrets(x) {
      const overview = this.fullyZoomedOut();
      this.stage.dataset.constellation = overview?'visible':'hidden';
      this.stage.dataset.constellationComplete = String(overview);
      this.realmPin.hidden = !overview;
      this.secretStars=[];
      if(!overview)return;
      const stars = HARVEST_STARS.map(p => this.constellationPoint(p));
      const crown = [[-330,-860],[-160,-810],[0,-790],[160,-810],[330,-860]].map(p => this.constellationPoint(p));
      this.secretStars=[...stars,...crown.slice(1,-1)];
      x.save();x.globalAlpha=.94;
      x.lineJoin='round';x.lineCap='round';
      const connect=points=>{x.beginPath();points.forEach((p,i)=>i?x.lineTo(p.x,p.y):x.moveTo(p.x,p.y));};
      connect([...stars,stars[0]]);x.strokeStyle='#759fd222';x.lineWidth=5;x.stroke();
      x.strokeStyle='#a4beed75';x.lineWidth=1.1;x.shadowColor='#829ae6';x.shadowBlur=9;x.stroke();
      connect(crown);x.strokeStyle='#a4beed5a';x.lineWidth=.9;x.stroke();x.shadowBlur=0;
      for(const [i,p] of [...stars,...crown.slice(1,-1)].entries()) {
        const radius=i%5===0?2.6:1.8;
        const halo=x.createRadialGradient(p.x,p.y,0,p.x,p.y,13);halo.addColorStop(0,'#afcaff70');halo.addColorStop(1,'#6b99ec00');
        x.fillStyle=halo;x.fillRect(p.x-13,p.y-13,26,26);x.fillStyle=i%5===0?'#f2dbb3':'#dce8ff';x.beginPath();x.arc(p.x,p.y,radius,0,TAU);x.fill();
        if(i%5===0){x.strokeStyle='#dce8ff70';x.lineWidth=.7;x.beginPath();x.moveTo(p.x-5,p.y);x.lineTo(p.x+5,p.y);x.moveTo(p.x,p.y-5);x.lineTo(p.x,p.y+5);x.stroke();}
      }
      x.restore();
      // Every connected star is part of the actual tunnel network; this is a plane, not a world.
      const tip=this.constellationPoint([0,-1260]);this.realmPosition=tip;

      const w=this.realmPin.offsetWidth,h=this.realmPin.offsetHeight
      this.realmPin.style.left=clamp(tip.x-w/2,8,this.width-w-8)+'px'
      this.realmPin.style.top=Math.max(5,tip.y-h-9)+'px'
    }
    orbits(x,core){
      const s=this.base*this.zoom
      for(const [i,r] of radii.entries()){
        const color=accent[bands[i]]
        x.beginPath();x.ellipse(core.x,core.y,s*r,s*r*this.tilt,0,0,TAU)
        x.strokeStyle=color+'0d';x.lineWidth=5;x.stroke()
        x.strokeStyle=color+'77';x.lineWidth=.95;x.setLineDash(i===2?[4,5]:[])
        x.stroke();x.setLineDash([])
        if(!this.fullyZoomedOut())for(let j=0;j<72;j++){
          const a=TAU*j/72,c=Math.cos(a),b=Math.sin(a)*this.tilt
          x.beginPath();x.moveTo(core.x+c*s*r,core.y+b*s*r)
          x.lineTo(core.x+c*(s*r+(j%6?3:7)),core.y+b*(s*r+(j%6?3:7)))
          x.strokeStyle=color+'55';x.stroke()
        }
      }
      const cr=core.radius
      let g=x.createRadialGradient(core.x,core.y,0,core.x,core.y,cr*6)
      g.addColorStop(0,'#ffde99a3');g.addColorStop(.3,'#e3af5938');g.addColorStop(1,'#ca966a00')
      x.fillStyle=g;x.fillRect(core.x-cr*6,core.y-cr*6,cr*12,cr*12)
      g=x.createRadialGradient(core.x-cr*.3,core.y-cr*.3,0,core.x,core.y,cr)
      g.addColorStop(0,'#fffdf1');g.addColorStop(.6,'#ffdf93');g.addColorStop(1,'#c67f46')
      x.fillStyle=g;x.beginPath();x.arc(core.x,core.y,cr,0,TAU);x.fill()
    }
    body(x,l,p){
      const r=p.radius
      x.save();x.translate(p.x,p.y)
      if(l.id==='maw'){
        const g=x.createRadialGradient(0,0,0,0,0,r*3)
        g.addColorStop(0,'#010209');g.addColorStop(.44,'#010209');g.addColorStop(.6,'#c26a98a6');g.addColorStop(1,'#51285600')
        x.fillStyle=g;x.fillRect(-3*r,-3*r,6*r,6*r)
        x.strokeStyle='#e693ce';x.lineWidth=1
        x.beginPath();x.ellipse(0,0,r*2,r*.8,-.25,0,TAU);x.stroke()
      }else if(l.rim==='station'){
        x.rotate(Math.PI/4);x.fillStyle='#a8d1d9';x.strokeStyle='#dafaff';x.lineWidth=1
        x.fillRect(-r*.6,-r*.6,r*1.2,r*1.2);x.strokeRect(-r,-r,2*r,2*r)
      }else{
        const g=x.createRadialGradient(0,0,.76*r,0,0,r*1.46)
        g.addColorStop(0,accent[l.rim]+'ae');g.addColorStop(1,'#77aadb00')
        x.fillStyle=g;x.fillRect(-r*1.5,-r*1.5,r*3,r*3)
        const ring=start=>{
          x.strokeStyle='#c9c7aaad';x.lineWidth=Math.max(1,r*.15)
          x.beginPath();x.ellipse(0,0,r*1.6,r*.43,-.28,start,start+Math.PI);x.stroke()
        }
        if(p.ring)ring(Math.PI)
        x.drawImage(l.texture,-r,-r,2*r,2*r)
        if(p.ring)ring(0)
      }
      x.restore()
      if(p.active){
        x.save()
        x.strokeStyle=l.id===this.selected?'#ffcf80':'#bdfaff';x.lineWidth=l.id===this.focused?2:1.25
        x.beginPath();x.arc(p.x,p.y,p.outline,0,TAU);x.stroke()
        x.restore()
      }
    }
    draw(){
      if(!this.ctx||!this.base||this.destroyed)return
      const x=this.ctx,w=this.width,h=this.height
      x.drawImage(this.background,0,0,w,h)
      const core=this.project({x:0,y:0})
      core.radius=Math.min(14*Math.sqrt(this.zoom),this.base*this.zoom*80*this.tilt)
      this.orbits(x,core)
      this.drawOverviewSecrets(x)
      const all=this.worlds.map(l=>({l,p:this.project(l.v)}))
      const visible=[]
      this.positions.clear()
      for(const {l,p} of all){
        const pin=this.pins.get(l.id)
        const scale=Math.min(1,Math.max(.52,this.base*2.6))
        const nominal=(l.rim==='station'?6:10+l.seed%9)*scale*Math.sqrt(this.zoom)*(1+p.depth*.12)
        p.ring=l.seed%7===1&&!this.chart&&nominal>5
        const extent=l.id==='maw'?3:l.rim==='station'?1.5:p.ring?1.7:1.5
        const nearest=l.spacing*this.base*this.zoom
        p.radius=Math.min(nominal,nearest*.59/extent)
        p.active=[this.selected,this.hover,this.focused].includes(l.id)
        p.outline=Math.max(p.radius+5,p.radius*extent+2)
        p.block=Math.ceil(p.active?p.outline+2:p.radius*extent+1)
        const inside=p.x>=0&&p.y>=0&&p.x<=w&&p.y<=h
        pin.hidden=!inside
        if(p.x < -p.block||p.x>w+p.block||p.y < -p.block||p.y>h+p.block)continue
        this.positions.set(l.id,p)
        if(inside){
          visible.push(l)
          pin.style.left=p.x+'px';pin.style.top=p.y+'px'
        }
        this.body(x,l,p)
      }
      const stop=visible.find(l=>l.id===this.focused)||visible.find(l=>l.id===this.selected)||visible[0]
      for(const [id,pin] of this.pins)pin.tabIndex=id===stop?.id?0:-1
      this.layoutLabels(core,visible)
      this.scale.textContent=Math.round(this.zoom*100)+'%'
      const active=this.lookup(this.hover||this.focused)||this.lookup(this.selected)
      this.readout.textContent=active?active.name+' · '+this.regions[active.rim].name:
        this.selected===realm||this.hover===realm?'Celestial Tunnel':'Select a place'
    }


    // Every caption and name is measured and painted with the same canvas font.
    // Keep all boxes in CSS pixels. No CSS hover rule can undo a rejected fit.
    layoutLabels(core,visible){
      const x=this.ctx,w=this.width,h=this.height
      const box=(p,r)=>({x:p.x-r,y:p.y-r,w:2*r,h:2*r})
      const overlaps=(a,b,pad=3)=>a.x<b.x+b.w+pad&&a.x+a.w+pad>b.x&&a.y<b.y+b.h+pad&&a.y+a.h+pad>b.y
      const used=[box(core,core.radius+3)]
      for(const p of this.positions.values())used.push(box(p,p.block))
      for(const p of this.secretStars)used.push(box(p,5))
      const origin=this.stage.getBoundingClientRect()
      // Includes optional codex HUD rectangles when this pass is ported.
      for(const el of this.host.querySelectorAll('.realm-pin,.map-hud,.map-zoom,.map-legend,.map-help,.map-selection,.map-compass,.flight-log,[data-map-overlay]')){
        if(el.hidden)continue
        const r=el.getBoundingClientRect()
        if(r.width&&r.height)used.push({x:r.left-origin.left,y:r.top-origin.top,w:r.width,h:r.height})
      }
      const canFit=b=>b.x>=6&&b.y>=6&&b.x+b.w<=w-6&&b.y+b.h<=h-6&&!used.some(r=>overlaps(b,r))
      const previous=this.labels
      this.labels=[]
      x.save();x.textAlign='left';x.textBaseline='alphabetic'
      const metrics=(text,region,active)=>{
        const size=region?(w<600?10:11):(w<600?12:13)
        const font=(region?'bold ':'')+size+'px '+(region?'Consolas, monospace':'system-ui, sans-serif')
        x.font=font
        const m=x.measureText(text)
        const left=Math.ceil(Math.max(0,m.actualBoundingBoxLeft||0))
        const above=Math.ceil(Math.max(size*.8,m.actualBoundingBoxAscent||0))
        const below=Math.ceil(Math.max(size*.24,m.actualBoundingBoxDescent||0))
        return {font,text,region,active,tx:6+left,ty:above+4,
          w:12+left+Math.ceil(Math.max(m.width,m.actualBoundingBoxRight||0)),h:above+below+8}
      }
      const place=(m,p,dx,dy,gap,id,color)=>{
        const b={x:Math.round(p.x+(dx>0?gap:dx<0?-gap-m.w:-m.w/2)),
          y:Math.round(p.y+(dy>0?gap:dy<0?-gap-m.h:-m.h/2)),w:m.w,h:m.h}
        if(!canFit(b))return false
        used.push(b)
        this.labels.push({...m,...b,id,color,p})
        return true
      }
      const world=l=>{
        const p=this.positions.get(l.id),m=metrics(l.name,false,p.active)
        const sx=p.x>=core.x?1:-1,sy=p.y>=core.y?1:-1
        const color=l.id===this.selected?'#ffdb98':p.active?'#a9fcff':'#e1eaf6'
        // Retain a hovered name's hit area if its old slot is still free.
        if(this.pointer&&this.hover===l.id){
          const old=previous.find(b=>b.id===l.id)
          if(old&&distance(old.p,p)<.1&&canFit(old)){
            used.push(old)
            this.labels.push({...old,...m,color,p})
            return
          }
        }
        const dirs=[[sx,0],[0,sy],[0,-sy],[-sx,0],[sx,sy],[sx,-sy],[-sx,sy],[-sx,-sy]]
        for(const extra of (p.active?[0,10,24,42,62]:[0,9,19])){
          for(const [dx,dy] of dirs){
            if(place(m,p,dx,dy,p.block+8+extra,l.id,color))return
          }
        }
      }
      const priority=l=>l.id===this.selected?0:l.id===this.hover?1:l.id===this.focused?2:3
      const near=l=>this.pointer?distance(this.positions.get(l.id),this.pointer):Infinity
      const order=[...visible].sort((a,b)=>priority(a)-priority(b)||
        Math.floor(Math.min(140,near(a))/28)-Math.floor(Math.min(140,near(b))/28)||
        Number(featured.includes(b.id))-Number(featured.includes(a.id))||
        this.positions.get(b.id).radius-this.positions.get(a.id).radius||a.id.localeCompare(b.id))
      for(const l of order)if(priority(l)<3)world(l)
      // Region labels get several real anchors on their own orbit. An offscreen
      // orbit never leaves a detached caption in the middle of a close-up.
      for(const i of [2,1,0,3]){
        const key=bands[i],color=accent[key]||'#f6d398'
        const m=metrics(i===3?'THE INNER LIGHT':this.regions[key].name.toUpperCase(),true,false)
        const angle=[3.6,4.3,5.1,0][i]
        const radius=(radii[i]||0)*this.base*this.zoom
        // At minimum zoom, flank the cluster with two captions per side.
        // Leave the narrow stem and the crown of the constellation exposed.
        if(this.fullyZoomedOut()){
          const dir=i===2||i===1?-1:1
          const side=i===2||i===0?-1:1
          const dy=side*(i===3?0:radius*.52*this.tilt)
          const p={x:core.x+dir*radius*.854,y:core.y+dy}
          const reach=Math.max(0,...[...this.positions.values()].map(q=>dir*(q.x-core.x)+q.block))
          const edge=core.x+dir*(reach+10)
          const left=clamp(dir>0?edge:edge-m.w,7,w-m.w-7)
          let ok=false
          for(const shift of [0,12,24,40,60,80,-14,-30]){
            const pos={x:Math.round(left),y:Math.round(core.y+side*(24+radius*this.tilt*.46+shift)-m.h/2),w:m.w,h:m.h}
            if(!canFit(pos))continue
            this.labels.push({...m,...pos,id:null,p,color})
            used.push(pos);ok=true;break
          }
          if(ok)continue
        }
        let placed=false
        for(const extra of [0,16,34,55]){
          for(const offset of [0,.32,-.32,.7,-.7,1.2,-1.2,1.7,-1.7,2.4,-2.4,Math.PI]){
            const u=Math.cos(angle+offset),v=Math.sin(angle+offset)
            const p={x:core.x+radius*u,y:core.y+radius*v*this.tilt}
            if(p.x<0||p.x>w||p.y<0||p.y>h)continue
            const dx=Math.abs(u)<.45?0:Math.sign(u),dy=Math.abs(v)<.45?0:Math.sign(v)
            if(place(m,p,dx,dy,(i===3?core.radius+9:7)+extra,null,color)){placed=true;break}
          }
          if(placed)break
        }
      }
      for(const l of order){
        if(priority(l)<3)continue
        const major=featured.includes(l.id)||l.seed%9>=7
        if(this.always||this.zoom>=1.64||(this.zoom>=.84&&(major||near(l)<80)))world(l)
      }
      // Leaders terminate at the nearest box edge. Paint text last, opaque,
      // so a later stroke can never run through an earlier name.
      for(const b of this.labels){
        const end={x:clamp(b.p.x,b.x,b.x+b.w),y:clamp(b.p.y,b.y,b.y+b.h)}
        const d=distance(end,b.p),start=(b.p.radius??0)+1
        if(d<start+3)continue
        x.beginPath()
        x.moveTo(b.p.x+(end.x-b.p.x)*start/d,b.p.y+(end.y-b.p.y)*start/d)
        x.lineTo(end.x,end.y);x.strokeStyle=b.color+(b.active?'cf':'66');x.lineWidth=.9;x.stroke()
      }
      for(const b of this.labels){
        x.fillStyle=b.active?'#1b3044':'#081222'
        x.fillRect(b.x,b.y,b.w,b.h)
        x.font=b.font;x.fillStyle=b.color
        x.fillText(b.text,b.x+b.tx,b.y+b.ty)
      }
      x.restore()
      this.stage.dataset.visibleLabels=this.labels.filter(l=>l.id).length
    }
    local(e){
      const r=this.stage.getBoundingClientRect()
      return {x:e.clientX-r.left,y:e.clientY-r.top}
    }
    hit(p,touch=false){
      const label=this.labels.find(b=>b.id&&p.x>=b.x&&p.x<=b.x+b.w&&p.y>=b.y&&p.y<=b.y+b.h)
      if(label)return label.id
      if(this.fullyZoomedOut()&&this.realmPosition&&distance(p,this.realmPosition)<16)return realm
      let nearest=null,d=Infinity
      for(const [id,q] of this.positions){
        const diff=distance(p,q)
        if(diff<=Math.max(q.radius+3,touch?22:12)&&diff<d){nearest=id;d=diff}
      }
      return nearest
    }
    pointerDown(e){
      if(e.button>0||e.target.closest('.realm-pin')||this.pointers.size>=2)return
      if(this.pointers.size===0)this.dragged=false
      else this.dragged=true
      const p=this.local(e)
      this.pointers.set(e.pointerId,{...p,down:p})
      this.stage.setPointerCapture(e.pointerId)
      this.pointer=null;this.hover=null
      this.stage.classList.add('dragging')
    }
    pointerMove(e){
      const prev=this.pointers.get(e.pointerId),now=this.local(e)
      if(!prev){
        if(!this.pointers.size&&e.pointerType!=='touch'){
          this.pointer=now
          this.hover=e.target.closest('.realm-pin')?realm:this.hit(now)
          this.stage.classList.toggle('pointing',!!this.hover)
          this.schedule()
        }
        return
      }
      if(distance(now,prev.down)>5)this.dragged=true
      if(!this.dragged)return
      this.pointers.set(e.pointerId,{...now,down:prev.down})
      if(this.pointers.size===2){
        const other=[...this.pointers].find(([id])=>id!==e.pointerId)[1]
        const d=distance(prev,other)
        if(d>3)this.changeZoom(distance(now,other)/d,midpoint(prev,other),midpoint(now,other))
      }else{
        this.target.x+=now.x-prev.x;this.target.y+=now.y-prev.y
        this.bound(this.target);this.schedule()
      }
    }
    pointerUp(e){
      const p=this.pointers.get(e.pointerId)
      if(!p)return
      this.pointers.delete(e.pointerId)
      if(!this.pointers.size)this.stage.classList.remove('dragging')
      if(e.type==='pointerup'&&!this.dragged&&distance(this.local(e),p.down)<=5){
        const id=this.hit(p.down,e.pointerType==='touch')
        if(id)this.select(id)
      }
      this.schedule()
    }
    key(e){
      if(e.altKey||e.ctrlKey||e.metaKey)return
      const dir={ArrowRight:1,ArrowDown:1,ArrowLeft:-1,ArrowUp:-1}[e.key]
      if(dir){
        const available=this.worlds.filter(l=>!this.pins.get(l.id).hidden)
        if(!available.length)return
        const index=available.findIndex(l=>l.id===this.focused)
        const next=available[(index+dir+available.length)%available.length]
        this.pins.get(next.id).focus({preventScroll:true})
      }else if(e.key==='+'||e.key==='='||e.key==='-'){
        // Zoom around the keyboard user's planet so it stays in focus.
        const p=this.positions.get(this.focused)
        this.changeZoom(e.key==='-'?1/1.32:1.32,p)
      }
      else if(e.key==='Home')this.reset()
      else if(e.key==='Escape')this.select(null)
      else return
      e.preventDefault()
    }


    // The camera stores translation in screen pixels, so easing all three
    // components together keeps an anchored zoom on the same world point.
    bound(t){
      if(t.z<=MIN_ZOOM+.005){t.z=MIN_ZOOM;t.x=t.y=0;return}
      const reach=1190*this.base*t.z*Math.min(1,(t.z-MIN_ZOOM)/.62)
      const norm=Math.hypot(t.x,t.y/this.tilt)
      if(norm>reach){t.x*=reach/norm;t.y*=reach/norm}
      // At high magnification the empty gaps between the outer orbits can
      // fill a narrow viewport. Keep at least one world in its inner 84%.
      const mx=this.width*.42,my=this.height*.42-14
      let best=Infinity,move
      for(const l of this.worlds){
        const p=this.plane(l.v),s=this.base*t.z
        const u=p.x*s+t.x,v=p.y*s+t.y
        const dx=clamp(u,-mx,mx)-u,dy=clamp(v,-my,my)-v
        const d=dx*dx+dy*dy
        if(!d)return
        if(d<best){move={dx,dy};best=d}
      }
      if(move){t.x+=move.dx;t.y+=move.dy}
    }
    changeZoom(factor,anchor={x:this.cx,y:this.cy},destination=anchor){
      const t=this.target,z=clamp(t.z*factor,MIN_ZOOM,MAX_ZOOM)
      t.x=destination.x-this.cx-(anchor.x-this.cx-t.x)*z/t.z
      t.y=destination.y-this.cy-(anchor.y-this.cy-t.y)*z/t.z
      t.z=z
      this.bound(t)
      this.hover=null;this.pointer=null
      if(this.selected===realm&&t.z>MIN_ZOOM)this.select(null)
      this.schedule()
    }
    center(id){
      const l=this.lookup(id)
      if(!l||!this.ctx)return
      const p=this.plane(l.v),z=Math.max(1.95,this.target.z)
      this.target={z,x:-p.x*this.base*z,y:-p.y*this.base*z}
      this.bound(this.target)
      this.schedule()
    }
    focus(id){
      this.center(id)
      this.select(id)
    }
    reset(){
      this.target={x:0,y:0,z:START};this.chart=false
      this.host.querySelector('[data-act="chart"]').setAttribute('aria-pressed','false')
      this.select(null)
      if(this.ctx)this.resize()
    }
    schedule(){
      if(this.raf||this.destroyed||document.hidden)return
      this.raf=requestAnimationFrame(time=>{
        this.raf=0
        const dt=clamp(time-this.time,8,36)
        this.time=time
        const t=this.target
        const moving=distance(this.pan,t)>.15||Math.abs(this.zoom-t.z)>.0003
        const k=this.reduced.matches||!moving?1:1-Math.exp(-dt/(this.pointers.size?32:73))
        const next={x:this.pan.x+(t.x-this.pan.x)*k,y:this.pan.y+(t.y-this.pan.y)*k,z:this.zoom+(t.z-this.zoom)*k}
        if(k===1)Object.assign(next,t)
        // Don't snap an easing frame back to minimum while zooming away.
        if(next.z<=MIN_ZOOM+.005&&t.z>MIN_ZOOM)next.z=Math.min(t.z,MIN_ZOOM+.006)
        this.bound(next)
        this.pan={x:next.x,y:next.y};this.zoom=next.z
        this.draw()
        if(k!==1)this.schedule()
      })
    }
    stop(){cancelAnimationFrame(this.raf);this.raf=0}
    destroy(){
      this.destroyed=true
      this.stop()
      this.abort.abort()
      this.observer?.disconnect()
    }
  }
  window.ShatteringGalaxy=Galaxy
})()
