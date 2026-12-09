/* ROOKIE: Harbor City — Harbor City Noir starting menu.
 *
 * Shown once the Harbor Mist opening settles (the campaign driver asks
 * window.ROOKIE_NOIR_MENU.show() before falling back to the native menu).
 * The game world stays live behind the panel; H.campaignScenes.camera()
 * asks this module for a slow ambient drift shot while the menu is open.
 * Every option reuses an existing system — nothing here re-implements
 * saves, resets, the Academy, settings or the intro:
 *   Continue        -> just dismiss (the game is already live)
 *   New Game        -> an in-menu Yes/No confirm; Yes runs the game's own
 *                      #btnResetConfirm wipe, with a one-shot flag that
 *                      routes the intro start to the dialogue path so the
 *                      game restarts at the opening dialogue with Reyes
 *   Police Academy  -> HARBOR.academy.menu() (the check-in desk picker)
 *   Tactical Training -> HARBOR.academy.begin('training')
 *   Zombie Outbreak -> HARBOR.academy.begin('zombie') (entry point only;
 *                      Outbreak code itself is untouched)
 *   Settings        -> HARBOR.mainCity.openNative('menu') (previous menu)
 *   Replay Intro    -> HARBOR.mainOpening.start(true)
 * Music/ambience are never touched, so the intro score plays straight
 * through into the menu.
 */
(function(){
 'use strict';
 if(!window.ROOKIE_MAIN_CITY_ACTIVE)return;
 if(window.ROOKIE_NOIR_MENU)return;
 const H=()=>window.HARBOR;
 const enabled=new URLSearchParams(location.search).get('menu')!=='classic';
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const ITEMS=[
  {id:'continue',label:'Continue'},
  {id:'new',label:'New Game'},
  {id:'academy',label:'Police Academy'},
  {id:'training',label:'Tactical Training'},
  {id:'zombie',label:'Zombie Outbreak'},
  {id:'settings',label:'Settings'},
  {id:'credits',label:'Credits'}
 ];
 let root=null,listEl=null,creditsEl=null,panelEl=null,confirmBtns=[],open=false,openAt=0,sel=0,raf=0,padCool=0,creditsOpen=false,confirmOpen=false,confirmSel=1;
 function hasSave(){
  try{
   const p=H()?.profiles?.current();
   const raw=p&&localStorage.getItem(H().profiles.key(p));
   if(!raw)return false;
   H().validateSave(JSON.parse(raw));
   return true;
  }catch(e){return false;}
 }
 function visibleItems(){
  return ITEMS.filter(it=>it.id!=='continue'||hasSave());
 }
 function build(){
  root=document.createElement('div');
  root.className='noir-menu';root.id='noirMenu';
  root.setAttribute('role','dialog');root.setAttribute('aria-modal','true');root.setAttribute('aria-label','ROOKIE Harbor City — main menu');
  root.innerHTML=
   '<div class="noir-scrim"></div>'+
   '<div class="noir-panel">'+
    '<div class="noir-brand"><h1 class="noir-logo-main">ROOKIE</h1>'+
    '<div class="noir-logo-sub">HARBOR CITY</div>'+
    '<div class="noir-tagline">Every dock hides a story.</div>'+
    '<div class="noir-rule"></div></div>'+
    '<nav class="noir-list" aria-label="Main menu"></nav>'+
    '<div class="noir-confirm"><p class="noir-confirm-q">Start a new game?<span>Your current progress will be erased.</span></p>'+
    '<div class="noir-confirm-btns"><button type="button" class="noir-item" data-confirm="yes">Yes</button><button type="button" class="noir-item" data-confirm="no">No</button></div></div>'+
    '<button type="button" class="noir-replay">Replay Intro</button>'+
   '</div>'+
   '<div class="noir-credits"><div class="noir-credits-card">'+
    '<h2>ROOKIE</h2><h3>HARBOR CITY</h3>'+
    '<p>Created by Jay Marrero.</p>'+
    '<p>Built with the ROOKIE dev team.</p>'+
    '<p>Ocean surf: &ldquo;Ocean Coast&rdquo; by YevgVerh (CC0), via Freesound.org.<br>'+
    'Engine recordings: Mustang GT500 by VacekH (CC0), via Freesound.org.<br>'+
    'Running on pavement: AlfredHitch (CC0). Grass steps: jedg (CC0).<br>'+
    'Pavement steps: SecureSubset (CC0).<br>'+
    'Dirt step: marb7e (CC BY 4.0). All via Freesound.org.</p>'+
    '<p>Thank you for playing.</p>'+
    '<button type="button" class="noir-credits-close">Close</button>'+
   '</div></div>';
  listEl=root.querySelector('.noir-list');
  creditsEl=root.querySelector('.noir-credits');
  panelEl=root.querySelector('.noir-panel');
  confirmBtns=Array.from(root.querySelectorAll('[data-confirm]'));
  for(const b of confirmBtns){
   b.addEventListener('pointerenter',()=>selectConfirm(b.dataset.confirm==='yes'?0:1));
   b.addEventListener('click',()=>{if(b.dataset.confirm==='yes')doReset();else closeConfirm();});
  }
  for(const it of ITEMS){
   const b=document.createElement('button');
   b.type='button';b.className='noir-item';b.dataset.id=it.id;b.textContent=it.label;
   b.addEventListener('pointerenter',()=>{const v=visibleItems();const i=v.findIndex(x=>x.id===it.id);if(i>=0)select(i);});
   b.addEventListener('click',()=>activate(it.id));
   listEl.appendChild(b);
  }
  const replay=root.querySelector('.noir-replay');
  replay.addEventListener('pointerenter',()=>select(visibleItems().length));
  replay.addEventListener('click',()=>activate('replay'));
  root.querySelector('.noir-credits-close').addEventListener('click',closeCredits);
  creditsEl.addEventListener('click',e=>{if(e.target===creditsEl)closeCredits();});
  document.body.appendChild(root);
  root.inert=true;
  root.addEventListener('keydown',e=>{
   if(!open||e.key!=='Tab')return;
   const options=creditsOpen?[root.querySelector('.noir-credits-close')]:confirmOpen?confirmBtns:buttons();
   const active=options.indexOf(document.activeElement);
   e.preventDefault();options[(active+(e.shiftKey?-1:1)+options.length)%options.length]?.focus();
  });
  root.addEventListener('focusin',e=>{
   const index=buttons().indexOf(e.target);if(index>=0)select(index);
   const confirm=confirmBtns.indexOf(e.target);if(confirm>=0)selectConfirm(confirm);
  });
 }
 function buttons(){
  if(!root)return[];
  const out=[];
  for(const b of listEl.children)if(b.style.display!=='none')out.push(b);
  out.push(root.querySelector('.noir-replay'));
  return out;
 }
 function select(i){
  const bs=buttons();if(!bs.length)return;
  sel=Math.max(0,Math.min(bs.length-1,i));
  bs.forEach((b,j)=>b.classList.toggle('sel',j===sel));
 }
 function refresh(){
  const save=hasSave();
  for(const b of listEl.children)if(b.dataset.id==='continue')b.style.display=save?'':'none';
  select(Math.min(sel,buttons().length-1));
 }
 function selectConfirm(i){
  confirmSel=i;
  confirmBtns.forEach((b,j)=>b.classList.toggle('sel',j===confirmSel));
 }
 function openConfirm(){
  confirmOpen=true;confirmSel=1; /* No is the safe default */
  panelEl.classList.add('confirming');
  selectConfirm(1);
  confirmBtns[1].focus();
 }
 function closeConfirm(){
  confirmOpen=false;
  panelEl.classList.remove('confirming');
  select(sel);
  buttons()[sel]?.focus();
 }
 function doReset(){
  hide();
  /* Run the game's own reset wipe (#btnResetConfirm: clears the save,
   * fresh state, panels, save). That handler finishes by starting the
   * intro, which would replay the Harbor Mist cinematic — but Jay wants
   * a New Game to restart at the opening dialogue with Ofcr. Reyes.
   * The campaign driver's start() consumes a one-shot flag that routes
   * this one start to the dialogue path, so set it just before the
   * click. (startIntro itself is bundle-scoped and unreachable here.) */
  const btn=document.getElementById('btnResetConfirm');
  if(!btn)return;
  if(H()?.mainOpening?.startDialogue)window.__rookieDialogueReset=true;
  btn.click();
 }
 function activate(id){
  const h=H();
  if(id==='credits'){creditsEl.classList.add('show');creditsOpen=true;root.querySelector('.noir-credits-close').focus();return;}
  if(id==='new'){openConfirm();return;}
  hide();
  try{
   if(id==='continue')return;
   if(id==='academy'){h?.academy?.menu();}
   else if(id==='training'){h?.academy?.begin('training');}
   else if(id==='zombie'){h?.academy?.begin('zombie');}
   else if(id==='settings'){h?.mainCity?.openNative('menu');}
   else if(id==='replay'){if(h?.mainOpening)h.mainOpening.start(true);else window.ROOKIE?.cutscene?.startIntro?.(true);}
  }catch(e){console.error('Noir menu action failed',id,e);}
 }
 function closeCredits(){creditsEl.classList.remove('show');creditsOpen=false;buttons()[sel]?.focus();}
 let lastActivate=0;
 /* Keyboard input arrives through the campus captureKey seam in
  * v115-campus.js (it owns window key capture while the city is open and
  * hands keys to whichever modal is up, like the comic dialogue and the
  * parking encounter). Keys arrive lowercased, keydown only. */
 function key(k){
  if(!open)return;
  if(creditsOpen){if(k==='escape'||k==='enter')closeCredits();return;}
  if(confirmOpen){
   if(['arrowdown','arrowup','arrowleft','arrowright','w','s','a','d'].includes(k))confirmBtns[confirmSel^1].focus();
   else if(k==='enter'||k===' '){
    const now=performance.now();
    if(now-lastActivate<350)return;
    lastActivate=now;
    if(confirmSel===0)doReset();else closeConfirm();
   }
   else if(k==='escape')closeConfirm();
   return;
  }
  if(k==='arrowdown'||k==='s')buttons()[Math.min(sel+1,buttons().length-1)]?.focus();
  else if(k==='arrowup'||k==='w')buttons()[Math.max(0,sel-1)]?.focus();
  else if(k==='enter'||k===' '){
   const now=performance.now();
   if(now-lastActivate<350)return;
   lastActivate=now;
   const v=visibleItems();
   activate(sel<v.length?v[sel].id:'replay');
  }
  else if(k==='escape'){if(hasSave())activate('continue');}
 }
 function pollPad(){
  if(!open)return;
  raf=requestAnimationFrame(pollPad);
  const pads=navigator.getGamepads?navigator.getGamepads():[];
  let gp=null;for(const p of pads)if(p&&p.connected){gp=p;break;}
  if(!gp)return;
  if(creditsOpen){if((gp.buttons[1]?.pressed||gp.buttons[0]?.pressed)&&performance.now()>padCool){padCool=performance.now()+300;closeCredits();}return;}
  if(confirmOpen){
   const nowC=performance.now();
   const axisC=gp.axes&&gp.axes.length>1?gp.axes[1]:0;
   if((gp.buttons[12]?.pressed||gp.buttons[13]?.pressed||gp.buttons[14]?.pressed||gp.buttons[15]?.pressed||axisC>.55||axisC<-.55)&&nowC>padCool){padCool=nowC+220;selectConfirm(confirmSel^1);}
   if(gp.buttons[0]?.pressed&&nowC>padCool){padCool=nowC+300;if(confirmSel===0)doReset();else closeConfirm();}
   if(gp.buttons[1]?.pressed&&nowC>padCool){padCool=nowC+300;closeConfirm();}
   return;
  }
  const now=performance.now();
  const axis=gp.axes&&gp.axes.length>1?gp.axes[1]:0;
  const down=gp.buttons[13]?.pressed||axis>.55,up=gp.buttons[12]?.pressed||axis<-.55;
  if((down||up)&&now>padCool){padCool=now+220;key(down?'arrowdown':'arrowup');}
  if(gp.buttons[0]?.pressed&&now>padCool){padCool=now+300;const v=visibleItems();activate(sel<v.length?v[sel].id:'replay');}
  if(gp.buttons[1]?.pressed&&now>padCool){padCool=now+300;key('escape');}
 }
 function tease(visible){
  if(!enabled||open)return;
  if(!root){if(!visible)return;build();}
  root.classList.toggle('tease',visible);
 }
 function show(){
  if(!enabled)return false;
  if(open)return true;
  if(!root)build();
  refresh();sel=0;select(0);
  open=true;openAt=performance.now();
  root.classList.add('open');
  root.classList.remove('tease');
  root.inert=false;
  document.body.classList.add('noir-menu-open');
  buttons()[0]?.focus();
  raf=requestAnimationFrame(pollPad);
  return true;
 }
 function hide(){
  if(!open)return;
  open=false;creditsOpen=false;confirmOpen=false;
  creditsEl?.classList.remove('show');
  panelEl?.classList.remove('confirming');
  root?.classList.remove('open');
  root.inert=true;
  document.body.classList.remove('noir-menu-open');
  H()?.mainOpening?.dismissMenu();
  cancelAnimationFrame(raf);
 }
 function camera(){
  if(!open)return null;
  if(reduced.matches)return{x:5100,y:3760,zoom:.8,ease:1.2};
  const t=(performance.now()-openAt)/1000;
  // Slow drift around the Harbor Mist title framing (marina overlook):
  // alive, calm, and clear of the left-side panel.
  return{
   x:5075+Math.sin(t*.05)*120,
   y:3840+Math.sin(t*.034+1.3)*50,
   zoom:.8,ease:1.2
  };
 }
 window.ROOKIE_NOIR_MENU=Object.freeze({enabled,tease,show,hide,isOpen:()=>open,camera,key});
})();
