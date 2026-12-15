const $=s=>document.querySelector(s), esc=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
let state={},stored=true
try{state=JSON.parse(localStorage.getItem('oratoria1')||'{}');if(!state||typeof state!=='object'||Array.isArray(state))state={}}catch{stored=false}
function save(){try{localStorage.setItem('oratoria1',JSON.stringify(state))}catch{stored=false}if($('#storage'))$('#storage').textContent=stored?'Saved in this browser on this device. Download a copy to keep or share. Nothing goes to the DM automatically.':'Browser storage unavailable. Download your notes before leaving.'}
const link=(id,label,alt=false)=>'<a class="btn '+(alt?'ghost':'')+'" href="#'+id+'">'+label+'</a>',section=(title,body,tag='')=>'<section><div class="tag">'+tag+'</div><h2>'+title+'</h2>'+body+'</section>',fold=(title,body,hint='',open=false)=>'<details '+(open?'open':'')+'><summary>'+title+(hint?'<small>'+hint+'</small>':'')+'</summary><div>'+body+'</div></details>',grid=(items,n='two')=>'<div class="grid '+n+'">'+items.join('')+'</div>',photo=(id,alt)=>artButton(id,alt,false),note=t=>'<div class="note">'+t+'</div>',pick=(key,value,label)=>'<button data-key="'+key+'" data-val="'+esc(value)+'">'+esc(label)+'</button>',options=(a,v)=>'<option value="">Choose…</option>'+a.map(x=>'<option '+(String(x)===String(v)?'selected':'')+'>'+esc(x)+'</option>').join('')
const abilities=['STR','DEX','CON','INT','WIS','CHA'],names=['Strength · force','Dexterity · agility','Constitution · stamina','Intelligence · reasoning','Wisdom · awareness','Charisma · presence'],scores=[17,16,16,15,14,12],levels=['','Easy','Moderate','More to track']

const journey=[
 ['world','Meet the galaxy','What changed two years ago?'],
 ['map','Find a home','Explore the map and origins.'],
 ['species','Choose a role','Pick a people and a class.'],
 ['character','Plan your hero','Write a hook and set scores.'],
 ['beyond','Build your sheet','Then meet us at the table.']
]
const chapterStep={world:1,map:2,roots:2,species:3,classes:3,character:4,beyond:5,play:5}
const completed=()=>steps.filter((_,i)=>state['step'+i]).length

function routeStrip(){
 return '<ol class="route">'+journey.map(([id,title,hint],i)=>
  '<li><a href="#'+id+'"><span class="stop">0'+(i+1)+'</span><b>'+title+'</b><small>'+hint+'</small></a></li>'
 ).join('')+'</ol>'
}

function mapTeaser(){
 const orbit=(r,deg,color)=>'<g transform="rotate('+deg+')"><circle r="'+r+'" stroke="'+color+'" opacity=".55"/><circle cx="'+r+'" r="5" fill="'+color+'"/></g>'
 return '<a class="teaser" href="#map"><svg aria-hidden="true" width="220" height="110" viewBox="-110 -55 220 110" fill="none"><g transform="rotate(-15) scale(1 .55)">'+
  orbit(40,158,'#ffce88')+orbit(68,305,'#84dadb')+orbit(96,30,'#aba4ff')+
  '</g><path fill="#ffe2ad" d="M0 -25 3 -3 32 0 3 3 0 25 -3 3 -32 0 -3 -3Z"/></svg><div><span class="tag">Interactive star map</span><h2>Where did you grow up?</h2>Trace the orbits and take a world home to your planner.</div><span class="arrow">↗</span></a>'
}

function home(){
 const progress=completed()
 return routeStrip()+
 section('Your first trip through Oratoria',
  '<p>In Dungeons & Dragons, you play one member of a crew. The Dungeon Master (DM) describes a scene. Tell them what you try, roll when they ask, and discover what happens together. You can learn the rules as we play.</p>'+
  note('<b>Two adventures, one level 4 character.</b> You’ll play the same person both times. <a href="#species">All official D&D 5e and 2024 species are welcome</a>, alongside Oratoria’s own peoples. Pick a home, a reason to join the crew, and someone you want to get back to.')+
  '<p>Advanced technology is common in the <b>Inner Rim</b>. The farther out you travel, the more often you’ll find worlds that feel like classic fantasy. Even the <b>Outer Rim</b> has bustling spaceports. Only its most isolated planets have little or no technology.</p>'+
  '<p>Short on time? <a href="#roots">Pick a home</a>, <a href="#classes">choose a class</a>, and bring one person your character cares about. Use <a href="#character">My character</a> for notes and the <a href="#beyond">D&D Beyond checklist</a> for your actual sheet.</p>'+
  '<a class="resume" href="#beyond"><span>'+(progress?'Your D&D Beyond checklist':'Build along with D&D Beyond')+'</span><progress aria-label="D&D Beyond setup" value="'+progress+'" max="'+steps.length+'"></progress><b>'+progress+' / '+steps.length+' →</b></a>',
 'New to D&D?')+mapTeaser()+
 section('Your player guide',grid(chapters.slice(1).map(([id,,title,img,desc],i)=>
 '<a class="card" href="#'+id+'">'+(id==='species'?triptych(false):'<img loading="lazy" src="'+img+'.webp" alt="">')+
 '<div><span class="tag">Chapter 0'+(i+1)+'</span><span class="arrow">→</span><h3>'+title+'</h3><p>'+desc+'</p></div></a>'),''),'Explore at your own pace')
}

function skillList(){return grid(skills.map(([n,a,t])=>'<article><span class="tag">'+a+'</span><h3>'+n+'</h3>'+t+'</article>'))}
function classes(){return section('What sounds fun?','<p>Your class describes how you solve problems. Your job is up to you. A fighter can fly a shuttle. A wizard can work a night shift. Any class can try a setting skill when it makes sense.</p>'+note('Want a simple first turn? Try Fighter for a steady protector, Rogue for sneaking and clever plans, or Barbarian for a fearless rescuer. If magic excites you, Warlock has a repeatable routine.')+'<p>Difficulty estimates how many choices and resources you juggle at level 4. Each example is a character idea you can change. The twelve core classes are here, plus Artificer if available.</p><label>Show classes by complexity<select id="filter"><option value="">All classes</option>'+levels.slice(1).map((x,i)=>'<option value="'+(i+1)+'">'+x+'</option>').join('')+'</select></label><div id="jobs">'+jobs.map(([n,l,a,t,e])=>fold(n,'<p>'+t+'</p><p><b>In Oratoria</b> · '+e+'</p>'+pick('class',n,'Choose '+n),levels[l]+'  ·  Prioritize '+a)).join('')+'</div>')+section('Four Oratoria skills',photo('055','Two illustrated panels showing an astrogation chart and a pilot navigating the shear currents')+'<p>Say what you want to accomplish. The DM tells you whether to roll. Training is a separate choice to confirm with the DM. At level 4, training (proficiency) adds +2 once. For the official skills your sheet already includes it in the listed bonus. For these four setting skills, add it yourself only if the DM confirms your character is trained.</p>'+skillList()+note('One stranded ship, four jobs. The navigator charts a way home, the pilot holds position, the hacker restores the docking link, and the bio-hacker stabilizes a passenger’s failing implant.'))}
function character(){return '<p id="storage"></p>'+section('Start with a person','<p>Use a few words per box. Skip anything you don’t know. These prompts are yours to change.</p><div class="panel"><label>Class<select data-field="class">'+options(jobs.map(j=>j[0]),state.class)+'</select></label><a href="#classes">Compare classes and skills</a> · <a href="#map">Choose a home on the map</a> · <a href="#species">Browse species portraits</a>'+fields.map(([k,n,t],i)=>'<label>'+n+(i<3?'<input data-field="'+k+'" placeholder="'+esc(t)+'" value="'+esc(state[k])+'">':'<textarea data-field="'+k+'" placeholder="'+esc(t)+'">'+esc(state[k])+'</textarea>')+'</label>').join('')+'<label>Ship role or skill you want to try<select data-field="skill">'+options(skills.map(x=>x[0]),state.skill)+'</select></label></div>')+section('Plan your ability scores','<p>Assign <b>17, 16, 16, 15, 14, 12</b> in any order. These are your starting numbers before bonuses. Constitution helps everyone stay on their feet. Dexterity helps you react quickly. Your lowest score is still above average. Each list shows 16 only once, but you choose 16 in two different boxes.</p><div id="advice"></div>'+grid(abilities.map((a,i)=>'<label>'+names[i]+' ('+a+')<select data-field="'+a+'">'+options([...new Set(scores)],state[a])+'</select></label>'))+'<div id="check" class="note" role="status"></div>')+section('Introduce yourself','<p>Try saying “I’m ___ from ___. The crew counts on me for ___. I’m here because ___.” Keep secrets in the private copy you send the DM.</p><button id="download">Download my notes (.txt)</button><p>This planner does not change your D&D Beyond sheet. <a href="#beyond">Take your plan to the builder checklist →</a></p>')}
// Keep the example reversible by hand. Never replace even a partial plan.
function exampleFor(job){
 const primary=job[2].split(/, | or /)
 const order=[...new Set([primary[0],...(job[0]==='Fighter'?[]:primary.slice(1)),'CON','DEX','WIS','CHA','INT','STR'])]
 return Object.fromEntries(order.map((key,i)=>[key,String(scores[i])]))
}
function check(){if(!$('#check'))return
let left=scores.slice(),extra=[]
for(let a of abilities){let v=+state[a];if(!v)continue;let i=left.indexOf(v);if(i<0)extra.push(v);else left.splice(i,1)}
$('#check').textContent=(extra.length?'Used too often — '+extra.join(', ')+'. Change one matching box. ':'')+(left.length?'Still to assign — '+left.join(', '):'✓ All six base scores match. Enter these in D&D Beyond.')
const job=jobs.find(x=>x[0]===state.class)
const advice=$('#advice')
advice.textContent=job?'For '+job[0]+', consider your highest score in '+job[2]+'.':'Pick a class in My character for a suggestion.'
if(!job||!$('[data-field="STR"]')||abilities.some(a=>state[a]))return
const example=exampleFor(job)
const button=document.createElement('button')
button.className='ghost'
button.textContent='Use this example'
button.onclick=()=>{
 if(abilities.some(a=>state[a]))return
 for(const a of abilities){
  state[a]=example[a]
  $('[data-field="'+a+'"]').value=state[a]
 }
 save();check()
 $('[data-field="STR"]').focus()
}
advice.append(' One possible spread is '+abilities.map(a=>a+' '+example[a]).join(', ')+'. You can change any number. ',button)
}

function beyond(){
 const summary=[state.name,state.class,state.people,state.home].filter(Boolean).map(esc).join(' · ')
 const plan=abilities.map(a=>a+' '+esc(state[a]||'—')).join(' · ')
 const first=steps.findIndex((_,i)=>!state['step'+i])
 return section('One step at a time',
  '<p>A character sheet keeps your abilities, spells and equipment together. Keep this guide open beside D&D Beyond. Start through the DM’s private invitation. The <a href="https://www.dndbeyond.com/characters/builder" target="_blank" rel="noopener">official builder</a> may use different labels depending on your device and rules version.</p>'+
  '<p><a href="#species">Any official 5e or 2024 species is welcome</a>, including Warforged and Autognomes. Tick the boxes here as you finish each part on D&D Beyond.</p>'+
  (summary?note('<b>Your plan</b><br>'+summary+' · <a href="#character">Edit</a>'):'')+
  '<div id="count" role="status"></div><progress id="sheetProgress" aria-label="Sheet setup" max="'+steps.length+'"></progress>'+
  steps.map(([n,t],i)=>fold((i+1)+' · '+n,'<p>'+t+'</p>'+
   (i===5&&abilities.some(a=>state[a])?note('<b>Your planned base scores</b><br>'+plan+'<div id="check"></div><div id="advice"></div>'):'')+
   (i===8?skillList():'')+'<label class="tick"><input type="checkbox" data-field="step'+i+'" '+(state['step'+i]?'checked':'')+'> Done with step '+(i+1)+'</label>',
   state['step'+i]?'✓ Complete':'',i===first)).join('')+'<p id="storage"></p>')
}
function count(){
 if(!$('#sheetProgress'))return
 const n=completed()
 $('#sheetProgress').value=n
 $('#count').textContent=n+' of '+steps.length+' steps complete'+(n===steps.length?' · Bring this sheet to both outings.':'')
}
document.addEventListener('input',e=>{let el=e.target,k=el.dataset.field;if(k){state[k]=el.type==='checkbox'?el.checked:el.value;if(el.type==='checkbox'){let s=el.closest('details').querySelector('summary');s.querySelector('small')?.remove();if(el.checked)s.insertAdjacentHTML('beforeend','<small>✓ Complete</small>')}save();check();count()}if(el.id==='filter')document.querySelectorAll('#jobs details').forEach((d,i)=>d.hidden=!!el.value&&jobs[i][1]!=el.value)})
document.addEventListener('click',e=>{let b=e.target;if(b.dataset.key){state[b.dataset.key]=b.dataset.val;save();location.hash='character'}if(b.id==='download'){let lines=['The Shattering · Level 4','Class — '+(state.class||''),...fields.map(([k,n])=>n+' — '+(state[k]||'')),'Skill interest — '+(state.skill||''),'Base scores — '+abilities.map(a=>a+' '+(state[a]||'—')).join(', ')];let a=document.createElement('a');a.href=URL.createObjectURL(new Blob([lines.join('\n\n')],{type:'text/plain'}));a.download='Oratoria-character.txt';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000)}})


// Classic scripts work from a file URL as well as GitHub Pages.
let mapAssets, atlas
function loadScript(name){
 return new Promise((resolve,reject)=>{
  const script=document.createElement('script')
  script.src=name+'.js?v=6'
  script.onload=resolve
  script.onerror=reject
  document.head.append(script)
 })
}
async function openAtlas(){
 const host=$('#atlas')
 try{
  mapAssets??=Promise.all(['starmap-data','galaxy'].map(loadScript))
  await mapAssets
  if(host.isConnected)atlas=new window.ShatteringGalaxy(host,window.ORATORIA_MAP,{
   home:state.home,
   choose:name=>{state.home=name;save();location.hash='character'}
  })
 }catch(error){
  mapAssets=null
  if(host.isConnected)host.innerHTML=note('The chart could not load. <a href="#roots">Explore the home directory</a> or reload to retry.')
  console.error(error)
 }
}
function mapPage(){
 return '<div class="mapTitle"><div><div class="tag">Step 02 / 05 &nbsp; · &nbsp; Galactic atlas</div><h1>Star map</h1></div><p>Explore the three rims, zoom in on a world and choose a home for your character.</p></div>'+
 '<div id="atlas"><p role="status">Charting the stars…</p></div>'
}
function menu(open){
 $('#menu').setAttribute('aria-expanded',String(open))
 $('#menu').textContent=open?'Close ×':'Menu'
}
$('#menu').onclick=()=>menu($('#menu').getAttribute('aria-expanded')!=='true')
$('header').addEventListener('keydown',event=>{
 if(event.key==='Escape'){menu(false);$('#menu').focus()}
})
$('.skip').onclick=e=>{e.preventDefault();$('#page').focus()}
$('header').addEventListener('click',e=>{
 const a=e.target.closest('a')
 if(!a)return
 menu(false)
 if(a.hash===location.hash){$('#page').focus({preventScroll:true});scrollTo(0,0)}
})
function bannerFor(id,title,img,desc){
 const start=id==='home'
 const label=start?'Oratoria &nbsp; / &nbsp; Level 4 &nbsp; / &nbsp; Two adventures':
 'Step 0'+chapterStep[id]+' / 05 &nbsp; · &nbsp; '+journey[chapterStep[id]-1][1]
 const actions=start?'<div class="row">'+link('world','Start here &nbsp; →')+link('map','✧ &nbsp; Star map',true)+'</div>'+
 '<a class="notesLink" href="#character">My character &nbsp; ↗</a>':''
 const art=id==='species'?triptych(true):artButton(img,artNames[img])
 return '<div class="hero '+(start?'opening':'')+'"><div class="wrap spread">'+
 '<div class="copy"><div class="tag">'+label+'</div><h1>'+(start?'<span>The</span> Shattering':title)+'</h1><p>'+desc+'</p>'+actions+'</div>'+
 '<div class="frame">'+art+'</div></div></div>'
}
function render(){
 atlas?.destroy()
 atlas=null
 menu(false)
 const i=Math.max(0,chapters.findIndex(c=>c[0]===location.hash.slice(1)))
 const [id,,title,img,desc]=chapters[i]
 document.title=title+' · Oratoria Player Guide'
 $('nav').innerHTML=chapters.map(([key,label])=>'<a href="#'+key+'" '+(key===id?'aria-current="page"':'')+'>'+label+'</a>').join('')
 const next=i?'<div class="row onward">'+link(chapters[i-1][0],'← '+chapters[i-1][1],true)+link(chapters[(i+1)%chapters.length][0],i===chapters.length-1?'Back to welcome':'Next · '+chapters[i+1][1]+' →')+'</div>':''
 const views={home,world,map:mapPage,roots,species:speciesPage,classes,character,beyond,play}
 const width=['home','species','map'].includes(id)?'':'read'
 $('#page').dataset.view=id
 $('#page').innerHTML=(id==='map'?'':bannerFor(id,title,img,desc))+'<div class="wrap '+width+'">'+views[id]()+next+'</div>'
 if(id==='map')openAtlas()
 check();count();save()
 $('#page').focus({preventScroll:true})
 scrollTo(0,0)
}
window.addEventListener('hashchange',render)

const artNames={'058':'Residents of Harthgrove','078':'A starship passing a luminous planet','049':'The Shattering spreading across the galaxy','138':'The markets of Chromehymn','137':'Mother Rusk, hull mechanic at Port Vesper','072':'Harthgrove beneath the forest canopy','128':'Ships at Port Vesper','130':'The Dead Pixel bar'}
function artButton(id,alt,hero=true){
 const [width,height]=id==='055'?[1024,1536]:['049','058','067','072'].includes(id)?[1536,1024]:[1672,941]
 const loading=hero?'fetchpriority="high"':'loading="lazy"'
 return '<button class="artView" data-art="'+id+'" aria-label="Enlarge artwork — '+esc(alt)+'"><img class="photo" width="'+width+'" height="'+height+'" '+loading+' src="'+id+'.webp" alt="'+esc(alt)+'"><span aria-hidden="true">⤢ &nbsp; Enlarge</span></button>'
}
const viewer=document.createElement('dialog')
viewer.setAttribute('aria-label','Full artwork')
viewer.innerHTML='<div class="tools"><a target="_blank" rel="noopener">Open original ↗</a><button autofocus>Close ×</button></div><img alt="">'
document.body.append(viewer)
document.addEventListener('click',e=>{
 const button=e.target.closest('[data-art]')
 if(!button)return
 const source=button.querySelector('img'),large=viewer.querySelector('img')
 large.src=button.dataset.full||source.src
 large.alt=source.alt
 viewer.querySelector('a').href=large.src;viewer.querySelector('a').textContent=button.dataset.full?'Full-size portrait ↗':'Open original ↗'
 viewer.querySelector('.switches')?.remove()
 if(button.dataset.full){
  viewer.insertAdjacentHTML('beforeend',switches('Enlarged portrait'))
  const group=viewer.querySelector('.switches')
  setPressed(group,button.closest('.lineage').querySelector('[aria-pressed=true]').dataset.look)
  group.onclick=event=>{
   event.stopPropagation()
   const mode=event.target.closest('[data-look]')?.dataset.look
   if(!mode)return
   const key=button.dataset.art
   large.src='gallery/'+key+'-'+mode+'.webp'
   large.alt=lineages.find(x=>x[0]===key)[1]+' pair · '+looks[mode]
   viewer.querySelector('a').href=large.src
   setPressed(group,mode)
  }
 }
 viewer.showModal()
})
viewer.addEventListener('click',e=>{if(e.target===viewer||e.target.closest('button'))viewer.close()})
window.addEventListener('hashchange',()=>viewer.close())
