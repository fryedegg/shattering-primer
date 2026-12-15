const looks={original:'Portrait',tech:'Cyberpunk',fantasy:'Far Outer Rim'}
const questions={
 solarii:'Who first showed you where the sunlight reaches the forest floor?',
 aurelians:'What promise did you make when you received your first sun marking?',
 syralith:'Who knows the person behind your public face?',
 quorix:'Whose memory do you carry in your crystal lattice?',
 krylix:'Which memory from the hive feels most like your own?',
 draxen:'What did a rival teach you about honor?',
 vyrnari:'Which creature trusted you before anyone else did?',
 velari:'Who could recognize your markings across a dark room?',
 orpheni:'Which route do you remember without consulting a chart?',
 zephryne:'What do you hear when the water goes still?',
 tvaari:'What familiar vibration tells you that you’re home?',
 'suso-wildtype':'What discarded object have you kept through every move?',
 suso:'Who first taught you the Iron Creed?',
 warforged:'What was the first thing you chose to do entirely for yourself?',
 autognome:'Which habit of your maker do you still catch yourself copying?'
}
const lineages=peoples.flatMap(([name,home,bio])=>{
 const key=name.toLowerCase().replace("'","")
 if(key==='suso')return [
 ['suso-wildtype','Suso · Wildtype','Skarab Prime',bio+' The small Skitter-Clans make a living finding value in salvage.'],
 ['suso','Suso · SuBro','Skarab Prime',bio+' The larger Iron-Sinew lineage lives by the Iron Creed. Eat clean, lift heavy, sleep efficiently, repeat.']]
 return [[key,name,home.replace('TBD (Outer Rim)','Outer Rim'),bio]]
}).concat([
 ['warforged','Warforged','Eberron','Living constructs of wood, metal, and magic. A Warforged built for a purpose can spend a lifetime choosing a new one. In Oratoria, you might tend a sacred grove or keep a ship running far from the foundry that made you.'],
 ['autognome','Autognome','Spelljammer','Small mechanical people made by gnomes. An Autognome can strike out independently, with a personality and ambitions all their own. Perhaps you remember every star on an old chart but have no idea why your maker gave it to you.']
])
const official=k=>['warforged','autognome'].includes(k)
function portrait(k,n,mode){
 const file=k+'-'+mode+'.webp'
 return '<button class="artView" data-art="'+k+'" data-full="gallery/'+file+'" aria-label="Enlarge '+esc(n)+' · '+looks[mode]+'"><img class="photo" loading="lazy" width="512" height="848" src="gallery/small/'+file+'" alt="'+esc(n)+' pair · '+looks[mode]+'"><span>⤢ &nbsp; Enlarge</span></button>'
}
function switches(scope){
 return '<div class="switches" role="group" aria-label="'+esc(scope)+'">'+Object.entries(looks).map(([m,label])=>'<button data-look="'+m+'" aria-pressed="'+(m==='original')+'">'+label+'</button>').join('')+'</div>'
}
function speciesPage(){
 const cards=lineages.map(([k,n,h,b])=>'<article class="lineage" data-species="'+k+'"><small class="tag">'+(official(k)?'Official D&D':'Oratoria')+' · '+esc(h)+'</small><h3>'+esc(n)+'</h3>'+portrait(k,n,'original')+switches(n+' portraits')+'<p>'+esc(b)+'</p><p class="prompt">'+questions[k]+'</p>'+pick('people',n,'Choose '+n)+'</article>')
 return '<section class="collection"><h2>Who would you like to play?</h2><p>See the same two characters in their original portrait, high-tech cyberpunk gear, and high fantasy armor from an isolated Far Outer Rim world. Choose a style below to change the whole gallery, or switch one portrait at a time. Use any look that inspires you. Your character sheet determines your starting equipment.</p><p>Warforged come from Eberron and Autognomes from Spelljammer. Both are official D&D choices. You can also pick <a href="https://www.dndbeyond.com/species" target="_blank" rel="noopener">another official species</a> and type it into <a href="#character">My character</a>. For Oratoria’s custom traits, confirm a base species, custom lineage or other approved sheet option with your DM.</p><div class="galleryControls"><div><b>Change all portraits</b>'+switches('All portraits')+'</div><label>Jump to a species<select id="jumpSpecies"><option value="">Choose a portrait…</option>'+[...lineages].sort((a,b)=>a[1].localeCompare(b[1])).map(([k,n])=>'<option value="'+k+'">'+esc(n)+'</option>').join('')+'</select></label><label>Show<select id="speciesFilter"><option value="all">All illustrated peoples</option><option value="local">Oratoria originals</option><option value="official">Official D&D examples</option></select></label></div><div class="grid speciesGrid">'+cards.join('')+'</div></section>'
}
function setPressed(group,m){group.querySelectorAll('[data-look]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.look===m)))}
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-look]')
 if(!b)return
 const m=b.dataset.look,one=b.closest('.lineage')
 for(const card of one?[one]:document.querySelectorAll('.lineage')){
  const [k,n]=lineages.find(x=>x[0]===card.dataset.species)
  card.querySelector('.artView').outerHTML=portrait(k,n,m)
  setPressed(card,m)
 }
 const active=new Set([...document.querySelectorAll('.lineage [aria-pressed=true]')].map(el=>el.dataset.look))
 setPressed($('.galleryControls'),active.size===1?m:null)
})
document.addEventListener('change',e=>{
 if(e.target.id==='jumpSpecies'&&e.target.value){
  const card=document.querySelector('.lineage[data-species="'+e.target.value+'"]')
  if(card.hidden){$('#speciesFilter').value='all';$('#speciesFilter').dispatchEvent(new Event('change',{bubbles:true}))}
  card.scrollIntoView({block:'start'})
  card.querySelector('.artView').focus({preventScroll:true})
  e.target.value=''
  return
 }
 if(e.target.id!=='speciesFilter')return
 const mode=e.target.value
 document.querySelectorAll('.lineage').forEach(card=>card.hidden=mode!=='all'&&official(card.dataset.species)!==(mode==='official'))
})

function triptych(interactive){
 const panels=['original','tech','fantasy'].map(m=>'<img src="gallery/small/orpheni-'+m+'.webp" alt="Orpheni · '+looks[m]+'">').join('')
 return interactive?'<a class="triptych" href="#species" aria-label="Jump to portrait controls" data-jump="gallery">'+panels+'</a>':'<span class="triptych">'+panels+'</span>'
}

document.addEventListener('click',e=>{
 if(!e.target.closest('[data-jump]'))return
 e.preventDefault()
 $('.galleryControls').scrollIntoView()
 $('.galleryControls button').focus({preventScroll:true})
})
