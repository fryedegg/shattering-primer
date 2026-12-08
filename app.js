const $=s=>document.querySelector(s), esc=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
let state={},stored=true
try{state=JSON.parse(localStorage.getItem('oratoria1')||'{}')}catch{stored=false}
function save(){try{localStorage.setItem('oratoria1',JSON.stringify(state))}catch{stored=false}if($('#storage'))$('#storage').textContent=stored?'Saved in this browser on this device. Download a copy to keep or share. Nothing goes to the DM automatically.':'Browser storage unavailable. Download your notes before leaving.'}
const link=(id,label,alt=false)=>'<a class="btn '+(alt?'ghost':'')+'" href="#'+id+'">'+label+'</a>',section=(title,body,tag='')=>'<section><div class="tag">'+tag+'</div><h2>'+title+'</h2>'+body+'</section>',fold=(title,body,hint='',open=false)=>'<details '+(open?'open':'')+'><summary>'+title+(hint?'<small>'+hint+'</small>':'')+'</summary><div>'+body+'</div></details>',grid=(items,n='two')=>'<div class="grid '+n+'">'+items.join('')+'</div>',photo=(id,alt)=>artButton(id,alt),note=t=>'<div class="note">'+t+'</div>',pick=(key,value,label)=>'<button data-key="'+key+'" data-val="'+esc(value)+'">'+esc(label)+'</button>',options=(a,v)=>'<option value="">Choose…</option>'+a.map(x=>'<option '+(String(x)===String(v)?'selected':'')+'>'+esc(x)+'</option>').join('')
const abilities=['STR','DEX','CON','INT','WIS','CHA'],names=['Strength · force','Dexterity · agility','Constitution · stamina','Intelligence · reasoning','Wisdom · awareness','Charisma · presence'],scores=[17,16,16,15,14,12],levels=['','Easy','Moderate','More to track']
function home(){return note('<b>Two adventures, one level 4 character.</b> You’ll play the same person both times. <a href="#species">All official D&D 5e and 2024 species are welcome</a>, alongside Oratoria’s own peoples. Pick a home, a reason to join the crew, and someone you want to get back to.')+section('Your player guide',grid(chapters.slice(1).map(([id,,title,img,desc],i)=>'<a class="card" href="#'+id+'">'+(id==='species'?triptych(false):'<img src="'+img+'.webp" alt="">')+'<div><span class="tag">Chapter 0'+(i+1)+'</span><span class="arrow">→</span><h3>'+title+'</h3><p>'+desc+'</p></div></a>'),''),'Explore at your own pace')+note('Short on time? Pick a home, choose a class, and bring one person your character cares about. You can learn the rules as we play.')}
function skillList(){return grid(skills.map(([n,a,t])=>'<article><span class="tag">'+a+'</span><h3>'+n+'</h3>'+t+'</article>'))}
function classes(){return section('What sounds fun?','<p>Your class describes how you solve problems. Your job is up to you. A fighter can fly a shuttle. A wizard can work a night shift. Any class can try a setting skill when it makes sense.</p>'+note('Want a simple first turn? Try Fighter for a steady protector, Rogue for sneaking and clever plans, or Barbarian for a fearless rescuer. If magic excites you, Warlock has a repeatable routine.')+'<p>Difficulty estimates how many choices and resources you juggle at level 4. Each example is a character idea you can change. The twelve core classes are here, plus Artificer if available.</p><label>Show classes by complexity<select id="filter"><option value="">All classes</option>'+levels.slice(1).map((x,i)=>'<option value="'+(i+1)+'">'+x+'</option>').join('')+'</select></label><div id="jobs">'+jobs.map(([n,l,a,t,e])=>fold(n,'<p>'+t+'</p><p><b>In Oratoria</b> · '+e+'</p>'+pick('class',n,'Choose '+n),levels[l]+'  ·  Prioritize '+a)).join('')+'</div>')+section('Four Oratoria skills',photo('055','Two illustrated panels showing an astrogation chart and a pilot navigating the shear currents')+'<p>Say what you want to accomplish. The DM tells you whether to roll. Training is a separate choice to confirm with the DM. At level 4, ordinary proficiency adds +2 once. Your sheet may already include it.</p>'+skillList()+note('One stranded ship, four jobs. The navigator charts a way home, the pilot holds position, the hacker restores the docking link, and the bio-hacker stabilizes a passenger’s failing implant.'))}
function character(){return '<p id="storage"></p>'+section('Start with a person','<p>Use a few words per box. Skip anything you don’t know. These prompts are yours to change.</p><div class="panel"><label>Class<select data-field="class">'+options(jobs.map(j=>j[0]),state.class)+'</select></label><a href="#classes">Compare classes and skills</a> · <a href="#species">Browse species portraits</a>'+fields.map(([k,n,t],i)=>'<label>'+n+(i<3?'<input data-field="'+k+'" placeholder="'+esc(t)+'" value="'+esc(state[k])+'">':'<textarea data-field="'+k+'" placeholder="'+esc(t)+'">'+esc(state[k])+'</textarea>')+'</label>').join('')+'<label>Ship role or skill you want to try<select data-field="skill">'+options(skills.map(x=>x[0]),state.skill)+'</select></label></div>')+section('Plan your ability scores','<p>Assign <b>17, 16, 16, 15, 14, 12</b> in any order. These are your starting numbers before bonuses. Constitution helps everyone stay on their feet. Dexterity helps you react quickly. Your lowest score is still above average.</p><div id="advice"></div>'+grid(abilities.map((a,i)=>'<label>'+names[i]+' ('+a+')<select data-field="'+a+'">'+options([...new Set(scores)],state[a])+'</select></label>'))+'<div id="check" class="note" role="status"></div>')+section('Introduce yourself','<p>Try saying “I’m ___ from ___. The crew counts on me for ___. I’m here because ___.” Keep secrets in the private copy you send the DM.</p><button id="download">Download my notes (.txt)</button><p>This planner does not change your D&D Beyond sheet.</p>')}
function check(){if(!$('#check'))return
let left=scores.slice(),extra=[]
for(let a of abilities){let v=+state[a];if(!v)continue;let i=left.indexOf(v);if(i<0)extra.push(v);else left.splice(i,1)}
$('#check').textContent=(extra.length?'Used too often — '+extra.join(', ')+'. Change one matching box. ':'')+(left.length?'Still to assign — '+left.join(', '):'✓ All six base scores match. Enter these in D&D Beyond.')
let j=jobs.find(x=>x[0]===state.class);$('#advice').textContent=j?'For '+j[0]+', consider your highest score in '+j[2]+'.':'Pick a class above for a suggestion.'}
function beyond(){return section('One step at a time','<p><a href="#species">Any official 5e or 2024 species is welcome</a>, including Warforged and Autognomes. Keep this guide open beside the <a href="https://www.dndbeyond.com/characters/builder" target="_blank">official builder</a>. Start through the private invitation. Labels vary by device and rules version.</p><div id="count"></div><progress aria-label="Sheet setup" max="'+steps.length+'"></progress>'+steps.map(([n,t],i)=>fold((i+1)+' · '+n,'<p>'+t+'</p>'+(i===8?skillList():'')+'<label><input type="checkbox" data-field="step'+i+'" '+(state['step'+i]?'checked':'')+'> Done with step '+(i+1)+'</label>',state['step'+i]?'✓ Complete':'',i===steps.findIndex((_,k)=>!state['step'+k]))).join('')+'<p id="storage"></p>')}
function count(){if(!$('progress'))return;let n=steps.filter((_,i)=>state['step'+i]).length;$('progress').value=n;$('#count').textContent=n+' of '+steps.length+' steps complete'}
document.addEventListener('input',e=>{let el=e.target,k=el.dataset.field;if(k){state[k]=el.type==='checkbox'?el.checked:el.value;if(el.type==='checkbox'){let s=el.closest('details').querySelector('summary');s.querySelector('small')?.remove();if(el.checked)s.insertAdjacentHTML('beforeend','<small>✓ Complete</small>')}save();check();count()}if(el.id==='filter')document.querySelectorAll('#jobs details').forEach((d,i)=>d.hidden=!!el.value&&jobs[i][1]!=el.value)})
document.addEventListener('click',e=>{let b=e.target;if(b.dataset.key){state[b.dataset.key]=b.dataset.val;save();location.hash='character'}if(b.id==='download'){let lines=['The Shattering · Level 4','Class — '+(state.class||''),...fields.map(([k,n])=>n+' — '+(state[k]||'')),'Skill interest — '+(state.skill||''),'Base scores — '+abilities.map(a=>a+' '+(state[a]||'—')).join(', ')];let a=document.createElement('a');a.href=URL.createObjectURL(new Blob([lines.join('\n\n')],{type:'text/plain'}));a.download='Oratoria-character.txt';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000)}})
function render(){let i=Math.max(0,chapters.findIndex(c=>c[0]===location.hash.slice(1))),[id,,title,img,desc]=chapters[i]
document.title=title+' · Oratoria Player Guide'
$('nav').innerHTML=chapters.map(([key,label])=>'<a href="#'+key+'" '+(key===id?'aria-current="page"':'')+'>'+label+'</a>').join('')
const intro=i?'':'<p class="rimIntro">Advanced technology is common in the <b>Inner Rim</b>. The farther out you travel, the more often you’ll find worlds that feel like classic fantasy. Even the <b>Outer Rim</b> has bustling spaceports. Only its most isolated planets have little or no technology.</p>'
const actions=i?'':'<div class="row">'+link('world','Start the guide &nbsp; →')+link('character','My character',true)+'</div>'
const label=i?'Player guide &nbsp; / &nbsp; 0'+i+' of 0'+(chapters.length-1):'Oratoria &nbsp; / &nbsp; Level 4 &nbsp; / &nbsp; Two adventures'
const banner='<div class="hero '+(i?'smallHero':'')+'"><div class="wrap spread"><div class="copy"><div class="tag">✧ &nbsp; '+label+'</div><h1>'+title+'</h1><p>'+desc+'</p>'+intro+actions+'</div>'+(id==='species'?triptych(true):artButton(img,artNames[img]))+'</div></div>'
const next=i?'<div class="row">'+link(chapters[i-1][0],'← '+chapters[i-1][1],true)+link(chapters[(i+1)%chapters.length][0],i===chapters.length-1?'Back to welcome':'Next · '+chapters[i+1][1]+' →')+'</div>':''
$('#page').innerHTML=banner+'<div class="wrap '+(i&&id!=='species'?'read':'')+'">'+[home,world,roots,speciesPage,classes,character,beyond,play][i]()+next+'</div>'
check();count();save();$('#page').focus({preventScroll:true});scrollTo(0,0)}
window.addEventListener('hashchange',render)

const artNames={'058':'Residents of Harthgrove','078':'A starship passing a luminous planet','049':'The Shattering spreading across the galaxy','138':'The markets of Chromehymn','137':'Mother Rusk, hull mechanic at Port Vesper','072':'Harthgrove beneath the forest canopy','128':'Ships at Port Vesper','130':'The Dead Pixel bar'}
function artButton(id,alt){
 return '<button class="artView" data-art="'+id+'" aria-label="Enlarge artwork — '+esc(alt)+'"><img class="photo" src="'+id+'.webp" alt="'+esc(alt)+'"><span aria-hidden="true">⤢ &nbsp; Enlarge</span></button>'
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
