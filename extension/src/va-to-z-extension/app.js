/* Donation link: set DONATE_URL to your donation page (e.g. 'https://...'). Leave '' to show "Donation link coming soon". */
var DONATE_URL='';
var GOOGLE_CLIENT_ID='403035756867-jlkd0q7l90p4qtcgih0noikn0mc7anb3.apps.googleusercontent.com';var GOOGLE_ORIGIN='https://rrkennedy69.github.io',SITE_URL='https://rrkennedy69.github.io/VA-to-Z/'; // Google OAuth Web client ID for Cloud Backup (Drive appDataFolder). Empty = cloud backup turned off.
var IS_EXT=!!(window.VATOZ_EXT);if(IS_EXT)document.documentElement.classList.add("isext");var IS_POPUP=IS_EXT&&/[?&]popup=1/.test(location.search);if(IS_POPUP)document.documentElement.classList.add("ispopup");
/*CALC_START*/
// OFFICIAL method = 38 CFR 4.25 Table I: arrange in order of severity; combine two at a time; each result is
// the whole number shown in Table I (= a + b*(100-a)/100 rounded half up; verified against all 684 entries
// of Table I from eCFR); the final combined value is converted to the nearest 10 (5 rounds up).
// Bilateral factor (38 CFR 4.26): combine the paired-extremity ratings "as usual" (Table I), add 10% of that
// value (not combined), rounded to the nearest whole number as in the 4.26 example (19 + 1.9 = 21), and treat
// it as one disability. 4.26(b): all four extremities go into one factor. 4.26(c): needs a compensable rating on
// each side of the pair. 4.26(d): if leaving some bilateral ratings out of the factor gives a higher result,
// they are left out (most favorable to the veteran).
// EXACT method (informational only): same order, full precision, no intermediate rounding.
function fix(x){return Math.round(x*1e9)/1e9}
function h2(x){return (Math.round(fix(x)*100)/100).toFixed(2)}
function tableCombine(a,b){return Math.floor((100*a+b*(100-a)+50)/100)} // Table I cell (integers)
function sortDesc(l){return l.filter(function(x){return x>0}).slice().sort(function(x,y){return y-x})}
function combineTable(list,steps,label){var a=sortDesc(list),c=0;for(var i=0;i<a.length;i++){var p=c;c=i===0?a[0]:tableCombine(c,a[i]);if(c>100)c=100;if(steps)steps.push((label||'')+(i===0?'Start with '+a[0]+'%':'Table I: '+p+' and '+a[i]+' combine to '+c+'%'))}return c}
function combineExact(list){var a=sortDesc(list),c=0;for(var i=0;i<a.length;i++)c=fix(c+a[i]*(100-c)/100);return c}
function combineValues(list){return combineTable(list)}
function toTen(v){return Math.min(100,Math.floor(v/10+0.5)*10)}
function bilGroup(e){return e.limb?(e.part==='arm'||e.part==='leg'?e.part:'limb'):''}
function pairOK(list){var q={};list.forEach(function(e){var gg=bilGroup(e);q[gg]=q[gg]||{L:0,R:0};if(e.side==='L'||e.side==='B')q[gg].L=1;if(e.side==='R'||e.side==='B')q[gg].R=1});
  var ok={};for(var k in q)ok[k]=!!(q[k].L&&q[k].R);return ok}
// evaluate one choice of which limb entries go into the bilateral factor
function evalChoice(all,inSet,steps){
  var bil=[],others=[];all.forEach(function(e,i){if(inSet[i])bil.push(e.pct);else others.push(e.pct)});
  var r={bilCombined:0,bilFactor:0,bilValue:0,exBilValue:0};
  if(bil.length){r.bilCombined=combineTable(bil,steps,'Bilateral: ');r.bilFactor=r.bilCombined/10;r.bilValue=Math.min(100,Math.floor(r.bilCombined*1.1+0.5+1e-9));
    if(steps)steps.push('Bilateral factor: '+r.bilCombined+'% + 10% of it ('+h2(r.bilFactor)+') = '+h2(r.bilCombined+r.bilFactor)+'%, rounded to '+(r.bilValue<100?r.bilValue+'%':Math.floor(r.bilCombined*1.1+0.5+1e-9)+'%, capped at 100%')+' and used as one rating');
    r.exBilValue=fix(combineExact(bil)*1.1);}
  var offList=others.concat(bil.length?[r.bilValue]:[]);
  r.whole=combineTable(offList,steps,bil.length?'All: ':'');
  r.exact=combineExact(others.concat(bil.length?[r.exBilValue]:[]));
  return r;
}
// entries: [{pct, side:'L'|'R'|'B'|'', limb:bool, part:'arm'|'leg'|''}]
function vaCombined(entries){
  var all=entries.filter(function(e){return e.pct>0});
  var limbIdx=[];all.forEach(function(e,i){if(bilGroup(e))limbIdx.push(i)});
  // a set qualifies if, for every group it uses, it has both a left and a right side (4.26(c))
  function qualifies(set){var used=all.filter(function(e,i){return set[i]});if(!used.length)return true;var ok=pairOK(used);for(var k in ok)if(!ok[k])return false;return true}
  var full={},okAll=pairOK(limbIdx.map(function(i){return all[i]}));limbIdx.forEach(function(i){if(okAll[bilGroup(all[i])])full[i]=true});
  var best=full,bestR=evalChoice(all,full),n=limbIdx.length;
  if(n&&n<=12){for(var m=0;m<(1<<n);m++){var set={};for(var j=0;j<n;j++)if(m&(1<<j))set[limbIdx[j]]=true;if(!qualifies(set))continue;var r=evalChoice(all,set);if(r.whole>bestR.whole){best=set;bestR=r}}}
  var steps=[];var R=evalChoice(all,best,steps);
  var inBil=Object.keys(best).length,excluded=Object.keys(full).filter(function(i){return !best[i]}).length;
  var rounded=toTen(R.whole);var exactRounded=toTen(Math.floor(R.exact+0.5));
  steps.push('Combined value '+R.whole+'% → official rating '+rounded+'% (nearest 10, 5 rounds up)');
  var pairs=Object.keys(pairOK(all.filter(function(e,i){return best[i]})))
  return {whole:R.whole,rounded:rounded,exact:R.exact,exactStr:h2(R.exact),exactRounded:exactRounded,differs:exactRounded!==rounded,
    bilateral:inBil>0,bilCombined:R.bilCombined,bilFactor:R.bilFactor,bilValue:R.bilValue,bilCombinedStr:String(R.bilCombined),bilFactorStr:h2(R.bilFactor),bilValueStr:String(R.bilValue),
    excludedFromBilateral:excluded,steps:steps,pairs:inBil?pairs:[]};
}
// Monthly compensation estimate from embedded VA rate tables (basic + optional SMC).
// smc = {level:''|'S'|'L'|'L½'|'M'|'M½'|'N'|'N½'|'O/P'|'R.1'|'R.2'|'T', k:0..3}
// SMC levels replace the basic rate (VA SMC tables, which include dependents). SMC-K is added to the basic
// rate (any rating 0-100%) and to all SMC rates except O/P and R (va.gov), 1 to 3 awards. 38 U.S.C. 1114(k)
// caps: basic (or S) + K may not exceed the SMC-L rate; L through N (incl. half-steps) + K may not exceed the
// SMC-O/P rate. Caps are applied to the Veteran-alone amounts; dependent amounts are added on top.
function depIdx(d){var sp=d.spouse?1:0,par=Math.min(2,d.parents|0);return sp?(par===0?1:par===1?2:3):(par===0?0:par===1?4:5)}
function vaPay(R,rating,d,smc){
  d=d||{};smc=smc||{};var level=smc.level||'',k=Math.max(0,Math.min(3,smc.k|0));
  var kids=Math.max(0,d.kids|0),sch=Math.max(0,d.school|0),idx=depIdx(d),lines=[],total=0,alone=0,depPart=0,K=R.smc?R.smc.k:0;
  function m(x){return '$'+x.toFixed(2)}
  if(level){
    var T=R.smc,col=level==='R.2'||level==='T'?'R.2/T':level,tb=(kids+sch>0)?T.child:T.noChild;
    var base=tb[col][idx];alone=T.noChild[col][0];
    lines.push('SMC-'+level+' basic rate'+(kids+sch>0?' (includes 1 child)':'')+': '+m(base));
    depPart=base-alone;
    if(kids+sch>0){var addK=kids>0?kids-1:0,addS=kids>0?sch:sch-1;
      if(kids===0){var df=T.addSchool-T.addU18;depPart+=df;lines.push('First child is in school (school rate minus under-18 rate): +'+m(df)+' (estimate)')}
      if(addK>0){depPart+=addK*T.addU18;lines.push(addK+' more child(ren) under 18 × '+m(T.addU18))}
      if(addS>0){depPart+=addS*T.addSchool;lines.push(addS+' more child(ren) in school × '+m(T.addSchool))}}
    if(d.spouse&&d.aa){depPart+=T.spouseAA;lines.push('Spouse Aid & Attendance: +'+m(T.spouseAA))}
    var kOK=!(level==='O/P'||level.charAt(0)==='R'||level==='T');
    if(k&&kOK){var cap=(level==='S')?T.noChild.L[0]:T.noChild['O/P'][0],want=alone+k*K,got=Math.min(want,cap);
      lines.push('SMC-K × '+k+': +'+m(k*K)+(got<want?' (limited by the 38 U.S.C. 1114(k) cap: Veteran-alone amount can’t go over '+m(cap)+'; −'+m(want-got)+')':''));alone=got}
    else if(k&&!kOK)lines.push('SMC-K is not added to SMC-'+level+' (VA rule)');
    total=alone+depPart;
  } else {
    if(rating<10&&!k)return {total:0,lines:['0% ratings do not pay monthly compensation.']};
    var r=String(rating);
    if(rating<10){alone=0;lines.push('Basic rate at 0%: $0.00')}
    else if(rating<30){alone=R.flat[r];lines.push('Basic rate at '+r+'% (dependents do not change pay below 30%): '+m(alone))}
    else{var tb2=(kids+sch>0)?R.child:R.noChild,b2=tb2[r][idx];alone=R.noChild[r][0];depPart=b2-alone;lines.push('Basic rate'+(kids+sch>0?' (includes 1 child)':'')+': '+m(b2));
      if(kids+sch>0){var aK=kids>0?kids-1:0,aS=kids>0?sch:sch-1;
        if(kids===0){var df2=R.addSchool[r]-R.addU18[r];depPart+=df2;lines.push('First child is in school (school rate minus under-18 rate): +'+m(df2)+' (estimate)')}
        if(aK>0){depPart+=aK*R.addU18[r];lines.push(aK+' more child(ren) under 18 × '+m(R.addU18[r]))}
        if(aS>0){depPart+=aS*R.addSchool[r];lines.push(aS+' more child(ren) in school × '+m(R.addSchool[r]))}}
      if(d.spouse&&d.aa){depPart+=R.spouseAA[r];lines.push('Spouse Aid & Attendance: +'+m(R.spouseAA[r]))}}
    if(k&&R.smc){var cap2=R.smc.noChild.L[0],w2=alone+k*K,g2=Math.min(w2,cap2);lines.push('SMC-K × '+k+': +'+m(k*K)+(g2<w2?' (limited by the 38 U.S.C. 1114(k) cap: Veteran-alone amount can’t go over '+m(cap2)+'; −'+m(w2-g2)+')':''));alone=g2}
    total=alone+depPart;
  }
  return {total:Math.round(total*100)/100,lines:lines};
}
/*CALC_END*/

var CFR=JSON.parse(document.getElementById('cfr').textContent);
var RATES=JSON.parse(document.getElementById('rates').textContent);
var BYDC={};CFR.forEach(function(e){BYDC[e.c]=e});
var KEY='vaHelper.v1';
var S={apiKey:'',model:'grok-4.7',calc:{entries:[],deps:{spouse:0,aa:0,parents:0,kids:0,school:0}},claims:{},order:[],current:null,tab:'intro'};
var storageOK=true;
function $(id){return document.getElementById(id)}
function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}
/* ---------- storage: IndexedDB (primary) + localStorage mirror ---------- */
var DB=null,DBERR='',BOOTED=false;
function idbOpen(){return new Promise(function(res){try{if(!window.indexedDB){DBERR='IndexedDB is not available in this browser';return res(null)}
  var r=indexedDB.open('vaToZ',1);r.onupgradeneeded=function(){var d=r.result;if(!d.objectStoreNames.contains('kv'))d.createObjectStore('kv');if(!d.objectStoreNames.contains('files'))d.createObjectStore('files')};
  r.onsuccess=function(){res(r.result)};r.onerror=function(){DBERR=String((r.error&&r.error.message)||'could not open');res(null)};r.onblocked=function(){DBERR='database blocked';res(null)}}catch(e){DBERR=e.message;res(null)}})}
function idb(store,mode,fn){return new Promise(function(res,rej){if(!DB)return rej(new Error(DBERR||'No database'));try{var tx=DB.transaction(store,mode),r=fn(tx.objectStore(store)),out;if(r)r.onsuccess=function(){out=r.result};tx.oncomplete=function(){res(out)};tx.onerror=tx.onabort=function(){rej(tx.error||new Error('Storage error'))}}catch(e){rej(e)}})}
function idbGet(s,k){return idb(s,'readonly',function(st){return st.get(k)})}
function idbPut(s,k,v){return idb(s,'readwrite',function(st){return st.put(v,k)})}
function idbDel(s,k){return idb(s,'readwrite',function(st){return st.delete(k)})}
function idbClear(s){return idb(s,'readwrite',function(st){return st.clear()})}
var saveT=null;
function setInd(m){var i=$('saveInd');if(i)i.textContent=m}
function savedOK(where){storageOK=true;var t=new Date(S._savedAt);$('saveStatus').textContent='Saved on this device'+(where?' ('+where+')':'')+' at '+t.toLocaleTimeString();setInd('All changes saved')}
function saveFail(e){storageOK=false;$('saveStatus').innerHTML='<span class="err">Could not save in this browser ('+esc(e&&e.message||'storage blocked')+'). Use <a href="#" data-go="tool-backup">Download Backup in Tools</a> to keep your work.</span>';$('saveInd').innerHTML='<a href="#" data-go="tool-backup" style="color:#ffc72c">⚠ Not saved · Back up</a>'}
function saveNow(){clearTimeout(saveT);try{renderWelcome()}catch(e){}if(!BOOTED)return;S._savedAt=new Date().toISOString();var json=JSON.stringify(S),okLS=false;
  try{localStorage.setItem(KEY,json);okLS=true}catch(e){}
  if(DB){idbPut('kv','state',json).then(function(){savedOK()},function(e){if(okLS)savedOK('backup copy only');else saveFail(e)})}
  else if(okLS)savedOK('basic storage');else saveFail(new Error(DBERR||'storage blocked'));
  scheduleMirror();renderRemind();try{cloudOnSave()}catch(e){}}
function welcomeName(){var p=S.profile&&S.profile.f||{},n=String(p.first||'').trim();if(!n){var v=S.vaData&&S.vaData.profile;n=String(v&&v.first||'').trim()}
  return n.toLowerCase().replace(/(^|[\s\-'’])([a-z])/g,function(m,a,b){return a+b.toUpperCase()})}
function renderWelcome(){var el=$('welcome');if(!el)return;var n=welcomeName();el.hidden=!n;el.textContent=n?'Welcome, '+n:'';el.title=n?'Welcome, '+n:''}
var ADOPTING=false; // true while loading data another tab/window just saved: saving it again would make the tabs re-render each other forever
function save(){if(ADOPTING)return;renderWelcome();clearTimeout(saveT);setInd('Saving…');saveT=setTimeout(saveNow,IS_POPUP?60:250)}
async function boot(){DB=await idbOpen();var a=null,b=null;
  if(DB){try{var j=await idbGet('kv','state');if(j)a=JSON.parse(j)}catch(e){}}
  try{var l=localStorage.getItem(KEY);if(l)b=JSON.parse(l)}catch(e){}
  var pick=(a&&b)?(((b._savedAt||'')>(a._savedAt||''))?b:a):(a||b);
  if(pick)for(var k in pick)S[k]=pick[k];
  BOOTED=true;init();try{cloudBoot()}catch(e){}if(DB&&!a&&b)saveNow(); // one-time migration from localStorage
  requestPersist();await dirBoot();renderRemind();document.body.setAttribute('data-ready','1');try{applyIntent()}catch(e){}}
/* persistent storage */
async function requestPersist(){var el=$('storageInfo');if(!el)return;var h='';
  try{if(navigator.storage&&navigator.storage.persist){var p=await navigator.storage.persisted();if(!p)p=await navigator.storage.persist();
      h+=p?'<b class="ok">✓ Storage protected.</b> Your browser has agreed not to erase this app\'s data when space runs low.':'<b class="err">Storage not protected.</b> The browser may erase this app\'s data if the device runs low on space or you clear browsing data. Keep backups.'}
    else h+='This browser can\'t protect storage from cleanup. Keep backups.';
    if(navigator.storage&&navigator.storage.estimate){var e=await navigator.storage.estimate();h+='<br>Using '+fmtSize(e.usage||0)+(e.quota?' of about '+fmtSize(e.quota)+' available':'')+'.'}}catch(x){h+='Storage status unavailable.'}
  if(!DB)h+='<br><span class="err">Document storage (IndexedDB) is not available here: '+esc(DBERR)+'. Settings still save, but documents can\'t be stored.</span>';
  if(IS_SAFARI_FILE)h+='<br><span class="err">Safari note:</span> Safari limits storage for pages opened as a file. Data may not be kept or may be erased after 7 days without use. Make backups often.';
  el.innerHTML=h}
var IS_SAFARI_FILE=location.protocol==='file:'&&/Safari\//.test(navigator.userAgent)&&!/Chrome|Chromium|CriOS|Edg|Android/.test(navigator.userAgent);
function fmtSize(n){n=+n||0;return n<1024?n+' B':n<1048576?(n/1024).toFixed(1)+' KB':n<1073741824?(n/1048576).toFixed(1)+' MB':(n/1073741824).toFixed(2)+' GB'}
/* files: gzip when it helps, SHA-256 integrity */
var CAN_GZ=typeof CompressionStream==='function'&&typeof DecompressionStream==='function';
async function sha(buf){if(!(window.crypto&&crypto.subtle))return '';var h=await crypto.subtle.digest('SHA-256',buf);return Array.prototype.map.call(new Uint8Array(h),function(x){return x.toString(16).padStart(2,'0')}).join('')}
async function gzip(buf,compress){var s=new Blob([buf]).stream().pipeThrough(compress?new CompressionStream('gzip'):new DecompressionStream('gzip'));return await new Response(s).arrayBuffer()}
async function storeFile(id,buf,type,expectHash){var hash=await sha(buf);if(expectHash&&hash&&hash!==expectHash)throw new Error('Integrity check failed');var data=buf,gz=false;
  if(CAN_GZ){try{var c=await gzip(buf,true);if(c.byteLength<buf.byteLength*0.97){data=c;gz=true}}catch(e){}}
  await idbPut('files',id,{data:data,gz:gz,type:type||'',hash:hash});
  var back=await readFile(id); if(back.buf.byteLength!==buf.byteLength)throw new Error('Saved copy did not match');
  return {gz:gz,stored:data.byteLength,hash:hash}}
async function readFile(id){var r=await idbGet('files',id);if(!r)throw new Error('File is missing from storage');var buf=r.data instanceof ArrayBuffer?r.data:await new Blob([r.data]).arrayBuffer();
  if(r.gz)buf=await gzip(buf,false);if(r.hash){var h=await sha(buf);if(h&&h!==r.hash)throw new Error('Integrity check failed: this file is damaged')}return {buf:buf,type:r.type}}
function b64(buf){return new Promise(function(res){var fr=new FileReader();fr.onload=function(){res(String(fr.result).split(',')[1]||'')};fr.readAsDataURL(new Blob([buf]))})}
function unb64(s){var bin=atob(s),u=new Uint8Array(bin.length);for(var i=0;i<bin.length;i++)u[i]=bin.charCodeAt(i);return u.buffer}
document.addEventListener('input',function(e){if(e.target.id!=='q'&&e.target.id!=='imp'&&e.target.id!=='imp2'&&e.target.id!=='cMsg')save()},true);
document.addEventListener('change',function(e){if(e.target.id!=='imp'&&e.target.id!=='imp2'&&!e.target.dataset.up)save()},true);
window.addEventListener('beforeunload',saveNow);
document.addEventListener('visibilitychange',function(){if(document.visibilityState==='hidden')saveNow()});
window.addEventListener('pagehide',saveNow);

/* ---------- tabs ---------- */
function tab(t){if(t==='setup'){goTool('tools-setup');return}if(t==='calc'||t==='data')t='tools';S.tab=t;document.querySelectorAll('section').forEach(function(s){s.classList.toggle('on',s.id===t)});document.querySelectorAll('#nav button').forEach(function(b){b.classList.toggle('on',b.dataset.t===t)});if(t==='claims')renderClaims();if(t==='status')renderStatus();if(t==='docs')renderDocs();save();window.scrollTo(0,0)}
$('getStarted').addEventListener('click',function(){goTool('tools-setup')});
$('nav').addEventListener('click',function(e){if(e.target.dataset.t)tab(e.target.dataset.t)});
function goTool(id){if(S.tab!=='tools')tab('tools');var el=$(id);if(!el)return;if(el.tagName==='DETAILS')el.open=true;setTimeout(function(){var y=el.getBoundingClientRect().top+window.scrollY-150;window.scrollTo({top:y,behavior:'smooth'});var s=el.querySelector('summary');if(s)s.focus({preventScroll:true})},30)}
document.addEventListener('click',function(e){var b=e.target.closest&&e.target.closest('[data-go]');if(b){e.preventDefault();goTool(b.dataset.go)}});
function toolSums(){try{renderSyncLast();}catch(e){}try{renderCloud()}catch(e){}try{var r=vaCombined(S.calc.entries),sm=S.calc.smc||{},p=vaPay(RATES,r.rounded,S.calc.deps,sm);
  $('sum-calc').textContent=(S.calc.entries.length||sm.level||sm.k)?('Official rating '+r.rounded+'% · '+money(p.total)+'/mo'+(sm.level||sm.k?' · SMC':'')):'Combine your ratings and estimate monthly pay';}catch(x){}
  $('sum-backup').textContent=(S.lastBackup?'Last backup: '+new Date(S.lastBackup).toLocaleDateString():'No backup saved yet — tap to make one')+(DIRSTATE==='ok'?' · Save folder on':DIRSTATE==='needs'?' · Save folder needs reconnect':'');
  $('sum-clear').textContent='Erase everything on this device';
  $('sum-about').textContent=CFR.length+' diagnostic codes · '+RATES.year}

/* ---------- setup ---------- */
$('saveKey').onclick=function(){S.apiKey=$('apikey').value.trim();S.model=$('model').value.trim()||'grok-4.7';saveNow();$('testOut').innerHTML='<span class="ok">Saved.</span>'};
$('apikey').addEventListener('input',function(){S.apiKey=this.value.trim();save()});
$('model').addEventListener('input',function(){S.model=this.value.trim()||'grok-4.7';save()});
$('showKey').onclick=function(){var i=$('apikey');i.type=i.type==='password'?'text':'password'};
async function callGrok(messages){
  if(!S.apiKey)throw new Error('No API key yet. Add one on the Setup tab.');
  var r=await fetch('https://api.x.ai/v1/chat/completions',{method:'POST',headers:{'Content-Type':'application/json','Authorization':'Bearer '+S.apiKey},body:JSON.stringify({model:S.model||'grok-4.7',messages:messages})});
  var j=null;try{j=await r.json()}catch(e){}
  if(!r.ok){var m=(j&&(j.error&&(j.error.message||j.error)||j.message))||('HTTP '+r.status);throw new Error(typeof m==='string'?m:JSON.stringify(m))}
  return j.choices[0].message.content;
}
$('testKey').onclick=async function(){S.apiKey=$('apikey').value.trim();S.model=$('model').value.trim()||'grok-4.7';save();$('testOut').textContent='Testing...';
  try{var a=await callGrok([{role:'user',content:'Reply with exactly: Connection OK'}]);$('testOut').innerHTML='<span class="ok">Works!</span> Model '+esc(S.model)+' replied: '+esc(a)}
  catch(e){$('testOut').innerHTML='<span class="err">Test failed:</span> '+esc(e.message)+'<br><span class="muted">Check the key, the model name, your xAI credits, and your internet connection.</span>'}};

/* ---------- calculator ---------- */
var EXT=null; // 'arm:L' etc
function migrateCalc(){var c=S.calc||(S.calc={});c.entries=(c.entries||[]).map(function(e){var o={name:e.name||'',pct:+e.pct||0,side:e.side||'',limb:!!e.limb,part:e.part||''};if(e.va)o.va=e.va;return o});var d=c.deps||(c.deps={});['spouse','aa','parents','kids','school'].forEach(function(k){d[k]=Math.max(0,+d[k]||0)});if(d.parents>2)d.parents=2;if(!d.spouse)d.aa=0;var sm=c.smc||(c.smc={level:'',k:0});sm.level=sm.level||'';sm.k=Math.max(0,Math.min(3,+sm.k||0))}
(function(){var h='';for(var p=10;p<=100;p+=10)h+='<button type="button" data-pct="'+p+'">'+p+'%</button>';$('pctBtns').innerHTML=h})();
$('extBtns').addEventListener('click',function(e){var b=e.target.closest('[data-ext]');if(!b)return;EXT=(EXT===b.dataset.ext)?null:b.dataset.ext;showExt()});
function showExt(){document.querySelectorAll('#extBtns button').forEach(function(b){var on=b.dataset.ext===EXT;b.classList.toggle('on',on);b.setAttribute('aria-pressed',on)});
  $('extHint').textContent=EXT?'Next rating goes on: '+extName(EXT.split(':')[0],EXT.split(':')[1])+'. Tap it again to cancel.':'No body part chosen: next rating is added as "other" (not an arm or leg).'}
function extName(part,side){return (side==='L'?'Left ':side==='R'?'Right ':side==='B'?'Both ':'')+(part==='arm'?'Arm':part==='leg'?'Leg':'Limb')}
$('pctBtns').addEventListener('click',function(e){var b=e.target.closest('[data-pct]');if(!b)return;var en={name:'',pct:+b.dataset.pct,side:'',limb:false,part:''};
  if(EXT){var x=EXT.split(':');en.part=x[0];en.side=x[1];en.limb=true}
  S.calc.entries.push(en);EXT=null;showExt();renderCalc();save()});
function money(n){return '$'+n.toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2})}
function renderCalc(){
  migrateCalc();var E=S.calc.entries,d=S.calc.deps;
  $('cList').innerHTML=E.length?E.map(function(e,i){var lbl=e.limb?extName(e.part,e.side):'Other';return '<span class="rchip'+(e.limb?' limb':'')+'">'+(e.name?esc(e.name)+' · ':'')+esc(lbl)+' <b>'+e.pct+'%</b><button type="button" data-del="'+i+'" aria-label="Remove '+esc(lbl)+' '+e.pct+'%">✕</button></span>'}).join(''):'<span class="muted">No ratings yet. Tap a percent above.</span>';
  var r=vaCombined(E);
  var h='<div class="resrow"><div><div class="lbl">Official combined rating</div><div class="big">'+r.rounded+'%</div></div><div class="small">VA Combined Ratings Table value <b id="wholeVal">'+r.whole+'%</b>, rounded to the nearest 10: <b>'+r.rounded+'%</b>.<br>Exact math (for info only, no rounding between steps): <b id="exactVal">'+r.exactStr+'%</b></div></div>';
  if(r.differs)h+='<p class="muted" id="diffNote">Note: exact math alone would round to '+r.exactRounded+'%, but VA uses its table (which rounds at each step), so the official rating is '+r.rounded+'%.</p>';
  if(r.excludedFromBilateral)h+='<p class="muted">'+r.excludedFromBilateral+' limb rating(s) were left out of the bilateral factor because that gives you a higher result (38 CFR 4.26(d)).</p>';
  if(r.bilateral)h+='<p class="muted">Bilateral factor applied ('+r.pairs.map(function(p){return p==='arm'?'both arms':p==='leg'?'both legs':'both sides'}).join(' and ')+'): those ratings combine to '+r.bilCombinedStr+'%, plus 10% of that ('+r.bilFactorStr+'), rounded = '+r.bilValueStr+'%, then combined with the rest.</p>';
  else if(E.some(function(e){return e.limb}))h+='<p class="muted">No bilateral factor yet: it needs ratings on both arms, or on both legs.</p>';
  if(E.length)h+='<details class="howc"><summary>How we got this</summary><ol>'+r.steps.map(function(s){return '<li>'+esc(s)+'</li>'}).join('')+'</ol></details>';
  $('cResult').innerHTML=h;renderRing($('ringBox'),r.rounded,E.length?r.exactStr:null,'Total Rating');renderHdrRing();renderCalcVA();if($('sum-calc'))setTimeout(toolSums,0);
  document.querySelectorAll('#mar button').forEach(function(b){var v=+b.dataset.mar,on=(v===0&&!d.spouse)||(v===1&&d.spouse&&!d.aa)||(v===2&&d.spouse&&d.aa);b.classList.toggle('on',on);b.setAttribute('aria-checked',on);b.setAttribute('role','radio')});
  ['kids','school','parents'].forEach(function(k){$('v_'+k).textContent=d[k]});
  var sm=S.calc.smc;$('v_smck').textContent=sm.k;document.querySelectorAll('input[name=smclvl]').forEach(function(i){i.checked=i.value===sm.level});
  var p=vaPay(RATES,r.rounded,d,sm);
  var sumTxt=sm.level||sm.k?((sm.level?'SMC-'+sm.level:'')+(sm.level&&sm.k?' + ':'')+(sm.k?sm.k+'K':'')+' selected'):'None selected';$('smcSum').textContent=sumTxt;$('smcSum').classList.toggle('on',!!(sm.level||sm.k));
  var warnS=(sm.level==='S'&&r.rounded<100)?'<p class="muted">Note: SMC-S requires a single disability rated 100% (or TDIU based on one disability). Your combined rating here is '+r.rounded+'%.</p>':'';
  $('payOut').innerHTML='<div class="lbl">Estimated monthly payment</div><div class="big">'+money(p.total)+'</div><div class="small">'+(sm.level?'SMC-'+esc(sm.level)+' rate (replaces the '+r.rounded+'% rate)':'at '+r.rounded+'%')+(sm.k?' + SMC-K ×'+sm.k:'')+' · VA '+esc(RATES.year)+'</div>'+warnS+'<details><summary>How we got this</summary><ul>'+p.lines.map(function(l){return '<li>'+esc(l)+'</li>'}).join('')+'</ul></details>';
}
$('cList').addEventListener('click',function(e){var i=e.target.dataset.del;if(i!=null){S.calc.entries.splice(+i,1);renderCalc();save()}});
$('mar').addEventListener('click',function(e){var b=e.target.closest('[data-mar]');if(!b)return;var v=+b.dataset.mar,d=S.calc.deps;d.spouse=v>0?1:0;d.aa=v===2?1:0;renderCalc();save()});
document.querySelector('.steps2').addEventListener('click',function(e){var b=e.target.closest('[data-st]');if(!b)return;var k=b.dataset.st,d=S.calc.deps;d[k]=Math.max(0,Math.min(k==='parents'?2:20,(d[k]||0)+(+b.dataset.d)));renderCalc();save()});
$('cReset').onclick=function(){if(!S.calc.entries.length&&!S.calc.smc.level&&!S.calc.smc.k&&!S.calc.deps.spouse&&!S.calc.deps.kids&&!S.calc.deps.school&&!S.calc.deps.parents)return;if(!confirm('Clear the calculator? This removes all ratings and dependents shown here so you can start fresh.'+(S.vaData?'\n\nYour imported VA.gov data is kept. Use "Reload my VA ratings" to load it again.':'')))return;S.calc={entries:[],deps:{spouse:0,aa:0,parents:0,kids:0,school:0},smc:{level:'',k:0},vaOff:!!S.vaData,vaSeen:{}};EXT=null;showExt();renderCalc();saveNow()};

/* ---------- Total Rating ring + VA preload ---------- */
function renderRing(box,pct,exact,label,small){if(!box)return;pct=Math.max(0,Math.min(100,+pct||0));var R=52,C=2*Math.PI*R,off=C*(1-pct/100);
  var aria=label+': '+pct+' percent'+(exact?' (exact combined value '+exact+' percent)':'');
  if(!box.querySelector('svg')){box.innerHTML='<div class="ring'+(small?' sm':'')+'" role="img"><svg viewBox="0 0 120 120" aria-hidden="true" focusable="false"><circle cx="60" cy="60" r="'+R+'" class="rtrack"/><circle cx="60" cy="60" r="'+R+'" class="rarc" transform="rotate(-90 60 60)" stroke-dasharray="'+C.toFixed(2)+'" stroke-dashoffset="'+C.toFixed(2)+'"/></svg><div class="rmid"><div class="rpct"></div><div class="rlbl"></div></div></div><div class="rexact"></div>'}
  var ring=box.querySelector('.ring');ring.setAttribute('aria-label',aria);box.querySelector('.rpct').textContent=pct+'%';box.querySelector('.rlbl').textContent=label;
  box.querySelector('.rexact').innerHTML=exact?'Exact combined value: <b>'+esc(exact)+'%</b>':'';
  var arc=box.querySelector('.rarc');requestAnimationFrame(function(){arc.style.strokeDashoffset=off.toFixed(2)});box.dataset.ringPct=pct}
var ARM_RE=/\b(arm|shoulder|elbow|wrist|hand|finger|thumb|forearm|humerus|ulnar|radial|median|upper extremity|carpal)\b/i,LEG_RE=/\b(leg|hip|knee|ankle|foot|feet|toe|thigh|femur|tibia|fibula|sciatic|lower extremity|plantar|achilles|hallux|pes planus|flatfoot)\b/i;
function vaPart(c){var n=c.name||'',dc=+c.dc||0,side=/\bleft\b|\blt\b/i.test(n)?'L':/\bright\b|\brt\b/i.test(n)?'R':'';
  var part=ARM_RE.test(n)?'arm':LEG_RE.test(n)?'leg':(dc>=5200&&dc<=5230)||(dc>=5300&&dc<=5309)?'arm':(dc>=5250&&dc<=5284)||(dc>=5310&&dc<=5318)?'leg':'';
  return part&&side?{part:part,side:side}:null}
function vaKey(c){return (c.dc||'')+'|'+(c.name||'').toLowerCase()}
function preloadCalc(force){var v=S.vaData;if(!v)return 0;migrateCalc();var cs=S.calc;if(cs.vaOff&&!force)return 0;cs.vaOff=false;
  var have={},done={};cs.entries.forEach(function(e){if(e.va)have[e.va]=1});cs.vaSeen=cs.vaSeen||{};if(!force)Object.keys(cs.vaSeen).forEach(function(k){have[k]=1});var n=0;
  (v.conditions||[]).forEach(function(c){if(c.percent===null||c.percent===undefined||+c.percent<=0||/not service/i.test(c.decision||''))return;var k=vaKey(c),pct=Math.min(100,Math.round(+c.percent/10)*10)||10;
    if(have[k]){if(force&&!done[k])cs.entries.forEach(function(e){if(e.va===k&&e.pct!==pct){e.pct=pct;n++}});done[k]=1;return}done[k]=1; // already loaded: follow VA's new percent
    var pt=vaPart(c),e={name:c.name||(BYDC[c.dc]?BYDC[c.dc].n:''),pct:pct,side:pt?pt.side:'',limb:!!pt,part:pt?pt.part:'',va:k};cs.entries.push(e);have[k]=1;cs.vaSeen[k]=1;n++});
  var d=cs.deps,p=ensureProfile();if(n&&!d.spouse&&!d.kids&&!d.school&&!d.parents){if(p.f.marital==='Married')d.spouse=1;
    (p.l.children||[]).forEach(function(ch){if(ch.status==='Under 18'||ch.status==='Stepchild'||ch.status==='Adopted'||/^Seriously disabled/.test(ch.status||''))d.kids++;else if(ch.status==='18–23 and in school')d.school++})}
  if(n)cs.vaLoaded=v.pulledAt||'';return n}
function renderCalcVA(){var b=$('calcVA');if(!b)return;var v=S.vaData;if(!v){b.innerHTML='';return}
  var when=v.pulledAt?new Date(v.pulledAt).toLocaleDateString():'';var loaded=S.calc.entries.some(function(e){return e.va});
  b.innerHTML='<div class="vanote">'+(loaded?'Loaded from your VA.gov data (pulled '+esc(when)+'). Check arm/leg sides for the bilateral factor; change anything that looks off.':'You have imported VA.gov ratings (pulled '+esc(when)+').')+' <button type="button" class="b alt sm" id="calcVAReload">Reload my VA ratings</button></div>'}
document.addEventListener('click',function(e){if(e.target.id==='calcVAReload'){var n=preloadCalc(true);renderCalc();saveNow();$('calcVA').insertAdjacentHTML('beforeend','<p class="muted" id="calcVAMsg">'+(n?n+' VA rating'+(n>1?'s':'')+' added or updated.':'Your VA ratings are already in the calculator.')+'</p>')}});
function renderHdrRing(){var b=$('hdrRing');if(!b)return;var r;try{r=vaCombined(S.calc.entries)}catch(e){r={rounded:0,exactStr:'0.00'}}
  var v=S.vaData,useVA=v&&v.combined!==null&&v.combined!==undefined,pct=useVA?+v.combined:r.rounded,ex=S.calc.entries.length?r.exactStr:'0.00';
  var src=useVA?'From VA.gov '+(v.pulledAt?fmtWhen(v.pulledAt):''):'From calculator';
  var tip='Total Rating '+pct+'% · '+src+(useVA?' (VA gives whole numbers; calculator exact: '+ex+'%)':' · exact combined value '+ex+'%')+'. Click to see your rated conditions.';
  renderRing(b,pct,null,'Total Rating',true);if(!b.querySelector('.hrlbl'))b.insertAdjacentHTML('beforeend','<span class="hrlbl">Total Rating</span>');
  var ring=b.querySelector('.ring');ring.removeAttribute('role');ring.removeAttribute('aria-label');b.setAttribute('aria-label',tip);b.title=tip;b.dataset.len=String(pct+'%').length;b.dataset.src=useVA?'va':'calc';b.dataset.exact=ex}
function renderVARings(){renderHdrRing();[['ringProfile','profile'],['ringClaims','claims']].forEach(function(x){var b=$(x[0]);if(!b)return;var v=S.vaData;if(!v||v.combined===null||v.combined===undefined){b.innerHTML='';b.style.display='none';return}
  b.style.display='';renderRing(b,v.combined,null,'VA rating',true);var m=b.querySelector('.rexact');m.textContent='From VA.gov, '+(v.pulledAt?new Date(v.pulledAt).toLocaleDateString():'')})}
/* SMC UI */
var SMC_INFO=[['','None','No SMC level other than K.'],
['S','SMC-S (housebound)','You have one service-connected disability rated 100%, and either other service-connected disabilities rated 60% or more, or you are permanently housebound (substantially confined to your home) because of service-connected disability.'],
['L','SMC-L','Loss or loss of use of both feet, or of one hand and one foot; blindness in both eyes (5/200 or less); permanently bedridden; or needing regular aid and attendance.'],
['L½','SMC-L½ (intermediate)','Between L and M. For example: one foot plus the other knee lost (or loss of use), or an L-level condition plus another permanent disability rated 50% or more.'],
['M','SMC-M','Loss or loss of use of both hands; both legs at or above the knee (no natural knee action with prostheses); one arm and one leg (no natural elbow and knee action); blindness in both eyes with only light perception; or blindness in both eyes and needing aid and attendance.'],
['M½','SMC-M½ (intermediate)','Between M and N. For example: one knee plus one leg lost so close to the hip that a prosthesis can’t be worn, or one hand plus one elbow.'],
['N','SMC-N','Loss or loss of use of both arms (no natural elbow action with prostheses); both legs lost so close to the hip that prostheses can’t be used; one arm and one leg lost so high that prostheses can’t be used; or loss of both eyes / total blindness without light perception.'],
['N½','SMC-N½ (intermediate)','Between N and O. For example: an N-level condition plus another permanent disability rated 50% or more.'],
['O/P','SMC-O / P (maximum)','Two or more separate conditions that each qualify for L through N; both arms lost so close to the shoulder that prostheses can’t be used; paralysis of both legs with loss of bowel and bladder control; or certain combinations of blindness and deafness.'],
['R.1','SMC-R.1 (aid and attendance)','You already qualify for the O/P rate (or N½ plus K) and need regular aid and attendance from another person for daily needs.'],
['R.2','SMC-R.2 (higher level of care)','Like R.1, but you need a higher level of care: daily personal health-care services at home by or under a licensed professional, and without it you would need a hospital or nursing home.'],
['T','SMC-T (TBI aid and attendance)','You need regular aid and attendance for residuals of traumatic brain injury, would otherwise need hospital or nursing-home care, and don’t qualify for R.2. Paid at the R.2 rate.']];
(function(){$('smcYear').textContent=RATES.smc.year+' (source: va.gov special monthly compensation rates)';
  $('smcLevels').innerHTML=SMC_INFO.map(function(x){return '<label class="smcopt"><input type="radio" name="smclvl" value="'+esc(x[0])+'"><span><b>'+esc(x[1])+'</b>'+(x[0]?' <small class="muted">'+(x[0]==='T'?esc(money(RATES.smc.noChild['R.2/T'][0])):esc(money(RATES.smc.noChild[x[0]==='R.2'?'R.2/T':x[0]][0])))+'/mo alone</small>':'')+'<br><small>'+esc(x[2])+'</small></span></label>'}).join('')})();
$('smcLevels').addEventListener('change',function(e){if(e.target.name==='smclvl'){S.calc.smc.level=e.target.value;renderCalc();save()}});
document.querySelector('[data-smck="1"]').parentNode.addEventListener('click',function(e){var b=e.target.closest('[data-smck]');if(!b)return;S.calc.smc.k=Math.max(0,Math.min(3,(S.calc.smc.k|0)+(+b.dataset.smck)));renderCalc();save()});
$('rateLabel').textContent='Payment rates: VA '+RATES.year+'. Source: '+RATES.source+'.';

/* ---------- profile ---------- */
var BRANCHES=['Army','Navy','Air Force','Marine Corps','Space Force','Coast Guard','NOAA Commissioned Corps','U.S. Public Health Service'];
var PSCHEMA=[
 {id:'personal',t:'Personal information',f:[['first','First name'],['middle','Middle name'],['last','Last name'],['suffix','Suffix','select',['','Jr.','Sr.','II','III','IV','V']],['otherNames','Other names used (e.g., maiden name)'],['dob','Date of birth','date'],['pob','Place of birth (city, state, country)'],['sex','Sex','select',['','Male','Female']],['ssn','Social Security number','secret'],['vaFile','VA file number (if different from SSN)'],['phone','Main phone','tel'],['phone2','Other phone','tel'],['email','Email','email'],['contactMethod','Best way to reach you','select',['','Phone','Text','Email','Mail']],['contactTime','Best time to reach you','select',['','Morning','Afternoon','Evening','Any time']]]},
 {id:'address',t:'Address',f:[['mStreet','Mailing street address'],['mApt','Apt/Unit'],['mCity','City'],['mState','State'],['mZip','ZIP code'],['mCountry','Country'],['sameAddr','My home (physical) address is the same as my mailing address','check'],['pStreet','Home street address','text',null,'phys'],['pApt','Apt/Unit','text',null,'phys'],['pCity','City','text',null,'phys'],['pState','State','text',null,'phys'],['pZip','ZIP code','text',null,'phys'],['homeless','Are you homeless or at risk of becoming homeless?','select',['','No','Yes, I am homeless','Yes, I am at risk of becoming homeless']],['homelessDetail','If yes, describe your living situation and a contact person','textarea']]},
 {id:'service',t:'Military service',f:[['branch','Branch','select',['']. concat(BRANCHES)],['component','Component','select',['','Active duty','Reserve','National Guard']],['serviceNum','Service number (if different from SSN)'],['rank','Rank / pay grade at separation'],['mos','Job: MOS / rating / AFSC'],['units','Units and duty stations','textarea'],['pow','Were you ever a prisoner of war (POW)?','select',['','No','Yes']],['powDates','If POW: dates and place'],['exposures','Exposures (check all that apply)','checks',['Burn pits / airborne hazards (PACT Act)','Agent Orange / herbicides','Gulf War illness / Southwest Asia','Radiation','Camp Lejeune contaminated water','Military sexual trauma (MST)','Other toxic exposure']],['exposureDetail','Exposure details (where, when)','textarea']],
  l:[{k:'periods',t:'Service periods',add:'+ Add another service period',f:[['branch','Branch','select',['']. concat(BRANCHES)],['component','Component','select',['','Active duty','Reserve','National Guard']],['entry','Entry date','date'],['sep','Separation date','date'],['discharge','Character of discharge','select',['','Honorable','General (under honorable conditions)','Other than honorable','Bad conduct','Dishonorable','Uncharacterized','Still serving']],['sepType','Separation type / reason','select',['','Completion of service (ETS)','Retirement','Medical separation','Medical retirement','Early release','Still serving','Other']]]},
     {k:'deployments',t:'Deployments / combat zones',add:'+ Add a deployment',f:[['place','Location / operation'],['from','From','date'],['to','To','date'],['combat','Combat zone?','select',['','Yes','No']]]}]},
 {id:'vastatus',t:'Current VA status',f:[['rating','Current VA combined rating','select',['','None / not rated','0%','10%','20%','30%','40%','50%','60%','70%','80%','90%','100%','100% (TDIU)']],['claims','Existing claims and claim numbers','textarea'],['retPay','Receiving military retired pay?','select',['','No','Yes']],['sepPay','Received separation, severance, or disability severance pay?','select',['','No','Yes']],['sepPayDetail','If yes: type, amount, date']]},
 {id:'dependents',t:'Dependents',f:[['marital','Marital status','select',['','Never married','Married','Separated','Divorced','Widowed']],['spFirst','Spouse first name'],['spLast','Spouse last name'],['spDob','Spouse date of birth','date'],['spSsn','Spouse SSN','secret'],['marDate','Date of marriage','date'],['marPlace','Place of marriage (city, state)'],['spVet','Is your spouse a Veteran?','select',['','No','Yes']],['parents','Dependent parents (names, how you support them)','textarea']],
  l:[{k:'children',t:'Children',add:'+ Add a child',f:[['name','Full name'],['dob','Date of birth','date'],['ssn','SSN','secret'],['status','Status','select',['','Under 18','18–23 and in school','Seriously disabled before 18 (helpless child)','Stepchild','Adopted']],['school','School name (if 18–23)']]}]},
 {id:'employment',t:'Employment',f:[['employer','Current employer'],['jobTitle','Job title'],['hours','Hours per week','number'],['employedSince','Working there since','date'],['missedWork','Work missed because of your conditions (days, reasons, accommodations)','textarea'],['lastWorked','If not working: date you last worked full time','date']]},
 {id:'rep',t:'Representative',f:[['repType','Do you have a representative?','select',['','No','Veterans Service Organization (VSO)','Attorney','Claims agent']],['repName','Representative name / organization'],['repPhone','Representative phone','tel'],['poa','Power of attorney filed (VA Form 21-22 or 21-22a)?','select',['','No','Yes','Not sure']],['poaCode','POA code (if known)']]}
];
var BANK_KEYS=['bankName','acctType','routing','acct']; // removed feature: purged from saved data on load
function ensureProfile(){var p=S.profile||(S.profile={});p.f=p.f||{};p.l=p.l||{};['periods','deployments','children'].forEach(function(k){if(!Array.isArray(p.l[k]))p.l[k]=[]});provSplit(p);if(!p.l.periods.length)p.l.periods.push({});BANK_KEYS.forEach(function(k){delete p.f[k]});p.ai=!!p.ai;p.aiSSN=!!p.aiSSN;return p}
function fieldHTML(f,val,attr,idp){var k=f[0],lab=f[1],ty=f[2]||'text',opts=f[3],id=idp+k,cls=f[4]?' class="'+f[4]+'"':'';
  if(ty==='check')return '<div class="pf full"'+cls+'><label class="chk"><input type="checkbox" '+attr+(val?' checked':'')+'> <span>'+esc(lab)+'</span></label></div>';
  if(ty==='checks'){var arr=Array.isArray(val)?val:[];return '<div class="pf full"><span class="plab">'+esc(lab)+'</span><div class="pchecks">'+opts.map(function(o){return '<label class="chk"><input type="checkbox" '+attr+' data-opt="'+esc(o)+'"'+(arr.indexOf(o)>=0?' checked':'')+'> <span>'+esc(o)+'</span></label>'}).join('')+'</div></div>'}
  var input;
  if(ty==='select')input='<select id="'+id+'" '+attr+'>'+opts.map(function(o){return '<option value="'+esc(o)+'"'+(o===(val||'')?' selected':'')+'>'+esc(o||'— choose —')+'</option>'}).join('')+'</select>';
  else if(ty==='textarea')input='<textarea id="'+id+'" '+attr+' rows="3">'+esc(val||'')+'</textarea>';
  else if(ty==='secret')input='<div class="secret"><input id="'+id+'" type="password" autocomplete="off" inputmode="numeric" '+attr+' value="'+esc(val||'')+'"><button type="button" class="b alt sm" data-show="'+id+'" aria-label="Show or hide '+esc(lab)+'">Show</button></div>';
  else input='<input id="'+id+'" type="'+ty+'" '+attr+' value="'+esc(val||'')+'"'+(ty==='tel'?' autocomplete="tel"':'')+'>';
  return '<div class="pf'+(ty==='textarea'?' full':'')+(f[4]?' '+f[4]:'')+'"><label for="'+id+'">'+esc(lab)+'</label>'+input+'</div>'}
function renderProfile(){var p=ensureProfile(),h='';
  PSCHEMA.forEach(function(sec){h+='<details class="card pcard" data-sec="'+sec.id+'"><summary><span>'+esc(sec.t)+'</span><span class="chev" aria-hidden="true">▾</span></summary><div class="pbody">'+(sec.note?'<p class="muted">'+esc(sec.note)+'</p>':'')+'<div class="pgrid">'+
    sec.f.map(function(f){return fieldHTML(f,p.f[f[0]],'data-pk="'+f[0]+'"','pf_')}).join('')+'</div>';
    (sec.l||[]).forEach(function(L){h+='<h3>'+esc(L.t)+'</h3>'+p.l[L.k].map(function(it,i){return '<div class="pitem"><div class="pgrid">'+L.f.map(function(f){return fieldHTML(f,it[f[0]],'data-lk="'+L.k+'" data-li="'+i+'" data-lf="'+f[0]+'"','pl_'+L.k+i+'_')}).join('')+'</div><button type="button" class="b alt sm" data-ldel="'+L.k+'" data-li="'+i+'">Remove</button></div>'}).join('')+'<button type="button" class="b alt sm" data-ladd="'+L.k+'">'+esc(L.add)+'</button>'});
    h+='</div></details>'});
  $('profForm').innerHTML=h;$('profAI').checked=p.ai;$('profSSN').checked=p.aiSSN;$('profSSN').disabled=!p.ai;syncPhys()}
function syncPhys(){var same=!!S.profile.f.sameAddr;document.querySelectorAll('#profForm .phys').forEach(function(el){el.style.display=same?'none':''})}
$('profForm').addEventListener('input',onProf);$('profForm').addEventListener('change',onProf);
function onProf(e){var t=e.target,p=S.profile,v=t.type==='checkbox'?t.checked:t.value;
  if(t.dataset.pk){var k=t.dataset.pk;if(t.dataset.opt){var arr=Array.isArray(p.f[k])?p.f[k]:[];var o=t.dataset.opt;arr=arr.filter(function(x){return x!==o});if(t.checked)arr.push(o);p.f[k]=arr}else p.f[k]=v;if(k==='sameAddr')syncPhys()}
  else if(t.dataset.lk){p.l[t.dataset.lk][+t.dataset.li][t.dataset.lf]=v}
  else return;save()}
$('profForm').addEventListener('click',function(e){var t=e.target,p=S.profile;
  if(t.dataset.show){var i=$(t.dataset.show);i.type=i.type==='password'?'text':'password';t.textContent=i.type==='password'?'Show':'Hide';return}
  if(t.dataset.ladd){p.l[t.dataset.ladd].push({});keepOpen(function(){renderProfile()});save();return}
  if(t.dataset.ldel){if(!confirm('Remove this entry?'))return;p.l[t.dataset.ldel].splice(+t.dataset.li,1);keepOpen(function(){renderProfile()});save()}});
function keepOpen(fn){var open=[].map.call(document.querySelectorAll('#profForm details[open]'),function(d){return d.dataset.sec});var y=window.scrollY;fn();open.forEach(function(s){var d=document.querySelector('#profForm details[data-sec="'+s+'"]');if(d)d.open=true});window.scrollTo(0,y)}
$('profAI').addEventListener('change',function(){S.profile.ai=this.checked;if(!this.checked){S.profile.aiSSN=false;$('profSSN').checked=false}$('profSSN').disabled=!this.checked;save()});
$('profSSN').addEventListener('change',function(){S.profile.aiSSN=this.checked&&S.profile.ai;save()});
// Text of the profile for the AI. SSNs only if aiSSN.
function profileForAI(){var p=ensureProfile();if(!p.ai)return '';var out=[];
  function fmt(v){return Array.isArray(v)?v.join(', '):String(v===true?'yes':v)}
  PSCHEMA.forEach(function(sec){
    var lines=[];sec.f.forEach(function(f){var k=f[0],v=p.f[k];if((k==='ssn'||k==='spSsn')&&!p.aiSSN)return;if(v===''||v==null||v===false||(Array.isArray(v)&&!v.length))return;lines.push(f[1]+': '+fmt(v))});
    (sec.l||[]).forEach(function(L){p.l[L.k].forEach(function(it,i){var parts=[];L.f.forEach(function(f){var v=it[f[0]];if(f[0]==='ssn'&&!p.aiSSN)return;if(v)parts.push(f[1]+': '+v)});if(parts.length)lines.push(L.t+' #'+(i+1)+': '+parts.join('; '))})});
    if(lines.length)out.push('['+sec.t+']\n'+lines.join('\n'))});
  return out.length?'\n\n=== Veteran profile (shared by the veteran for this chat; SSN '+(p.aiSSN?'included at the veteran\'s request':'withheld')+') ===\n'+out.join('\n\n'):''}

/* ---------- documents ---------- */
var CATS=[['decision','Decision Letters'],['codesheet','Rating Code Sheets'],['buddy','Buddy/Lay Statements (21-10210)'],['personal','Personal Statements (21-4138)'],['dd214','DD-214 & Military Personnel Records'],['family','Birth, Marriage, Divorce & Death Certificates'],['employment','Employment Information (21-4192)'],['vaforms','VA Forms'],['legal','Court Papers & Police Reports'],['photos','Photographs'],['appeal','Hearing / Appeal Documents'],['other','Other (no medical records)']];
/* VA.gov evidence-upload document types (vets-api EVSSClaimDocument::DOCUMENT_TYPES), non-medical only. See research/doc-types.md */
var VADOC=[['L015','Buddy/Lay Statement','buddy'],['L029','Copy of a DD214','dd214'],['L034','Military Personnel Record','dd214'],['L023','Other Correspondence','other'],['L014','Birth Certificate','family'],['L051','Marriage Certificate','family'],['L037','Divorce Decree','family'],['L033','Death Certificate','family'],
 ['L115','VA Form 21-4192 - Request for Employment Information in Connection with Claim for Disability','employment'],['L133','VA Form 21-674 - Request for Approval of School Attendance','vaforms'],['L139','VA Form 21-686c - Declaration of Status of Dependents','vaforms'],['L117','VA Form 21-4502 - Application for Automobile or Other Conveyance and Adaptive Equipment Under 38 U.S.C. 3901-3904','vaforms'],['L159','VA Form 26-4555 - Application in Acquiring Specially Adapted Housing or Special Home Adaptation Grant','vaforms'],
 ['L418','Court papers / documents','legal'],['L018','Civilian Police Reports','legal'],['L070','Photographs','photos']];
var VADOC_X=[['X10210','VA Form 21-10210 - Lay/Witness Statement','buddy'],['X4138','VA Form 21-4138 - Statement in Support of Claim','personal'],['XDEC','VA Decision Letter','decision'],['XCODE','VA Rating Code Sheet','codesheet']];
function vaDocBy(code){var A=VADOC.concat(VADOC_X);for(var i=0;i<A.length;i++)if(A[i][0]===code)return A[i];return null}
/* ---------- 1.0.15 claim document info, blank VA forms, how-to, editor (sources: research/doc-types.md) ---------- */
var VAPDF='https://www.vba.va.gov/pubs/forms/';
// Official fillable PDFs bundled in forms/ (downloaded from VAPDF, checked live Oct 28 2026). rev = revision date printed on the PDF.
var VAFORM={'21-4192':{f:'VBA-21-4192-ARE.pdf',rev:'AUG 2024',t:'Request for Employment Information in Connection with Claim for Disability Benefits'},
 '21-674':{f:'VBA-21-674-ARE.pdf',rev:'NOV 2024',t:'Request for Approval of School Attendance'},
 '21-686c':{f:'VBA-21-686c-ARE.pdf',rev:'AUG 2025',t:'Application Request to Add and/or Remove Dependents'},
 '21-4502':{f:'VBA-21-4502-ARE.pdf',rev:'AUG 2024',t:'Application for Automobile or Other Conveyance and Adaptive Equipment'},
 '26-4555':{f:'VBA-26-4555-ARE.pdf',rev:'AUG 2026',t:'Application in Acquiring Specially Adapted Housing or Special Home Adaptation Grant'},
 '21-10210':{f:'VBA-21-10210-ARE.pdf',rev:'JUL 2024',t:'Lay/Witness Statement'},
 '21-4138':{f:'VBA-21-4138-ARE.pdf',rev:'JUL 2024',t:'Statement in Support of Claim'}};
var CODEFORM={L115:'21-4192',L133:'21-674',L139:'21-686c',L117:'21-4502',L159:'26-4555',X10210:'21-10210',X4138:'21-4138',L015:'21-10210'};
function aboutURL(n){return 'https://www.va.gov/find-forms/about-form-'+n.toLowerCase()+'/'}
// [what it is, how it's used in a claim, when to include it]
var DOCDESC={
 L015:['A written statement from someone who knows about your condition or about something that happened during your service, like a fellow service member, spouse, family member, friend, or coworker. You can write your own, too.','VA calls this "lay evidence." It tells VA what the writer saw or knows firsthand, such as an event in service, your symptoms, or how your condition affects your work and daily life.','Include one when someone can describe, from their own knowledge, the event, your symptoms, or the changes they noticed. It can be written on plain paper or on VA Form 21-10210 (Lay/Witness Statement).'],
 L029:['Your Certificate of Release or Discharge from Active Duty (DD Form 214). It lists your dates of service, branch, job, awards, and character of discharge.','It shows VA you served and the character of your discharge, which VA uses to confirm you are eligible.','VA says it requires your DD214 or other separation documents for all disability claims. You can upload a copy or give VA permission to get it.'],
 L034:['Records from your official military personnel file, such as orders, evaluations, assignments, awards, and duty-station history.','They can show where you were and what you did, which helps prove an event, exposure, or duty that your claim depends on.','Include them when your DD214 does not show the deployment, location, unit, or job that connects your condition to service.'],
 L023:['Letters or other paperwork to or from VA, or others, that do not fit another document type.','Gives VA general information or a reply to a VA letter.','Use it only when no other type fits.'],
 L014:['A certified copy of a birth certificate, usually for your child.','Shows a child\'s relationship to you when you add or keep a child as a dependent.','Include it if you are adding a child and VA asks for proof, or if you want it on file.'],
 L051:['A copy of your marriage certificate.','Shows you are married when you add your spouse as a dependent.','Include it if you are adding a spouse and VA asks for proof, or if you want it on file.'],
 L037:['A court decree that ended a marriage.','Shows a past marriage ended, for you or your spouse, or reports a divorce so VA can remove a spouse.','Include it when VA needs to know a prior marriage ended or when you report a divorce.'],
 L033:['An official certificate of death.','Shows that a dependent (or a former spouse) died so VA can update your dependents.','Include it when you report the death of a dependent or when VA asks for it.'],
 L115:['VA Form 21-4192. Your most recent employer fills it out with your job dates, hours, earnings, time lost, and why the job ended.','VA uses it for Individual Unemployability (TDIU), to see whether your service-connected conditions keep you from working.','VA says you need it, along with VA Form 21-8940, when you ask for Individual Unemployability. Give the form to your last employer to complete.'],
 L133:['VA Form 21-674, Request for Approval of School Attendance.','Lets VA keep paying for a child age 18 to 23 who is in school full time.','VA says you need it for each child between 18 and 23 who attends school full time.'],
 L139:['VA Form 21-686c, the application to add or remove dependents (spouse, children, parents).','Adds dependents so VA can pay you more, or removes them when your family changes.','Use it if you have a combined rating of 30% or more and want to add a dependent, or to report a change like a divorce or a child leaving school.'],
 L117:['VA Form 21-4502, for a one-time payment toward a vehicle and for adaptive equipment.','Asks VA for help buying a car or adaptive equipment because of a qualifying service-connected disability, such as loss of use of hands or feet.','Include it only if you have, or are claiming, a disability that qualifies for an automobile allowance.'],
 L159:['VA Form 26-4555, for Specially Adapted Housing (SAH) or Special Home Adaptation (SHA) grants.','Asks VA for a grant to build, buy, or change a home because of a qualifying service-connected disability.','Include it only if you have, or are claiming, a disability that qualifies for a housing grant.'],
 L418:['Court papers such as a name change, custody order, adoption decree, or other legal document.','Shows a legal fact VA needs, like your legal name or a child\'s custody or adoption.','Include it when your claim or dependent status depends on a court decision.'],
 L018:['A report from a civilian police department, like an accident or assault report.','Gives an official record that an event happened, with its date and place.','Include it if your claim involves an event that police reported.'],
 L070:['Photos related to your claim, like an injury, a scar, or a place or event.','Shows VA something words cannot. Label each with the date, place, and what it shows.','Include them when a picture helps show an event, a visible condition, or where something happened.'],
 X10210:['VA Form 21-10210, Lay/Witness Statement. VA\'s official form for a statement from you or someone who knows about your claim.','Gives VA a signed account of what the writer knows or saw firsthand.','Include one for each person giving a statement. Each witness uses their own form.'],
 X4138:['VA Form 21-4138, Statement in Support of Claim.','Lets you give VA more information about your claim in your own words, like details that did not fit on another form.','Include it when you want to explain something more or when VA asks for more information.'],
 XDEC:['The letter VA sends when it decides a claim. It explains what VA decided, the effective date, and the reasons.','Shows what was decided and why. You need its date and details to choose a review or appeal option.','Include it if you are asking for a review or appeal, or filing again after a decision.'],
 XCODE:['The VA rating code sheet, which lists your service-connected conditions, diagnostic codes, and percentages.','Shows exactly how VA rated each condition.','Include it when you are asking for an increase or a review, so you can point to the rating VA gave.']};
// how to get non-VA documents
var HOWGET={
 L029:'If you separated in recent years, sign in to <a href="https://milconnect.dmdc.osd.mil/" target="_blank" rel="noopener">milConnect</a> and download it. Otherwise, request it from the National Archives (NPRC) through <a href="https://www.va.gov/records/get-military-service-records/" target="_blank" rel="noopener">VA.gov: Request your military records (DD214)</a>. Upload a clear scan or photo of every page.',
 L034:'Request your Official Military Personnel File from the National Archives (NPRC): see <a href="https://www.va.gov/records/get-military-service-records/" target="_blank" rel="noopener">VA.gov: Request your military records</a>. Some records are also in milConnect.',
 L015:'Ask the person to write what they saw or know firsthand, then sign and date it. They can use VA Form 21-10210 (below) or plain paper. Upload the signed copy.',
 L023:'Use letters you already have. Upload a clear scan or photo.',
 L014:'Order a certified copy from the vital records office in the state where the child was born. The CDC lists every office: <a href="https://www.cdc.gov/nchs/w2w/index.htm" target="_blank" rel="noopener">Where to Write for Vital Records</a>.',
 L051:'Order a copy from the vital records office or county clerk where you married. See <a href="https://www.cdc.gov/nchs/w2w/index.htm" target="_blank" rel="noopener">Where to Write for Vital Records</a>.',
 L037:'Order a copy from the clerk of the court in the county where the divorce was granted. See <a href="https://www.cdc.gov/nchs/w2w/index.htm" target="_blank" rel="noopener">Where to Write for Vital Records</a>.',
 L033:'Order a copy from the vital records office in the state where the death happened. See <a href="https://www.cdc.gov/nchs/w2w/index.htm" target="_blank" rel="noopener">Where to Write for Vital Records</a>.',
 L418:'Ask the clerk of the court that issued the order for a copy.',
 L018:'Ask the records unit of the police department that made the report for a copy.',
 L070:'Use photos you have. Note the date, place, and what each shows (for example in the Notes box).',
 XDEC:'Find it in your mail or on VA.gov: <a href="https://www.va.gov/track-claims/your-claim-letters" target="_blank" rel="noopener">Your VA claim letters</a>.',
 XCODE:'It usually comes with your decision letter. If you do not have it, ask VA at 800-827-1000 or ask your representative.'};
// step-by-step how-to per form (from each form's own instructions)
var HOWTO={
 '21-10210':{s:[['Section I: Veteran\'s information','Fill in the Veteran\'s name, SSN or VA file number, date of birth, and contact details.'],['Section II: Claimant\'s information','Fill this in only if the claimant is not the Veteran (for example, a surviving spouse). Otherwise skip it.'],['Section III: Statement','Describe what you yourself know or have observed. Use dates, places, and specific details. Write only what you saw or heard firsthand.'],['Section IV: Witness\'s contact information','The person giving the statement fills in their name, relationship to the Veteran, phone, email, and address.'],['Section V: Certification and signature','The witness signs and dates it (items 22A and 22B). An unsigned statement can\'t be used.']],
  t:['One form per witness. Each person fills out their own form.','Do: be specific (when, where, what you saw, how the Veteran changed). Don\'t: guess, give medical opinions, or repeat what others told you.','Sign and date in ink after printing, or sign electronically if you submit online.']},
 '21-4138':{s:[['Section I: Identification','Items 1 to 8: your name, SSN or VA file number, date of birth, service number if any, phone, email, and mailing address.'],['Section II: Remarks','Write your statement. Name the claim or condition it is about. Use dates and specific details. Add pages if you need more room (put your name and file number on each).'],['Section III: Certification and signature','Sign (item 9) and date (item 10).']],
  t:['Keep it focused: one topic per paragraph.','Read the warning about false statements before you sign.','Sign and date after printing, or sign electronically if you submit online.']},
 '21-4192':{s:[['Items 1 to 2: Employer','Write the name and address of your most recent employer.'],['Section I: Veteran\'s identification','Fill in your name, SSN or VA file number, and date of birth. This is the only part the Veteran fills in.'],['Sections II to IV: Employer completes','Give the form to your last employer. They fill in your employment dates, hours, pay, time lost, why the job ended, Reserve or Guard duty status, and benefits.'],['Employer signature','The employer\'s authorized person signs and dates it (items 23A and 23B) and sends it back to VA or to you.']],
  t:['This form is completed by your employer, not by you. Fill in Section I, then give it to your employer.','Use it together with VA Form 21-8940 for Individual Unemployability.','Keep a copy of what you hand to your employer and note the date.']},
 '21-674':{s:[['Section I: Veteran or claimant','Your name, SSN or VA file number, date of birth, and contact information.'],['Section II: Student','The student\'s name, SSN, and date of birth.'],['Sections III and IV: School and student information','The school, the start and expected graduation dates, whether the student attends full time, the last term, and the student\'s income and estate, as the form asks.'],['Section V: Remarks','Anything else VA should know.'],['Section VI: Certification and signature','The Veteran, claimant, or student signs and dates it, with relationship and phone (items 16A to 16D).']],
  t:['Use one form per student.','Check the school dates carefully: VA pays based on them.']},
 '21-686c':{s:[['Section I: Veteran or claimant','Your name, SSN, VA file number, date of birth, and contact details.'],['Section II: Add a spouse','Your spouse\'s information, the date and place of your marriage, and prior marriages for both of you.'],['Section III: Add children','Each child\'s information. Section XI is an addendum for more children.'],['Sections IV to VIII: Report changes','A divorce, a stepchild who left your household, a dependent\'s death, a child\'s marriage, or a child over 18 who stopped school.'],['Sections IX and X: Remarks and signature','Add remarks, then sign and date it.']],
  t:['You need a combined rating of 30% or more to get extra pay for dependents.','Skip the sections that do not apply to you.','For a child 18 to 23 in school, also send VA Form 21-674.']},
 '21-4502':{s:[['Section I: Veteran or service member','Your name, SSN or VA file number, date of birth, contact details, and service dates.'],['Section II: Application information','Whether you applied for disability compensation, the type of conveyance you are applying for, and any earlier application.'],['Signature','Sign and date it (items 16 and 17).'],['Section III','Completed by VA (certificate of eligibility).'],['Section IV: Receipt','Completed by you after you receive the vehicle or equipment (items 33A and 33B).']],
  t:['Read the form\'s instructions page before you start; it explains who qualifies.']},
 '26-4555':{s:[['Items 1 to 7','Your name, SSN, VA file or claim number, date of birth, email, address, and phone.'],['Items 8 to 10','Answer whether you applied before for Specially Adapted Housing or a home improvement grant, and whether you live in a nursing home or care facility.'],['Item 11: Remarks','Anything else VA should know.'],['Item 12: Signature','Sign your full name in ink and date it (12A and 12B).']],
  t:['VA follows up with you about the home and the adaptations you need.']}};
var HOWSRC='From the instructions printed on the official VA form and its VA.gov "About VA Form" page.';
// per-claim required/recommended (rules cited in research/doc-types.md). Only VA-stated requirements are "Required".
function cdReco(c){var P=(S.profile&&S.profile.f)||{},L=(S.profile&&S.profile.l)||{},out=[],seen={};
  var add=function(code,lvl,why){if(seen[code])return;seen[code]=1;out.push({code:code,lvl:lvl,why:why})};
  var nm=(c.name||'')+' '+(c.dc||''),ptsd=/PTSD|post-?traumatic|\b9411\b/i.test(nm),tdiu=/unemploy|TDIU/i.test(nm);
  add('L029','Required','VA requires your DD214 or other separation papers for every disability claim (upload it or let VA get it).');
  if(tdiu)add('L115','Required','VA requires Form 21-4192 from your last employer, along with Form 21-8940, for Individual Unemployability.');
  add('L015','Recommended',ptsd?'People who knew you then can back up your stressor and describe changes they saw.':'People who know you can describe the event and how your condition affects you.');
  add('X4138','Recommended','Your own statement can explain when it started and how it affects your life.');
  var kids=(L.children||[]).filter(function(k){return k&&(k.name||k.dob||k.status)}),school=kids.some(function(k){return /in school/.test(k.status||'')});
  if(school)add('L133','Required','VA requires Form 21-674 for each child 18 to 23 in school full time.');
  if(P.marital==='Married'||kids.length){add('L139','Recommended','Adds your dependents for extra pay if your combined rating is 30% or more.')}
  if(P.marital==='Married')add('L051','Recommended','Proof of your marriage if VA asks for it when you add your spouse.');
  if(kids.length)add('L014','Recommended','Proof of your child\'s relationship to you if VA asks for it.');
  if(ptsd||(L.deployments||[]).some(function(d){return d&&d.place})||(P.exposures&&P.exposures.length))add('L034','Recommended','Personnel records can show where you served and what you did.');
  if(c.prevDenied||/decision|denied|appeal|review/i.test(c.status||''))add('XDEC','Recommended','Shows what VA decided and why, which you need for a review or appeal.');
  if(/amputat|loss of use|paraly|amyotrophic|\bALS\b|blind/i.test(nm)){add('L117','Recommended','You may qualify for an automobile allowance.');add('L159','Recommended','You may qualify for a housing adaptation grant.')}
  return out}
function cdSelHTML(c){var reco=cdReco(c),has={};(c.cdocs||[]).forEach(function(x){has[x.code]=1});var inR={};reco.forEach(function(r){inR[r.code]=1});
  var o=function(d,pre,suf){return '<option value="'+d[0]+'" data-name="'+esc(d[1])+'">'+(has[d[0]]?'✓ ':'')+esc(pre+d[1]+suf)+(has[d[0]]?' (added)':'')+'</option>'};
  return '<option value="">Choose a document type…</option><optgroup label="Required or recommended for this claim">'+reco.map(function(r){return o(vaDocBy(r.code),r.lvl+': ',' — '+r.why)}).join('')+'</optgroup>'+
   '<optgroup label="All other documents: VA.gov upload types">'+VADOC.filter(function(d){return !inR[d[0]]}).map(function(d){return o(d,'','')}).join('')+'</optgroup>'+
   '<optgroup label="All other documents: other VA documents">'+VADOC_X.filter(function(d){return !inR[d[0]]}).map(function(d){return o(d,'','')}).join('')+'</optgroup>'}
function cdDescHTML(code,c){var g=vaDocBy(code),d=DOCDESC[code];if(!g||!d)return '<p class="muted">Pick a document type below to see what it is, how VA uses it, and when to include it.</p>';
  var r=c?cdReco(c).filter(function(x){return x.code===code})[0]:null,fn=CODEFORM[code];
  return '<h4 class="cddt">'+esc(g[1])+(r?' <span class="cdlvl '+r.lvl.toLowerCase()+'">'+r.lvl+'</span>':'')+'</h4>'+(r?'<p class="cdwhy"><b>'+r.lvl+' for this claim:</b> '+esc(r.why)+'</p>':'')+
   '<p><b>What it is:</b> '+esc(d[0])+'</p><p><b>How VA uses it:</b> '+esc(d[1])+'</p><p><b>When to include it:</b> '+esc(d[2])+'</p>'+
   (fn?'<p class="muted">Official form: <a href="'+aboutURL(fn)+'" target="_blank" rel="noopener">About VA Form '+fn+' on VA.gov</a> (rev. '+VAFORM[fn].rev+').</p>':'')}
function loadPdfLib(){if(window.PDFLib)return Promise.resolve(window.PDFLib);return new Promise(function(res,rej){var s=document.createElement('script');s.src='vendor/pdf-lib.min.js';s.onload=function(){window.PDFLib?res(window.PDFLib):rej(new Error('PDF tool did not load'))};s.onerror=function(){rej(new Error('PDF tool could not be loaded'))};document.head.appendChild(s)})}
function getBlank(fn){var u=FORMDIR+VAFORM[fn].f;var chk=function(b){if(!b||b.byteLength<1000||new TextDecoder().decode(new Uint8Array(b,0,5))!=='%PDF-')throw new Error('not a PDF');return b};
  var xhr=function(){return new Promise(function(res,rej){var x=new XMLHttpRequest();x.open('GET',u);x.responseType='arraybuffer';x.onload=function(){(x.status===200||x.status===0)&&x.response?res(x.response):rej(new Error('HTTP '+x.status))};x.onerror=function(){rej(new Error('blocked'))};x.send()})};
  return fetch(u).then(function(r){if(!r.ok)throw new Error('HTTP '+r.status);return r.arrayBuffer()}).catch(xhr).then(chk).catch(function(){throw new Error('The bundled blank form could not be opened here. Get it from VA instead: '+VAPDF+VAFORM[fn].f)})}
var FORMDIR='forms/';
function dlBlob(buf,name,type){var url=URL.createObjectURL(new Blob([buf],{type:type||'application/pdf'})),a=document.createElement('a');a.href=url;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(function(){URL.revokeObjectURL(url)},60000)}
function openBlob(buf,type){var url=URL.createObjectURL(new Blob([buf],{type:type||'application/pdf'}));var w=window.open(url,'_blank');if(!w){var a=document.createElement('a');a.href=url;a.target='_blank';a.rel='noopener';document.body.appendChild(a);a.click();a.remove()}setTimeout(function(){URL.revokeObjectURL(url)},120000);return w}
function cdFind(cid,did){var c=S.claims[cid];if(!c)return null;for(var i=0;i<(c.cdocs||[]).length;i++)if(c.cdocs[i].id===did)return {c:c,d:c.cdocs[i]};return null}
function cdFile(x){return x.docId?docById(x.docId):null}
function cdItemHTML(c,x){var fn=CODEFORM[x.code],f=cdFile(x),id=x.id,nm=esc(x.type);
  var st=f&&f.form?['filled','Filled','✅']:f?['uploaded','Uploaded','📎']:fn?['blank','Blank form','📄']:['none','No file yet','📭'];
  var h='<li class="cditem st-'+st[0]+'" data-cdi="'+id+'"><div class="cdtop"><span class="cdico" aria-hidden="true">'+st[2]+'</span><div class="cdmain"><button class="cdopen" data-cdopen="'+id+'" aria-label="Open '+nm+'">'+nm+'</button> <span class="cdst cdst-'+st[0]+'">'+st[1]+'</span></div><button class="b red sm cdrmb" data-cdrm="'+id+'" aria-label="Remove '+nm+' from this claim">Remove</button></div>'+
   '<small class="muted cdmeta">In Documents → '+esc(catName(x.cat))+(f?' · file: '+esc(f.name)+(x.filled?' (filled '+esc(new Date(x.filled).toLocaleString())+')':''):' · no file yet')+'</small>';
  if(fn){var F=VAFORM[fn];h+='<div class="cdform"><span class="cdblank">Blank official VA Form '+fn+' (rev. '+F.rev+') attached</span><div class="cdacts">'+
    '<button class="b sm" data-cdfill="'+id+'">'+(f&&f.form?'Edit filled form':'Fill out in app')+'</button><button class="b alt sm" data-cdhow="'+fn+'">How to fill it out</button><button class="b alt sm" data-cdblank="'+fn+'">Blank form (PDF)</button>'+
    (f&&f.form?'<button class="b alt sm" data-cddl="'+id+'">Download filled</button><button class="b alt sm" data-cdprint="'+id+'">Print</button>':'')+'</div></div>'}
  if(HOWGET[x.code]&&!(fn&&x.code!=='L015'))h+='<details class="cdget"'+(f?'':' open')+'><summary>How to get it</summary><p>'+HOWGET[x.code]+'</p></details>';
  if(!fn||x.code==='L015'||(f&&!f.form)){h+='<div class="cdupwrap"><label class="upbtn'+(f?' upalt':'')+'"><span aria-hidden="true">⬆️</span> '+(f?'Replace your document':'Upload your document')+'<input type="file" class="vhfile" data-cdup="'+id+'" aria-label="'+(f?'Replace your document':'Upload your document')+' for '+nm+'" accept="application/pdf,image/*,.pdf,.heic,.heif,.doc,.docx,.txt"></label>'+
    (f?'<p class="cdchosen">📎 Uploaded: <b>'+esc(f.name)+'</b></p>':'<p class="muted cdchosen">PDF, photo, or Word file. Stays on this device.</p>')+'</div>'+
    (f?'<div class="cdacts"><button class="b alt sm" data-cdview="'+id+'">Open</button><button class="b alt sm" data-cdren="'+id+'">Rename</button></div>':'')}
  if(f)h+='<label class="cdnl" for="cdn_'+id+'">Notes</label><input type="text" id="cdn_'+id+'" data-cdnote="'+id+'" value="'+esc(f.note||'')+'" placeholder="Optional note (no medical details)">';
  return h+'<div class="muted" data-cdm="'+id+'" aria-live="polite"></div></li>'}
function openHowTo(fn){var H=HOWTO[fn],F=VAFORM[fn];if(!H)return;var m=$('howModal');
  $('howTitle').textContent='How to fill out VA Form '+fn;
  $('howBody').innerHTML='<p class="muted">'+esc(F.t)+' (rev. '+F.rev+')</p><ol class="howsteps">'+H.s.map(function(s){return '<li><b>'+esc(s[0])+'.</b> '+esc(s[1])+'</li>'}).join('')+'</ol><h4>Tips</h4><ul>'+H.t.map(function(t){return '<li>'+esc(t)+'</li>'}).join('')+
   '<li>Never guess. If something does not apply, leave it blank or follow the form\'s note.</li><li>Keep a copy of everything you send.</li></ul><p class="muted">'+HOWSRC+' <a href="'+aboutURL(fn)+'" target="_blank" rel="noopener">About VA Form '+fn+'</a> · <a href="'+VAPDF+F.f+'" target="_blank" rel="noopener">Official PDF</a></p>';
  m.hidden=false;HOWRET=document.activeElement;setTimeout(function(){$('howClose').focus()},0)}
var HOWRET=null;
/* ---- PDF form editor ---- */
var ED=null;
function fieldTU(P,f){try{var d=f.acroField.dict,t=d.lookup(P.PDFName.of('TU'));if(!t){var par=d.lookup(P.PDFName.of('Parent'));if(par&&par.lookup)t=par.lookup(P.PDFName.of('TU'))}if(t&&t.decodeText)return t.decodeText().replace(/\s+/g,' ').trim()}catch(e){}return ''}
function isSSNField(lab,name){return /social security|\bSSN\b|SocialSecurity|SSN/i.test(lab+' '+name)}
function edPrefill(items){var P=(S.profile&&S.profile.f)||{},used={},n=0,dig=String(P.phone||'').replace(/\D/g,'').replace(/^1(?=\d{10}$)/,''),dob=/^(\d{4})-(\d{2})-(\d{2})$/.exec(P.dob||''),zip=String(P.mZip||'').replace(/[^\d]/g,'');
  var cty=/^(us|usa|united states( of america)?)$/i.test((P.mCountry||'').trim())||(!P.mCountry&&P.mStreet)?'US':(P.mCountry||'');
  var full=[P.first,(P.middle||'').slice(0,1),P.last].filter(Boolean).join(' '),ph=dig.length===10?'('+dig.slice(0,3)+') '+dig.slice(3,6)+'-'+dig.slice(6):P.phone,
   addr=[[P.mStreet,P.mApt].filter(Boolean).join(' '),P.mCity,[P.mState,P.mZip].filter(Boolean).join(' ')].filter(Boolean).join(', ');
  var R=[[/first name.*last name/i,'fullname',P.first&&P.last?full:''],[/first name/i,'first',P.first],[/middle initial/i,'mi',(P.middle||'').slice(0,1)],[/last name/i,'last',P.last],
   [/file ?\/? ?(claim )?(number|no)/i,'file',P.vaFile],[/service number/i,'svc',P.serviceNum],
   [/(date of birth|birth date).*month.*day.*year/i,'dob',dob&&dob[2]+'/'+dob[3]+'/'+dob[1]],[/(date of birth|birth date).*month/i,'dobm',dob&&dob[2]],[/(date of birth|birth date).*day/i,'dobd',dob&&dob[3]],[/(date of birth|birth date).*year/i,'doby',dob&&dob[1]],
   [/(telephone|phone).*(middle|second) (3|three)/i,'ph2',dig.slice(3,6)],[/(telephone|phone).*last (4|four)/i,'ph3',dig.slice(6,10)],[/(telephone|phone).*(area code|first three)/i,'ph1',dig.slice(0,3),function(it){return it.max>0&&it.max<=3}],
   [/(telephone|phone)/i,'phf',ph,function(it){return !it.max||it.max>=10}],
   [/address.*zip/i,'addr',addr,function(it){return !it.max&&!/\.\s*(number and street|city|state|zip|country|apartment)/i.test(it.label.replace(/^.*?\)/,''))}],
   [/number and street|street address/i,'street',P.mStreet],[/apartment|unit number/i,'apt',P.mApt],[/\bcity\b/i,'city',P.mCity],[/state or province|address.*\bstate\b|enter state/i,'state',P.mState],[/country/i,'country',cty],
   [/zip.*last (4|four)/i,'zip4',zip.slice(5,9)],[/zip/i,'zip5',zip.slice(0,5)]];
  var skip=/marriage|spouse|student|child|witness|employer|seller|insurance|former|parent|school|previous|preparer|representative|alternate|international|foreign|signed|evening|cell/i;
  items.forEach(function(it){if(it.kind!=='text'||it.ssn||it.ro||it.val)return;var lab=it.label||'';if(skip.test(lab)||(/claimant/i.test(lab)&&!/veteran/i.test(lab)))return;
    if(/e-?mail/i.test(lab)){var em=String(P.email||'');if(!em)return;if(!used.email){used.email=it;it.val=it.max?em.slice(0,it.max):em;used.emailRest=it.max?em.slice(it.max):'';n++}else if(used.emailRest){it.val=used.emailRest.slice(0,it.max||200);used.emailRest='';n++}return}
    for(var i=0;i<R.length;i++){var r=R[i];if(!r[0].test(lab)||(r[3]&&!r[3](it)))continue;if(used[r[1]]||!r[2])break;var v=String(r[2]);if(it.max&&v.length>it.max){if(r[1]==='state'||r[1]==='country')break;v=v.slice(0,it.max)}it.val=v;it.pk=r[1];used[r[1]]=1;n++;break}});
  if(used.emailRest){used.email.val='';n--} // does not fit on this form: leave it blank rather than enter a cut-off address
  if(!(used.ph1&&used.ph2&&used.ph3))items.forEach(function(it){if(/^ph[123]$/.test(it.pk||'')){it.val='';n--}});
  return n}
async function openEditor(cid,did){var hit=cdFind(cid,did);if(!hit)return;var fn=CODEFORM[hit.d.code];if(!fn)return;
  if(IS_POPUP){openWindow({tab:'claims',label:'Fill out in app',cdedit:[cid,did]});return}
  var m=$('edModal');m.hidden=false;var me=ED={cid:cid,did:did,fn:fn};EDRET=document.activeElement;$('edTitle').textContent='VA Form '+fn+': '+VAFORM[fn].t;$('edBody').innerHTML='<p>Loading the form…</p>';$('edMsg').textContent='';$('edSave').disabled=true;
  setTimeout(function(){$('edClose').focus()},0);
  try{var P=await loadPdfLib(),f=cdFile(hit.d),saved=!!(f&&f.form),bytes=saved?(await readFile(f.id)).buf:await getBlank(fn);
    var pdf=await P.PDFDocument.load(bytes,{ignoreEncryption:true}),form=pdf.getForm(),pages=pdf.getPages(),pmap=new Map();
    pages.forEach(function(pg,i){var an=pg.node.Annots();if(!an)return;for(var k=0;k<an.size();k++){var o=pdf.context.lookup(an.get(k));if(o)pmap.set(o,i)}});
    var items=[];form.getFields().forEach(function(fl,ix){var w=fl.acroField.getWidgets(),pg=w.length&&pmap.has(w[0].dict)?pmap.get(w[0].dict):0,name=fl.getName(),lab=fieldTU(P,fl)||name.replace(/^.*\./,'').replace(/\[\d+\]$/,''),it={i:ix,name:name,label:lab,page:pg,ro:fl.isReadOnly&&fl.isReadOnly(),ssn:isSSNField(lab,name)};
      if(fl instanceof P.PDFTextField){it.kind='text';it.max=fl.getMaxLength()||0;it.multi=fl.isMultiline();it.val=fl.getText()||''}
      else if(fl instanceof P.PDFCheckBox){it.kind='check';it.val=fl.isChecked()}
      else if(fl instanceof P.PDFRadioGroup){it.kind='radio';it.opts=fl.getOptions();it.val=fl.getSelected()||''}
      else if(fl instanceof P.PDFDropdown||fl instanceof P.PDFOptionList){it.kind='drop';it.opts=fl.getOptions();it.val=(fl.getSelected()||[])[0]||''}
      else if(fl instanceof P.PDFSignature){it.kind='sig'}else return;if(it.ro&&it.kind!=='sig')return;items.push(it)});
    if(ED!==me)return; // closed, or another form was opened, while this one was loading
    var pre=saved?0:edPrefill(items);ED.pdf=pdf;ED.form=form;ED.items=items;ED.P=P;ED.saved=saved;
    var byPg={};items.forEach(function(it){(byPg[it.page]=byPg[it.page]||[]).push(it)});
    $('edBody').innerHTML='<p class="muted">'+(saved?'Your saved copy is loaded.':'A brand-new blank official form (rev. '+VAFORM[fn].rev+').'+(pre?' '+pre+' boxes were filled in from your Profile. Check them.':''))+' Your SSN is never filled in for you. If you type it, it is saved in this PDF on this device and in your backups.</p>'+
     '<p><button class="b alt sm" data-cdhow="'+fn+'">How to fill it out</button></p>'+
     Object.keys(byPg).map(function(pg,j){return '<details class="edpg"'+(j===0?' open':'')+'><summary>Page '+(+pg+1)+' ('+byPg[pg].length+' boxes)</summary>'+byPg[pg].map(edFieldHTML).join('')+'</details>'}).join('');
    $('edSave').disabled=false}
  catch(err){if(ED!==me)return;$('edBody').innerHTML='<p class="err">Sorry: '+esc(err.message)+'</p><p><a href="'+VAPDF+VAFORM[fn].f+'" target="_blank" rel="noopener">Open the official blank PDF on VA.gov</a></p>'}}
var EDRET=null;
function edFieldHTML(it){var id='edf'+it.i,lab=esc(it.label.length>160?it.label.slice(0,157)+'…':it.label),t=' title="'+esc(it.label)+'"';
  if(it.kind==='sig')return '<div class="edf"><span class="muted">✍ '+lab+': sign by hand after printing.</span></div>';
  if(it.kind==='check')return '<div class="edf edck"><input type="checkbox" id="'+id+'" data-edi="'+it.i+'"'+(it.val?' checked':'')+'><label for="'+id+'"'+t+'>'+lab+'</label></div>';
  var L='<label for="'+id+'"'+t+'>'+lab+(it.ssn?' <span class="muted">(only if you choose to type it)</span>':'')+'</label>';
  if(it.kind==='radio'||it.kind==='drop')return '<div class="edf">'+L+'<select id="'+id+'" data-edi="'+it.i+'"><option value="">—</option>'+it.opts.map(function(o){return '<option'+(o===it.val?' selected':'')+'>'+esc(o)+'</option>'}).join('')+'</select></div>';
  var ml=it.max?' maxlength="'+it.max+'"':'';
  return '<div class="edf">'+L+(it.multi?'<textarea id="'+id+'" data-edi="'+it.i+'"'+ml+'>'+esc(it.val)+'</textarea>':'<input type="text" id="'+id+'" data-edi="'+it.i+'"'+ml+' value="'+esc(it.val)+'"'+(it.ssn?' autocomplete="off"':'')+'>')+'</div>'}
function edClean(v){return String(v).replace(/[\u2018\u2019]/g,"'").replace(/[\u201C\u201D]/g,'"').replace(/[\u2013\u2014]/g,'-').replace(/[^\x0A\x20-\x7E\xA0-\xFF]/g,'')}
async function edSave(){if(!ED||!ED.pdf)return;var P=ED.P,form=ED.form,fields=form.getFields(),bad=0;$('edSave').disabled=true;$('edMsg').textContent='Saving…';
  try{ED.items.forEach(function(it){var el=document.querySelector('[data-edi="'+it.i+'"]');if(!el)return;var fl=fields[it.i];try{
      if(it.kind==='text'){var v=edClean(el.value);if(it.max&&v.length>it.max)v=v.slice(0,it.max);fl.setText(v||undefined);it.val=v}
      else if(it.kind==='check'){el.checked?fl.check():fl.uncheck();it.val=el.checked}
      else if(it.kind==='radio'){if(el.value)fl.select(el.value);else fl.clear();it.val=el.value}
      else if(it.kind==='drop'){if(el.value)fl.select(el.value);else fl.clear();it.val=el.value}}catch(e){bad++}});
    try{form.deleteXFA()}catch(e){}
    var out=(await ED.pdf.save({updateFieldAppearances:true})).buffer;
    var hit=cdFind(ED.cid,ED.did);if(!hit)throw new Error('This claim document was removed');var x=hit.d,c=hit.c,d=cdFile(x),id=d&&d.form?d.id:uid(),r=await storeFile(id,out,'application/pdf');
    var name='VA Form '+ED.fn+' (filled) - '+(c.name||'').replace(/[^\w ()-]/g,'').trim().slice(0,40)+'.pdf';
    if(d&&d.form){d.orig=out.byteLength;d.stored=r.stored;d.gz=r.gz;d.hash=r.hash;d.saved=new Date().toISOString()}
    else S.docs.push({id:id,cat:x.cat,name:name,type:'application/pdf',added:new Date().toISOString(),orig:out.byteLength,stored:r.stored,gz:r.gz,hash:r.hash,note:'',claim:ED.cid,form:ED.fn});
    x.docId=id;x.filled=new Date().toISOString();ED.saved=true;ED.out=out;saveNow();renderClaims();renderDocs();
    $('edMsg').innerHTML='<span class="ok">✓ Saved to this claim and to Documents.</span>'+(bad?' '+bad+' boxes could not be set.':'');$('edDl').disabled=false;$('edPrint').disabled=false}
  catch(err){$('edMsg').innerHTML='<span class="err">Could not save: '+esc(err.message)+'</span>'}$('edSave').disabled=false}
async function cdFilledBuf(x){var d=cdFile(x);if(!d)throw new Error('No saved copy yet. Press Save first.');return {buf:(await readFile(d.id)).buf,d:d}}
function closeEditor(){$('edModal').hidden=true;ED=null;$('edDl').disabled=true;$('edPrint').disabled=true;if(EDRET&&EDRET.focus&&document.contains(EDRET))EDRET.focus()}
var MEDLABEL=/treatment|\bSTRs?\b|DBQ|nexus|medical|exam|test result|opinion|C&P|x-?ray|MRI|diagnos|doctor|hospital|clinic|prescription|lab /i;
function guessDoc(t){t=t||'';var m=[[/DD-?\s?214/i,'L029'],[/personnel/i,'L034'],[/10210|buddy|lay\b|witness/i,'L015'],[/4138|personal statement|statement in support/i,'X4138'],[/4192|employ/i,'L115'],[/marriage/i,'L051'],[/divorce/i,'L037'],[/birth/i,'L014'],[/death/i,'L033'],[/photo/i,'L070'],[/police/i,'L018'],[/court/i,'L418'],[/decision/i,'XDEC'],[/code sheet/i,'XCODE'],[/686c|dependen/i,'L139'],[/674|school/i,'L133']];
  for(var i=0;i<m.length;i++)if(m[i][0].test(t))return vaDocBy(m[i][1]);return null}
function migClaims(){if(!S.claims)return;Object.keys(S.claims).forEach(function(id){var c=S.claims[id];if(!c)return;if(!Array.isArray(c.cdocs))c.cdocs=[];
  if(Array.isArray(c.checklist)){c.checklist.forEach(function(x){if(!x||!x.d||!x.t||MEDLABEL.test(x.t))return;var g=guessDoc(x.t);var type=g?g[1]:String(x.t).trim().slice(0,160),code=g?g[0]:'',cat=g?g[2]:'other';
      if(c.cdocs.some(function(y){return y.type===type}))return;c.cdocs.push({id:uid(),code:code,type:type,cat:cat,added:new Date().toISOString(),migrated:true})});delete c.checklist}})}
function cdocLines(c){return (c.cdocs||[]).map(function(x){return '- '+x.type}).join('\n')||'(none yet)'}
// 1.0.13: VA to Z no longer stores medical records. These old categories are removed; any docs in them are pulled out of S.docs
// into S.medPending (never shown, backed up, mirrored, or sent to AI) until the user exports/removes them via the one-time notice.
var MED_CATS={vamed:'Medical Records (VA)',privmed:'Private Medical Records',nexus:'Nexus Letters / IMOs',dbq:'DBQs',str:'Service Treatment Records',cfile:'C-File'};
function isMedDoc(d){return !!(d&&MED_CATS[d.cat])}
function medSplit(){if(!Array.isArray(S.docs))return;var m=S.docs.filter(isMedDoc);if(!m.length)return;var pm=Array.isArray(S.medPending)?S.medPending:[];S.medPending=pm.concat(m.filter(function(x){return !pm.some(function(y){return y.id===x.id})}));S.docs=S.docs.filter(function(d){return !isMedDoc(d)})}
var PROV_KEYS=[['name','Name of doctor or facility'],['address','Address'],['phone','Phone'],['from','Treatment from'],['to','Treatment to'],['conditions','Conditions treated']];
function provSplit(p){var L=Array.isArray(p.l.providers)?p.l.providers.filter(function(x){return x&&PROV_KEYS.some(function(k){return x[k[0]]})}):[],f={};
  ['vha','vaFacility'].forEach(function(k){if(p.f[k])f[k]=p.f[k];delete p.f[k]});delete p.l.providers;
  if(L.length||Object.keys(f).length){var o=S.provPending||{list:[],f:{}};var ks=o.list.map(function(x){return JSON.stringify(x)});o.list=o.list.concat(L.filter(function(x){return ks.indexOf(JSON.stringify(x))<0}));Object.assign(o.f,f);S.provPending=o}}
function provText(){var o=S.provPending;if(!o)return '';var t='VA to Z - medical provider info exported '+new Date().toLocaleString()+'\n\n';
  if(o.f.vha)t+='Enrolled in VA health care: '+o.f.vha+'\n';if(o.f.vaFacility)t+='VA medical center / clinic: '+o.f.vaFacility+'\n';
  o.list.forEach(function(x,i){t+='\nProvider #'+(i+1)+'\n'+PROV_KEYS.filter(function(k){return x[k[0]]}).map(function(k){return '  '+k[1]+': '+x[k[0]]}).join('\n')+'\n'});return t}
function hasProvPending(){var o=S.provPending;return !!(o&&((o.list&&o.list.length)||Object.keys(o.f||{}).length))}
function medNotice(){var L=Array.isArray(S.medPending)?S.medPending:[];var md=$('medModal');if(!md)return;var hp=hasProvPending();if(!L.length&&!hp){md.hidden=true;return}
  $('medList').innerHTML=L.map(function(d){return '<li>'+esc(d.name)+' <span class="muted">('+esc(MED_CATS[d.cat]||'Medical')+')</span></li>'}).join('')+(hp?'<li>Your Profile <b>medical provider</b> info'+(S.provPending.list.length?' ('+S.provPending.list.length+' provider'+(S.provPending.list.length===1?'':'s')+')':'')+(S.provPending.f.vha||S.provPending.f.vaFacility?' and VA health care answers':'')+' <span class="muted">(Profile)</span></li>':'');$('medMsg').innerHTML='';md.hidden=false}
async function medDownload(){var L=S.medPending||[],n=0;for(var i=0;i<L.length;i++){try{var r=await readFile(L[i].id),url=URL.createObjectURL(new Blob([r.buf],{type:r.type||L[i].type||'application/octet-stream'}));
    var a=document.createElement('a');a.href=url;a.download=L[i].name;document.body.appendChild(a);a.click();a.remove();setTimeout(function(u){return function(){URL.revokeObjectURL(u)}}(url),60000);n++;await new Promise(function(r){setTimeout(r,300)})}catch(e){}}
  if(hasProvPending()){var pu=URL.createObjectURL(new Blob([provText()],{type:'text/plain'})),pa=document.createElement('a');pa.href=pu;pa.download='va-to-z-medical-providers.txt';document.body.appendChild(pa);pa.click();pa.remove();setTimeout(function(){URL.revokeObjectURL(pu)},60000);n++}
  $('medMsg').innerHTML='<div class="okbox">Started '+n+' download'+(n===1?'':'s')+'. Check your Downloads folder, then tap <b>Remove from VA to Z</b>.</div>';S.medExported=true;save()}
async function medRemove(){var L=S.medPending||[];for(var i=0;i<L.length;i++){await idbDel('files',L[i].id).catch(function(){});if(L[i].mpath){S.mirrorTrash=S.mirrorTrash||[];S.mirrorTrash.push(L[i].mpath)}}
  var n=L.length;S.medPending=[];delete S.provPending;S.medRemoved=(S.medRemoved||0)+n;saveNow();medNotice();renderDocs();toolSums()}
function catName(id){for(var i=0;i<CATS.length;i++)if(CATS[i][0]===id)return CATS[i][1];return 'Other'}
function catFolder(id){return catName(id).replace(/[\\/:*?"<>|]/g,'-')}
function ensureDocs(){migClaims();if(!Array.isArray(S.docs))S.docs=[];if(!Array.isArray(S.mirrorTrash))S.mirrorTrash=[];S.docAI=!!S.docAI}
function uid(){return 'd'+Date.now().toString(36)+Math.random().toString(36).slice(2,8)}
function renderDocs(){ensureDocs();var open=[].map.call(document.querySelectorAll('#docList details[open]'),function(d){return d.dataset.cat});
  var claimOpts=function(sel){return '<option value="">— not linked —</option>'+S.order.map(function(id){var c=S.claims[id];return c?'<option value="'+id+'"'+(id===sel?' selected':'')+'>'+esc(c.dc+' '+c.name.slice(0,40))+'</option>':''}).join('')};
  $('docList').innerHTML=CATS.map(function(c){var L=S.docs.filter(function(d){return d.cat===c[0]});
    return '<details class="card tcard" data-cat="'+c[0]+'"><summary><span class="smct">'+esc(c[1])+'<span class="tsum">'+(L.length?L.length+' document'+(L.length>1?'s':''):'No documents yet')+(function(){var n=0;S.order.forEach(function(id){var cl=S.claims[id];if(cl&&cl.cdocs)n+=cl.cdocs.filter(function(x){return x.cat===c[0]}).length});return n?' · '+n+' claim document'+(n>1?'s':''):''})()+'</span></span><span class="chev" aria-hidden="true">▾</span></summary><div class="pbody">'+
    '<div class="row" style="align-items:center"><label class="b" style="flex:0 0 auto;cursor:pointer;font-weight:700">📎 Add files<input type="file" multiple data-up="'+c[0]+'" accept="application/pdf,image/*,.pdf,.doc,.docx,.txt,.rtf,.odt,.heic,.heif" class="hidefile"></label><label class="b alt" style="flex:0 0 auto;cursor:pointer;font-weight:700">📷 Take photo<input type="file" accept="image/*" capture="environment" data-up="'+c[0]+'" class="hidefile"></label></div>'+
    '<div class="muted" data-upmsg="'+c[0]+'" aria-live="polite"></div>'+
    S.order.map(function(id){var cl=S.claims[id];if(!cl||!cl.cdocs)return '';return cl.cdocs.filter(function(x){return x.cat===c[0]&&!cdFile(x)}).map(function(x){return '<div class="docitem cdph" data-cdph="'+x.id+'"><div class="docname">'+esc(x.type)+'</div><div class="muted">Claim document for <b>'+esc(cl.dc+' '+cl.name.slice(0,40))+'</b> · added '+esc(new Date(x.added).toLocaleDateString())+' · no file yet (use 📎 Add files above). Manage it in My Claims.</div></div>'}).join('')}).join('')+
    L.map(function(d){return '<div class="docitem" data-doc="'+d.id+'"><div class="docname">'+esc(d.name)+'</div><div class="muted">Added '+esc(new Date(d.added).toLocaleString())+' · '+fmtSize(d.orig)+' (stored '+fmtSize(d.stored)+(d.gz?', compressed':'')+')</div>'+
      '<div class="row"><div><label>Note</label><input type="text" data-dnote="'+d.id+'" value="'+esc(d.note||'')+'" placeholder="Optional note"></div><div><label>Linked claim</label><select data-dclaim="'+d.id+'">'+claimOpts(d.claim)+'</select></div></div>'+
      '<div><button class="b sm" data-dact="open" data-id="'+d.id+'">Open</button><button class="b alt sm" data-dact="dl" data-id="'+d.id+'">Download</button><button class="b alt sm" data-dact="ren" data-id="'+d.id+'">Rename</button><button class="b red sm" data-dact="del" data-id="'+d.id+'">Delete</button></div></div>'}).join('')+'</div></details>'}).join('');
  open.forEach(function(k){var d=document.querySelector('#docList details[data-cat="'+k+'"]');if(d)d.open=true});
  $('docAI').checked=S.docAI;var n=S.docs.length;$('docTotal').textContent=n?n+' document'+(n>1?'s':'')+' · '+fmtSize(S.docs.reduce(function(a,d){return a+d.orig},0))+' (stored '+fmtSize(S.docs.reduce(function(a,d){return a+d.stored},0))+')':'No documents yet.';
  if(!DB)$('docWarn').innerHTML='<div class="warn">Documents can\'t be stored in this browser ('+esc(DBERR)+'). Try Chrome, Edge, or Safari, or open the app from a website instead of a file.</div>'}
$('docList').addEventListener('change',async function(e){var t=e.target;
  if(t.dataset.up){var files=[].slice.call(t.files||[]);t.value='';if(!files.length)return;var msg=document.querySelector('[data-upmsg="'+t.dataset.up+'"]'),ok=0;
    for(var i=0;i<files.length;i++){var f=files[i];msg.textContent='Saving '+f.name+' ('+(i+1)+' of '+files.length+')…';
      try{var id=uid(),buf=await f.arrayBuffer(),r=await storeFile(id,buf,f.type);S.docs.push({id:id,cat:t.dataset.up,name:f.name||('photo-'+new Date().toISOString().slice(0,19).replace(/:/g,'')+'.jpg'),type:f.type,added:new Date().toISOString(),orig:buf.byteLength,stored:r.stored,gz:r.gz,hash:r.hash,note:'',claim:''});ok++}
      catch(err){msg.innerHTML='<span class="err">Could not save '+esc(f.name)+': '+esc(err.message)+'</span>';}}
    saveNow();renderDocs();var m2=document.querySelector('[data-upmsg="'+t.dataset.up+'"]');if(m2&&ok)m2.innerHTML='<span class="ok">✓ Saved '+ok+' file'+(ok>1?'s':'')+'. Integrity checked.</span>';return}
  if(t.dataset.dclaim){var d=docById(t.dataset.dclaim);if(d){d.claim=t.value;save()}}});
$('docList').addEventListener('input',function(e){var t=e.target;if(t.dataset.dnote){var d=docById(t.dataset.dnote);if(d){d.note=t.value;save()}}});
function docById(id){for(var i=0;i<S.docs.length;i++)if(S.docs[i].id===id)return S.docs[i];return null}
$('docList').addEventListener('click',async function(e){var b=e.target.closest('[data-dact]');if(!b)return;var d=docById(b.dataset.id);if(!d)return;var act=b.dataset.dact;
  try{if(act==='open'||act==='dl'){var r=await readFile(d.id),url=URL.createObjectURL(new Blob([r.buf],{type:r.type||d.type||'application/octet-stream'}));
      if(act==='open'){var w=window.open(url,'_blank');if(!w){var a=document.createElement('a');a.href=url;a.target='_blank';a.rel='noopener';document.body.appendChild(a);a.click();a.remove()}}
      else{var a2=document.createElement('a');a2.href=url;a2.download=d.name;document.body.appendChild(a2);a2.click();a2.remove()}setTimeout(function(){URL.revokeObjectURL(url)},60000)}
    else if(act==='ren'){var nn=prompt('New name for this document:',d.name);if(nn&&nn.trim()&&nn.trim()!==d.name){var ext=(d.name.match(/\.[A-Za-z0-9]{1,5}$/)||[''])[0];nn=nn.trim();if(ext&&!/\.[A-Za-z0-9]{1,5}$/.test(nn))nn+=ext;d.name=nn;saveNow();renderDocs()}}
    else if(act==='del'){if(!confirm('Delete "'+d.name+'"? This removes it from this device'+(DIRSTATE==='ok'?' and your save folder':'')+'. It cannot be undone unless you have a backup.'))return;
      await idbDel('files',d.id).catch(function(){});if(d.mpath)S.mirrorTrash.push(d.mpath);S.docs=S.docs.filter(function(x){return x.id!==d.id});saveNow();renderDocs()}}
  catch(err){alert('Sorry: '+err.message)}});
async function cdUpload(inp){var h=cdFind(S.current,inp.dataset.cdup),f0=inp.files&&inp.files[0];inp.value='';if(!h||!f0)return;var x=h.d,msg=document.querySelector('[data-cdm="'+x.id+'"]');
  if(MEDLABEL.test(f0.name)&&!confirm('"'+f0.name+'" looks like a medical record. VA to Z does not store medical records. Upload it anyway only if it is not a medical record. Continue?'))return;
  try{if(msg)msg.textContent='Saving '+f0.name+'…';var buf=await f0.arrayBuffer(),old=cdFile(x),id=old?old.id:uid(),r=await storeFile(id,buf,f0.type);
    if(old){old.name=f0.name;old.type=f0.type;old.orig=buf.byteLength;old.stored=r.stored;old.gz=r.gz;old.hash=r.hash;old.added=new Date().toISOString();delete old.form;delete x.filled}
    else S.docs.push({id:id,cat:x.cat,name:f0.name,type:f0.type,added:new Date().toISOString(),orig:buf.byteLength,stored:r.stored,gz:r.gz,hash:r.hash,note:'',claim:S.current});
    x.docId=id;saveNow();renderClaims();renderDocs();var m2=document.querySelector('[data-cdm="'+x.id+'"]');if(m2)m2.innerHTML='<span class="ok">✓ Saved '+esc(f0.name)+'. Integrity checked.</span>'}
  catch(err){if(msg)msg.innerHTML='<span class="err">Could not save: '+esc(err.message)+'</span>'}}
async function cdAction(c,b){var ds=b.dataset,did=ds.cdopen||ds.cdfill||ds.cddl||ds.cdprint||ds.cdview||ds.cdren,h=did?cdFind(S.current,did):null,x=h&&h.d;
  try{if(ds.cdhow){openHowTo(ds.cdhow);return}
    if(ds.cdblank){var fn=ds.cdblank,buf=await getBlank(fn);dlBlob(buf,'VA Form '+fn+' (blank).pdf');return}
    if(!x)return;var fnx=CODEFORM[x.code],f=cdFile(x);
    if(ds.cdfill||(ds.cdopen&&fnx&&(x.code!=='L015'||!f||f.form))){await openEditor(S.current,x.id);return}
    if(ds.cdopen&&!f){var li=b.closest('li'),d=li&&li.querySelector('details.cdget');if(d)d.open=true;var u=li&&li.querySelector('[data-cdup]');if(u)u.closest('label').focus?u.focus():0;var m=li&&li.querySelector('[data-cdm]');if(m)m.textContent='No file yet. Upload your copy below.';return}
    if(ds.cdren&&f){var nn=prompt('New name for this document:',f.name);if(nn&&nn.trim()){var ext=(f.name.match(/\.[A-Za-z0-9]{1,5}$/)||[''])[0];nn=nn.trim();if(ext&&!/\.[A-Za-z0-9]{1,5}$/.test(nn))nn+=ext;f.name=nn;saveNow();renderClaims();renderDocs()}return}
    var r=await cdFilledBuf(x);if(ds.cddl)dlBlob(r.buf,r.d.name,r.d.type);else openBlob(r.buf,r.d.type)}
  catch(err){var m3=document.querySelector('[data-cdm="'+(x?x.id:'')+'"]')||$('cdMsg');m3.innerHTML='<span class="err">'+esc(err.message)+'</span>'}}
$('edSave').onclick=edSave;$('edClose').onclick=closeEditor;
$('edDl').onclick=async function(){try{var h=ED&&cdFind(ED.cid,ED.did);var r=await cdFilledBuf(h.d);dlBlob(r.buf,r.d.name)}catch(e){$('edMsg').textContent=e.message}};
$('edPrint').onclick=async function(){try{var h=ED&&cdFind(ED.cid,ED.did);var r=await cdFilledBuf(h.d);openBlob(r.buf)}catch(e){$('edMsg').textContent=e.message}};
$('edModal').addEventListener('click',function(e){var b=e.target.closest('[data-cdhow]');if(b)openHowTo(b.dataset.cdhow)});
$('howClose').onclick=function(){$('howModal').hidden=true;if(HOWRET&&document.contains(HOWRET))HOWRET.focus()};
document.addEventListener('keydown',function(e){if(e.key!=='Escape')return;if(!$('howModal').hidden){$('howClose').click();e.preventDefault()}else if(!$('edModal').hidden){closeEditor();e.preventDefault()}});
$('medDl').onclick=function(){medDownload()};
$('medRm').onclick=function(){if(!S.medExported&&!confirm('Remove this medical information without downloading it? This cannot be undone unless you have an older backup file.'))return;medRemove()};
$('docAI').addEventListener('change',function(){S.docAI=this.checked;save()});
function docsForAI(c){ensureDocs();if(!S.docAI)return '';var L=S.docs.filter(function(d){return d.claim===c.id&&!isMedDoc(d)});if(!L.length)return '';
  return '\n\n=== Documents the veteran has for this claim (names and notes only; the AI cannot see file contents) ===\n'+L.map(function(d){return '- ['+catName(d.cat)+'] '+d.name+' (added '+d.added.slice(0,10)+')'+(d.note?' — note: '+d.note:'')}).join('\n')}
/* reminder banner */
function renderRemind(){var el=$('remind');if(!el||!BOOTED)return;ensureDocs();var now=Date.now(),lb=S.lastBackup?Date.parse(S.lastBackup):0,has=S.docs.length||S.order.length;
  var newDocs=S.docs.some(function(d){return Date.parse(d.added)>lb}),old=!lb||now-lb>14*864e5,snooze=S.remindUntil&&Date.parse(S.remindUntil)>now;
  if(!has||snooze||(DIRSTATE==='ok')||(!old&&!newDocs)){el.innerHTML='';return}
  el.innerHTML='<div class="warn remind"><b>Time for a backup?</b> '+(newDocs?'You added documents since your last backup.':(lb?'It\'s been over 14 days since your last backup.':'You haven\'t made a backup yet.'))+' A backup keeps your work safe if this browser loses its data. <button class="b sm" data-go="tool-backup">Back up now</button><button class="b alt sm" id="remindLater">Remind me later</button></div>'}
document.addEventListener('click',function(e){if(e.target.id==='remindLater'){S.remindUntil=new Date(Date.now()+3*864e5).toISOString();save();renderRemind()}});
/* ---------- desktop save folder (File System Access API) ---------- */
var DIR=null,DIRSTATE='none',FS_OK=typeof window.showDirectoryPicker==='function',mirT=null,mirBusy=false;
function safeName(n){return String(n||'file').replace(/[\\/:*?"<>|\u0000-\u001f]/g,'_').replace(/^\.+/,'_').slice(0,180)||'file'}
async function dirBoot(){renderDir();if(!FS_OK||!DB)return;var h=null;try{h=window.__vatozTestDir||await idbGet('kv','dir')}catch(e){}
  if(!h){if(!S.dirAsked&&window.matchMedia&&matchMedia('(pointer:fine)').matches)$('dirFirst').style.display='';return}
  DIR=h;var p='prompt';try{p=await h.queryPermission({mode:'readwrite'})}catch(e){}
  DIRSTATE=p==='granted'?'ok':'needs';renderDir();if(DIRSTATE==='ok')mirrorAll(true)}
function renderDir(){var st=$('dirStatus'),bn=$('dirBanner');if(!st)return;var h='';
  if(!FS_OK)h='<p class="muted">Your browser can\'t save to a folder on this device (this works in Chrome or Edge on a Windows or Mac computer). Use <b>Download Backup</b> above instead, and save the file somewhere safe.</p>';
  else if(DIRSTATE==='ok')h='<p class="ok">✓ Saving to folder: <b>'+esc(DIR&&DIR.name||S.dirName||'')+'</b>'+(S.dirLast?' · last saved '+esc(new Date(S.dirLast).toLocaleTimeString()):'')+'</p>';
  else if(DIRSTATE==='needs')h='<p class="err">Save folder "'+esc(DIR&&DIR.name||S.dirName||'')+'" needs your OK again.</p><button class="b" id="dirReconnect2">Reconnect save folder</button>';
  else if(DIRSTATE==='error')h='<p class="err">Could not use the save folder: '+esc(S.dirErr||'')+'</p>';
  else h='<p class="muted">Not set up yet.</p>';
  st.innerHTML=h;$('dirChoose').style.display=FS_OK?'':'none';$('dirChoose').textContent=DIRSTATE==='ok'||DIRSTATE==='needs'?'Change save folder':'Choose save folder';
  $('dirRestore').style.display=FS_OK?'':'none';$('dirForget').style.display=DIR?'':'none';
  bn.innerHTML=DIRSTATE==='needs'?'<div class="dirbar">Your save folder is disconnected. <button class="b sm" id="dirReconnect">Reconnect save folder</button></div>':'';
  if(typeof toolSums==='function')setTimeout(toolSums,0)}
function dirHint(msg){var h='<div class="warn" id="dirHintBox" role="alert"><b>'+msg+'</b><br>Try again: in the folder window open <b>Documents</b>, make (or find) a folder named <b>VAtoZ</b>, <b>double-click VAtoZ to go inside it</b>, then click <b>Select Folder</b>. Picking Documents itself, Desktop, Downloads, or a drive like C:\\ is blocked by the browser.</div>';
  ['dirHint','dirFirstHint'].forEach(function(id){if($(id))$(id).innerHTML=h})}
async function pickDir(){var o={id:'vatoz',mode:'readwrite'};try{return await window.showDirectoryPicker(Object.assign({startIn:'documents'},o))}catch(e){if(e&&e.name==='TypeError')return await window.showDirectoryPicker(o);throw e}}
async function chooseFolder(){['dirHint','dirFirstHint'].forEach(function(id){if($(id))$(id).innerHTML=''});
  var h;try{h=await pickDir()}catch(e){if(e&&e.name==='AbortError')dirHint('No folder was picked.');else dirHint('That folder can\'t be used ('+esc(e&&e.message||e&&e.name||'error')+').');return}
  try{DIR=h;DIRSTATE='ok';S.dirName=h.name;S.dirAsked=true;$('dirFirst').style.display='none';
    try{await idbPut('kv','dir',h)}catch(e){} // keep in memory if this browser can't store handles
    S.docs.forEach(function(d){d.mpath=''});await mirrorAll(true);saveNow();renderDir()}
  catch(e){if(e&&e.name==='AbortError')return;DIRSTATE=DIR?DIRSTATE:'error';S.dirErr=(e&&e.name==='SecurityError'?'your browser blocked folder access for this page. ':'')+(e&&e.message||e);renderDir()}}
async function reconnect(){if(!DIR)return;try{var p=await DIR.requestPermission({mode:'readwrite'});if(p==='granted'){DIRSTATE='ok';renderDir();await mirrorAll(true);renderRemind()}}catch(e){S.dirErr=e.message;DIRSTATE='error';renderDir()}}
document.addEventListener('click',function(e){var id=e.target.id;if(id==='dirChoose'||id==='dirFirstGo')chooseFolder();else if(id==='dirReconnect'||id==='dirReconnect2')reconnect();else if(id==='dirFirstLater'){S.dirAsked=true;$('dirFirst').style.display='none';save()}
  else if(id==='dirForget'){if(confirm('Stop saving to this folder? Files already in the folder stay there.')){DIR=null;DIRSTATE='none';idbDel('kv','dir').catch(function(){});S.dirName='';renderDir();save()}}
  else if(id==='dirRestore')restoreFromFolder()});
function scheduleMirror(){if(DIRSTATE!=='ok')return;clearTimeout(mirT);mirT=setTimeout(function(){mirrorAll(false)},1200)}
async function getPath(root,parts,create){var d=root;for(var i=0;i<parts.length-1;i++)d=await d.getDirectoryHandle(parts[i],{create:create});return {dir:d,name:parts[parts.length-1]}}
async function writeTo(root,path,data){var p=await getPath(root,path.split('/'),true);var fh=await p.dir.getFileHandle(p.name,{create:true});var w=await fh.createWritable();await w.write(data);await w.close()}
async function removeAt(root,path){try{var p=await getPath(root,path.split('/'),false);await p.dir.removeEntry(p.name)}catch(e){}}
async function existsAt(root,path){try{var p=await getPath(root,path.split('/'),false);await p.dir.getFileHandle(p.name);return true}catch(e){return false}}
function mirrorJSON(){var copy=JSON.parse(JSON.stringify(S));delete copy.mirrorTrash;delete copy.medPending;delete copy.provPending;return JSON.stringify({app:'VA to Z',version:2,savedAt:new Date().toISOString(),readme:'VA to Z data (all app data; documents are in the Documents folder next to this file). You can restore it from Tools > Backup and Restore > Restore from save folder.',data:copy},null,2)}
async function mirrorAll(full){if(DIRSTATE!=='ok'||!DIR)return;if(mirBusy){scheduleMirror();return}mirBusy=true;
  try{ensureDocs();while(S.mirrorTrash.length){await removeAt(DIR,S.mirrorTrash.shift())}
    var used={};S.docs.forEach(function(d){if(d.mpath&&d.mpath.indexOf('Documents/'+catFolder(d.cat)+'/')===0)used[d.mpath.toLowerCase()]=d.id});
    for(var i=0;i<S.docs.length;i++){var d=S.docs[i],base=safeName(d.name),m=base.match(/^(.*?)(\.[^.]*)?$/),n=1,want='Documents/'+catFolder(d.cat)+'/'+base;
      while(used[want.toLowerCase()]&&used[want.toLowerCase()]!==d.id){n++;want='Documents/'+catFolder(d.cat)+'/'+m[1]+' ('+n+')'+(m[2]||'')}
      if(d.mpath!==want||d.mhash!==d.hash||(full&&!(await existsAt(DIR,want)))){var hs=d.hash,r=await readFile(d.id),was=d.mpath,sameFile=was&&was!==want&&was.toLowerCase()===want.toLowerCase();
        if(sameFile)await removeAt(DIR,was); // only upper/lower case changed: on Windows and Mac this is one file, so remove it before writing, not after
        await writeTo(DIR,want,r.buf);if(was&&was!==want&&!sameFile){delete used[was.toLowerCase()];await removeAt(DIR,was)}d.mpath=want;d.mhash=hs;used[want.toLowerCase()]=d.id}}
    await writeTo(DIR,'va-to-z-data.json',mirrorJSON());S.dirLast=new Date().toISOString();
    try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}if(DB)idbPut('kv','state',JSON.stringify(S)).catch(function(){})}
  catch(e){if(e&&(e.name==='NotAllowedError'||e.name==='SecurityError')){DIRSTATE='needs'}else{S.dirErr=e.message||String(e);DIRSTATE='error'}}
  mirBusy=false;renderDir()}
async function restoreFromFolder(){var msg=$('restoreMsg');try{var root=DIR;if(!root||DIRSTATE!=='ok'){root=await window.showDirectoryPicker({id:'vatoz',startIn:'documents',mode:'read'})}
    var fh=await root.getFileHandle('va-to-z-data.json');var o=JSON.parse(await (await fh.getFile()).text());var d=o.data;if(!d||!d.claims||!d.calc)throw new Error('va-to-z-data.json is not VA to Z data.');
    var docs=Array.isArray(d.docs)?d.docs:[];if(!confirm('Restore from the save folder ('+Object.keys(d.claims).length+' claims, '+docs.length+' documents)?\n\nThis REPLACES everything in the app on this device now.'))return;
    msg.textContent='Restoring…';var bad=[],badId={},files=[];
    for(var i=0;i<docs.length;i++){var x=docs[i];try{var p=await getPath(root,(x.mpath||'').split('/'),false);var f=await (await p.dir.getFileHandle(p.name)).getFile();var buf=await f.arrayBuffer();if(x.hash){var h=await sha(buf);if(h&&h!==x.hash)throw new Error('hash mismatch')}files.push([x,buf])}catch(e){bad.push(x.name);badId[x.id]=1}}
    await idbClear('files').catch(function(){});for(var j=0;j<files.length;j++){var r=await storeFile(files[j][0].id,files[j][1],files[j][0].type);files[j][0].stored=r.stored;files[j][0].gz=r.gz}
    d.docs=docs.filter(function(x){return !badId[x.id]});S=Object.assign(blankState(),d);S.tab='tools';saveNow();init();
    $('restoreMsg').innerHTML='<div class="okbox">✓ Restored from save folder: '+Object.keys(S.claims).length+' claims, '+S.docs.length+' documents.'+(bad.length?' Could not restore: '+esc(bad.join(', ')):'')+'</div>'}
  catch(e){if(e&&e.name==='AbortError')return;msg.innerHTML='<span class="err">Restore from folder failed: '+esc(e.message||e)+'</span>'}}

/* ---------- Sync VA Data (from the VA to Z Sync extension) ---------- */
var SYNC=null;
function sStr(v,n){return (typeof v==='string'||typeof v==='number')?String(v).slice(0,n||300).trim():''}
function cleanVA(o){
  if(!o||typeof o!=='object'||o.source!=='va.gov'||!o.profile||typeof o.profile!=='object')throw new Error('This is not a VA to Z Sync data file.');
  var p=o.profile,ad=function(a){a=a&&typeof a==='object'?a:{};return {line1:sStr(a.line1),line2:sStr(a.line2),city:sStr(a.city,80),state:sStr(a.state,40),zip:sStr(a.zip,20),country:sStr(a.country,60)}};
  var r=o.ratings&&typeof o.ratings==='object'?o.ratings:{};
  var arr=function(x){return Array.isArray(x)?x.slice(0,200):[]};
  var comb=r.combined===null||r.combined===undefined||r.combined===''?null:+r.combined;if(!(comb>=0&&comb<=100))comb=null;
  return {pulledAt:sStr(o.pulledAt,40),
    profile:{first:tc(sStr(p.first,60)),middle:tc(sStr(p.middle,60)),last:tc(sStr(p.last,60)),suffix:sStr(p.suffix,10),dob:sStr(p.dob,10),gender:sStr(p.gender,10),email:sStr(p.email,120),phone:sStr(p.phone,40),mail:ad(p.mailingAddress),home:ad(p.homeAddress)},
    combined:comb,
    conditions:arr(r.conditions).map(function(c){c=c||{};var pc=c.percent===null||c.percent===undefined||c.percent===''?null:+c.percent;return {name:sStr(c.name,200),dc:sStr(c.dc,10).replace(/\D/g,''),percent:pc>=0&&pc<=100?pc:null,effective:sStr(c.effective,10),decision:sStr(c.decision,60),static:c.static===true?true:c.static===false?false:null}}).filter(function(c){return c.name||c.dc}),
    claims:arr(o.claims).map(function(c){c=c||{};return {id:sStr(c.id,40).replace(/[^0-9A-Za-z-]/g,''),type:sStr(c.type,120),date:sStr(c.date,10),status:sStr(c.status,60),closed:sStr(c.closed,10),phaseType:sStr(c.phaseType,60),phaseChangeDate:sStr(c.phaseChangeDate,30)}}),
    service:arr(o.service).map(function(s){s=s||{};return {branch:sStr(s.branch,60),component:sStr(s.component,20),begin:sStr(s.begin,10),end:sStr(s.end,10),discharge:sStr(s.discharge,60)}})}}
function tc(s){return s&&s===s.toUpperCase()?s.toLowerCase().replace(/(^|[\s'-])([a-z])/g,function(m,a,b){return a+b.toUpperCase()}):s}
function isoDate(s){return /^\d{4}-\d{2}-\d{2}/.test(s)?s.slice(0,10):''}
function mapBranch(b){b=(b||'').toLowerCase();for(var i=0;i<BRANCHES.length;i++)if(BRANCHES[i].toLowerCase()===b||b.indexOf(BRANCHES[i].toLowerCase())>=0)return BRANCHES[i];return ''}
function mapComp(c){c=(c||'').toUpperCase();return c==='A'||/ACTIVE/.test(c)?'Active duty':c==='V'||c==='R'||/RESERVE/.test(c)?'Reserve':c==='N'||/GUARD/.test(c)?'National Guard':''}
var DISCODE={a:'Honorable',b:'General (under honorable conditions)',d:'Bad conduct',e:'Other than honorable',f:'Dishonorable'}; // DoD character-of-discharge codes, as VA.gov sends them
function mapDis(d){var t=(d||'').trim().toLowerCase();if(DISCODE[t])return DISCODE[t];if(/dishonorable/.test(t))return 'Dishonorable';if(/other than/.test(t))return 'Other than honorable';if(/general|under honorable/.test(t))return 'General (under honorable conditions)';if(/bad conduct/.test(t))return 'Bad conduct';if(/uncharacterized/.test(t))return 'Uncharacterized';if(/^honorable$/.test(t))return 'Honorable';return ''}
function syncItems(v){var p=ensureProfile(),f=p.f,it=[],P=v.profile;
  function add(k,label,val){if(!val)return;var cur=f[k]||'';if(cur===val)return;it.push({g:'Profile',kind:'f',k:k,label:label,val:val,cur:cur,on:!cur})}
  add('first','First name',P.first);add('middle','Middle name',P.middle);add('last','Last name',P.last);
  if(['Jr.','Sr.','II','III','IV','V'].indexOf(P.suffix)>=0)add('suffix','Suffix',P.suffix);
  add('dob','Date of birth',isoDate(P.dob));add('sex','Sex',{M:'Male',F:'Female',MALE:'Male',FEMALE:'Female'}[(P.gender||'').toUpperCase()]||'');
  add('email','Email',P.email);add('phone','Main phone',P.phone);
  var m=P.mail;add('mStreet','Mailing street address',m.line1);add('mApt','Mailing Apt/Unit',m.line2);add('mCity','Mailing city',m.city);add('mState','Mailing state',m.state);add('mZip','Mailing ZIP code',m.zip);
  if(m.country&&!/^(USA|United States)/i.test(m.country))add('mCountry','Mailing country',m.country);
  var h=P.home;add('pStreet','Home street address',h.line1);add('pApt','Home Apt/Unit',h.line2);add('pCity','Home city',h.city);add('pState','Home state',h.state);add('pZip','Home ZIP code',h.zip);
  if(v.combined!==null)add('rating','Current VA combined rating',v.combined+'%');
  v.service.forEach(function(s,i){var row={branch:mapBranch(s.branch),component:mapComp(s.component),entry:isoDate(s.begin),sep:isoDate(s.end),discharge:mapDis(s.discharge)};
    var dup=p.l.periods.some(function(x){return x.entry&&x.entry===row.entry&&(!row.branch||x.branch===row.branch)});if(dup)return;
    it.push({g:'Service history',kind:'per',row:row,label:[s.branch||'Service',row.entry&&('from '+row.entry),row.sep&&('to '+row.sep),s.discharge&&('discharge: '+(row.discharge||s.discharge))].filter(Boolean).join(' '),on:true})});
  var have={};S.order.forEach(function(id){var c=S.claims[id];if(c){if(c.dc)have['dc'+c.dc]=1;else if(c.fromVA&&!c.vaId)have['nm'+(c.name||'').toLowerCase()]=1;if(c.vaId)have['va'+c.vaId]=1}});
  v.conditions.forEach(function(c){if(/not service/i.test(c.decision||''))return;if(c.dc?have['dc'+c.dc]:have['nm'+c.name.toLowerCase()])return;var known=c.dc&&BYDC[c.dc];
    it.push({g:'Rated conditions → My Claims',kind:'cond',c:c,label:(c.name||(known?known.n:'Condition'))+(c.dc?' (DC '+c.dc+')':'')+(c.percent!==null?' — '+c.percent+'%':'')+(c.effective?' since '+isoDate(c.effective):''),on:true})});
  var rated=v.conditions.filter(function(c){return c.percent!==null&&!/not service/i.test(c.decision||'')});
  if(rated.length)it.push({g:'Calculator',kind:'calc',label:'Load these '+rated.length+' VA rating'+(rated.length>1?'s':'')+' into the Calculator (no duplicates; your own entries stay)',on:true});
  v.claims.forEach(function(c){if(c.id&&have['va'+c.id])return;it.push({g:'VA claims → My Claims',kind:'claim',c:c,label:(c.type||'VA claim')+(c.date?' filed '+isoDate(c.date):'')+(c.status?' — '+c.status:''),on:true})});
  return it}
function fmtWhen(s){var d=new Date(s);return isNaN(d)?'':d.toLocaleString('en-US',{month:'short',day:'numeric',year:'numeric',hour:'numeric',minute:'2-digit'})}
function renderSyncLast(){var e=$('syncLast');if(!e)return;e.textContent=S.vaSyncedAt?'Last synced: '+fmtWhen(S.vaSyncedAt)+(S.vaData&&S.vaData.pulledAt?' (VA.gov data pulled '+fmtWhen(S.vaData.pulledAt)+')':''):'Never synced';
  if($('sum-sync'))$('sum-sync').textContent=S.vaSyncedAt?'Last synced: '+fmtWhen(S.vaSyncedAt):'Never synced · copy your info from VA.gov'}
function renderSync(){renderSyncLast();var R=$('syncReview');if(!SYNC){R.innerHTML='';return}
  var it=SYNC.items,h='<div class="sub" style="border:2px solid #162e51;border-radius:10px;padding:12px"><h3 style="margin-top:0">Review your VA.gov info</h3><p class="muted">Pulled '+esc(SYNC.v.pulledAt?new Date(SYNC.v.pulledAt).toLocaleString():'')+'. Checked items will be added. Items that would <b>replace</b> something you already typed are unchecked; check them only if VA.gov is right.</p>';
  if(!it.length)h+='<p><b>Nothing new.</b> Everything from VA.gov already matches what\'s in the app.</p>';
  var g='';it.forEach(function(x,i){if(x.g!==g){g=x.g;h+='<h4 style="margin:12px 0 4px">'+esc(g)+'</h4>'}
    h+='<label class="chk"><input type="checkbox" data-sy="'+i+'"'+(x.on?' checked':'')+'> <span><b>'+esc(x.label)+'</b>'+(x.kind==='f'?': '+esc(x.val)+(x.cur?' <span class="err">(replaces "'+esc(x.cur)+'")</span>':''):'')+'</span></label>'});
  h+='<button class="b" id="syncApply"'+(it.length?'':' disabled')+'>Apply checked items</button><button class="b alt" id="syncCancel">Cancel</button></div>';R.innerHTML=h}
function startSync(raw,how){var v=cleanVA(raw);S.vaClaims={list:v.claims,at:v.pulledAt||new Date().toISOString()};saveNow();try{renderStatus()}catch(e){}SYNC={v:v,items:syncItems(v)};var d=$('tool-sync');if(d)d.open=true;tab('tools');renderSync();
  $('syncMsg').innerHTML='<div class="okbox">✓ VA.gov info received'+(how?' '+how:'')+'. Review it below.</div>';setTimeout(function(){try{$('syncReview').scrollIntoView({behavior:'smooth',block:'start'})}catch(e){}},50)}
function applySync(){var p=ensureProfile(),n=0,nc=0,wantCalc=false;S.vaData=SYNC.v;S.vaSyncedAt=new Date().toISOString();document.querySelectorAll('[data-sy]').forEach(function(b){SYNC.items[+b.dataset.sy].on=b.checked});
  SYNC.items.forEach(function(x){if(!x.on)return;
    if(x.kind==='f'){p.f[x.k]=x.val;n++}
    else if(x.kind==='per'){var empty=p.l.periods.filter(function(r){return !Object.keys(r).some(function(k){return r[k]})})[0];if(empty)Object.assign(empty,x.row);else p.l.periods.push(Object.assign({},x.row));n++}
    else if(x.kind==='calc'){wantCalc=true}
    else if(x.kind==='cond'||x.kind==='claim'){var c=x.c,id='c'+Date.now().toString(36)+Math.random().toString(36).slice(2,6),e=x.kind==='cond'&&c.dc?BYDC[c.dc]:null;
      S.claims[id]=x.kind==='cond'?{id:id,dc:c.dc||'',name:c.name||(e?e.n:'Rated condition'),status:'Granted',created:new Date().toISOString(),cdocs:[],notes:'From VA.gov: rated '+(c.percent!==null?c.percent+'%':'(percent not shown)')+(c.effective?', effective '+isoDate(c.effective):'')+(c.decision?' ('+c.decision+')':'')+'.',evidence:'',chat:[],prevDenied:false,fromVA:true}
        :{id:id,dc:'',name:(c.type||'VA claim')+(c.date?' ('+isoDate(c.date)+')':''),status:/^(complete|closed|canceled|cancelled)/i.test(c.status)||c.closed?'Decision received':'Filed',created:new Date().toISOString(),cdocs:[],notes:'From VA.gov: claim '+(c.id?'#'+c.id+' ':'')+(c.date?'filed '+isoDate(c.date)+', ':'')+'status '+(c.status||'unknown')+(c.closed?', closed '+isoDate(c.closed):'')+'.',evidence:'',chat:[],prevDenied:false,vaId:c.id,fromVA:true};
      S.order.push(id);nc++}});
  var nCalc=0;if(wantCalc)nCalc=preloadCalc(true);n+=nCalc;
  SYNC=null;saveNow();renderProfile();renderCalc();renderVARings();renderClaims();renderSync();toolSums();
  $('syncMsg').innerHTML='<div class="okbox">✓ Applied: '+n+' profile/calculator item'+(n===1?'':'s')+' and '+nc+' claim'+(nc===1?'':'s')+' added.<br><b>Next:</b> make a backup (Tools → Backup and Restore) to save it and to move it to your phone.</div>'}
document.addEventListener('click',function(e){var t=e.target;if(t.id==='syncApply')applySync();else if(t.id==='syncCancel'){SYNC=null;renderSync();$('syncMsg').innerHTML=''}else if(t.id==='syncAsk')window.postMessage({type:'VATOZ_REQUEST'},'*')});
if($('extPull'))$('extPull').onclick=function(){if(!IS_EXT||!window.chrome||!chrome.runtime||!chrome.runtime.sendMessage)return;var b=this;b.disabled=true;$('syncMsg').innerHTML='<p class="muted">Opening VA.gov… Sign in there if asked. The window closes by itself when your info is pulled.</p>';
  chrome.runtime.sendMessage({type:'VATOZ_LOGIN_SYNC'}).then(function(r){if(r&&r.error==='canceled'){$('syncMsg').innerHTML='<p class="note" id="syncCanceled">Sync canceled. The VA.gov window was closed before your info was pulled. Click <b>Sync VA data</b> to try again.</p>';return}
    if(r&&r.ok){startSync(r.data,'from VA.gov');var m=$('syncMsg');if(m)m.insertAdjacentHTML('afterbegin','<div class="okbox" id="syncDone">✓ Synced with VA.gov. Your claims and ratings were pulled. Review them below and click Apply.</div>');return}
    if(!r||!r.ok){$('syncMsg').innerHTML='<span class="err">'+esc(r&&r.error==='not-logged-in'?'You don\'t seem to be signed in to VA.gov. Sign in at VA.gov in this browser, then press Pull again.':'Could not read your VA.gov info'+(r&&r.error?' ('+r.error+')':'')+'. Make sure you are signed in to VA.gov, then try again.')+'</span>';return}
    startSync(r.data,'from VA.gov')}).catch(function(e){$('syncMsg').innerHTML='<span class="err">Pull failed: '+esc(e.message)+'</span>'}).finally(function(){b.disabled=false})};
$('syncImp').onchange=function(){var f=this.files[0];if(!f)return;this.value='';f.text().then(function(t){startSync(JSON.parse(t),'from file')}).catch(function(e){$('syncMsg').innerHTML='<span class="err">Import failed: '+esc(e.message)+'</span>'})};
window.addEventListener('message',function(e){if(e.source!==window||!e.data||e.data.source!=='vatoz-sync-ext')return;
  if(e.data.type==='VATOZ_EXT_READY'){$('syncExt').innerHTML='✓ VA to Z Sync extension detected. <button class="b alt sm" id="syncAsk">Get my last pull</button>'}
  else if(e.data.type==='VATOZ_VA_DATA'){try{startSync(e.data.data,'from the extension')}catch(x){$('syncMsg').innerHTML='<span class="err">'+esc(x.message)+'</span>'}}});

/* ---------- extension popup → window handoff ---------- */
var HANDOFF={imp:['tools','tool-backup','Restore from Backup'],imp2:['tools','tools-setup','Restore from Backup'],syncImp:['tools','tool-sync','Import VA data file'],extPull:['tools','tool-sync','Sync VA data'],
  dirChoose:['tools','tool-backup','Choose save folder'],dirFirstGo:['tools','tool-backup','Choose save folder'],dirRestore:['tools','tool-backup','Restore from save folder'],
  dirReconnect:['tools','tool-backup','Reconnect save folder'],dirReconnect2:['tools','tool-backup','Reconnect save folder'],exp:['tools','tool-backup','Download Backup']};
function openWindow(intent){saveNow();var go=function(){try{chrome.runtime.sendMessage({type:'VATOZ_OPEN_WINDOW',intent:intent||null}).then(function(){window.close()},function(){window.close()})}catch(e){}};
  if(DB)idbPut('kv','state',JSON.stringify(S)).then(go,go);else go()}
if(IS_POPUP){$('openWin').onclick=function(){openWindow(null)};
  document.addEventListener('click',function(e){var el=e.target.closest('input[type=file],label,button');if(!el)return;
    var inp=el.matches('input[type=file]')?el:el.querySelector&&el.querySelector('input[type=file]');var id=(inp||el).id,h=HANDOFF[id];
    if(!h&&inp&&inp.dataset.up)h=['docs','','Add files / Take photo in "'+catName(inp.dataset.up)+'"'];
    if(!h&&inp&&inp.dataset.cdup)h=['claims','','Upload file / Replace file'];
    if(!h)return;e.preventDefault();e.stopImmediatePropagation();openWindow({tab:h[0],open:h[1],hl:id,label:h[2]})},true)}
function applyIntent(){var m=/[#&]intent=([^&]+)/.exec(location.hash);if(!m)return;var it;try{it=JSON.parse(decodeURIComponent(m[1]))}catch(e){return}history.replaceState(null,'',location.pathname+location.search);
  tab(it.tab||'tools');if(it.cdedit&&S.claims[it.cdedit[0]]){S.current=it.cdedit[0];renderClaims();setTimeout(function(){openEditor(it.cdedit[0],it.cdedit[1])},50);return}if(it.open&&$(it.open))$(it.open).open=true;var el=it.hl&&$(it.hl);var tgt=el?(el.closest('label')||el):null;if(el&&el.dataset.up)tgt=el.closest('details');if(tgt&&tgt.tagName==='DETAILS')tgt.open=true;
  var old=$('handoffMsg');if(old)old.remove();document.querySelectorAll('.hl-flash').forEach(function(x){x.classList.remove('hl-flash')});
  var main=document.querySelector('main');main.insertAdjacentHTML('afterbegin','<div class="handoff" id="handoffMsg">Continue here: click <u>'+esc(it.label||'the highlighted button')+'</u>. (File and folder windows only work in the full window.)</div>');
  if(tgt){tgt.classList.add('hl-flash');setTimeout(function(){tgt.scrollIntoView({block:'center'})},60)}}
window.addEventListener('hashchange',function(){try{applyIntent()}catch(e){}});
// keep popup and window in step: if the other one saved newer data, load it
window.addEventListener('storage',function(e){if(e.key!==KEY||!e.newValue)return;try{var d=JSON.parse(e.newValue);if(d._savedAt&&(!S._savedAt||d._savedAt>S._savedAt)){var tb=S.tab,at=d._savedAt;d.tab=tb;d._savedAt=S._savedAt;if(JSON.stringify(d)===JSON.stringify(S)){S._savedAt=at;return}
  clearTimeout(saveT);S=Object.assign(blankState(),d);S._savedAt=at;ADOPTING=true;try{init()}finally{ADOPTING=false}setInd('All changes saved')}}catch(x){}});

/* ---------- donate ---------- */
function openDonate(){var a=$('donAction'),u=(DONATE_URL||'').trim();
  a.innerHTML=/^https:\/\//.test(u)?'<a class="b red" id="donGo" href="'+esc(u)+'" target="_blank" rel="noopener">Open donation page</a>':'<div class="dsoon" id="donSoon">Donation link coming soon</div>';
  $('donateModal').hidden=false;setTimeout(function(){$('donClose').focus()},0)}
function closeDonate(){$('donateModal').hidden=true;$('donateBtn').focus()}
$('donateBtn').onclick=openDonate;$('donClose').onclick=closeDonate;
$('donateModal').addEventListener('click',function(e){if(e.target===this)closeDonate()});
document.addEventListener('keydown',function(e){if(e.key==='Escape'&&!$('donateModal').hidden)closeDonate()});

/* ---------- Claims Status (VA.gov claim tracker) ---------- */
var PHASES=[['CLAIM_RECEIVED','Claim received'],['UNDER_REVIEW','Initial review'],['GATHERING_OF_EVIDENCE','Evidence gathering'],['REVIEW_OF_EVIDENCE','Evidence review'],['PREPARATION_FOR_DECISION','Rating'],['PENDING_DECISION_APPROVAL','Preparing decision letter'],['PREPARATION_FOR_NOTIFICATION','Final review'],['COMPLETE','Claim decided']];
function phaseNum(pt,status){pt=String(pt||'').toUpperCase().replace(/[\s-]/g,'_');for(var i=0;i<PHASES.length;i++)if(PHASES[i][0]===pt)return i+1;
  var s=String(status||'').toUpperCase();if(/COMPLETE|CLOSED/.test(s))return 8;if(/PREPARATION_FOR_NOTIFICATION/.test(s))return 7;if(/CLAIM_RECEIVED/.test(s))return 1;if(/INITIAL_REVIEW|UNDER_REVIEW/.test(s))return 2;if(/EVIDENCE_GATHERING/.test(s))return 3;return 0}
function phaseName(n){return n?PHASES[n-1][1]:'Unknown phase'}
function isOpenClaim(c){return !c.closed&&!/^(COMPLETE|CLOSED|CANCELED|CANCELLED)/i.test(c.status||'')&&phaseNum(c.phaseType,c.status)!==8}
function dshort(s){var d=isoDate(String(s||''));if(!d)return '';var x=new Date(d+'T12:00:00');return isNaN(x)?d:x.toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric'})}
var CS_VIEW=null; // claim id being viewed
function csDetail(id){S.claimDetail=S.claimDetail||{};return S.claimDetail[id]}
function canPullClaims(){return IS_EXT||EXT_BRIDGE}
function renderStatus(){var box=$('csBody');if(!box)return;var L=(S.vaClaims&&S.vaClaims.list)||[];
  $('csLast').textContent=S.vaClaims&&S.vaClaims.at?'Claims list from VA.gov: '+fmtWhen(S.vaClaims.at):'No VA.gov claims yet';
  if(CS_VIEW){renderClaimDetail(CS_VIEW);return}
  if(!L.length){box.innerHTML='<div class="card"><p><b>No claims from VA.gov yet.</b> '+(IS_EXT?'Click <b>Pull from VA.gov</b> above (sign in at VA.gov first).':'Install the free <b>VA to Z Sync</b> extension and pull your VA.gov data (Tools → Sync VA Data). Or import a VA data file there.')+'</p><button class="b alt" data-go="tool-sync">Go to Sync VA Data</button></div>';return}
  var open=L.filter(isOpenClaim),closed=L.filter(function(c){return !isOpenClaim(c)});
  var card=function(c){var d=csDetail(c.id),a=d&&d.data&&d.data.attributes||{},pd=a.claimPhaseDates||{},n=phaseNum(pd.latestPhaseType||c.phaseType,a.status||c.status),tj=a.tempJurisdiction;
    var st=stepInfo(c,n);
    return '<div class="cscard"><button type="button" class="cshead" data-cs="'+esc(c.id)+'" aria-label="Open full details for '+esc(c.type||'VA claim')+' number '+esc(c.id)+'"><div class="cstop"><b>'+esc(c.type||'VA claim')+'</b><span class="muted">#'+esc(c.id)+'</span></div>'+
    '<div class="muted">Filed '+esc(dshort(c.date)||'unknown')+(c.phaseChangeDate||pd.phaseChangeDate?' · Last changed '+esc(dshort(pd.phaseChangeDate||c.phaseChangeDate)):'')+'</div></button>'+
    stepBar(c.id,st)+
    '<div class="csph">'+(st.cur?'Step '+st.cur+' of '+st.total+': <b>'+esc(st.labels[st.cur-1])+'</b>':'Step unknown')+(pd.currentPhaseBack?' <span class="csbad">Moved back</span>':'')+(tj?' <span class="cstj">Temp jurisdiction: '+esc(tj)+'</span>':'')+'</div>'+
    '<div class="csfoot"><span class="muted csupd">'+(d?'Details updated '+esc(fmtWhen(d.fetchedAt)):'Tap the steps to learn what each one means')+'</span><button type="button" class="linkbtn" data-cs="'+esc(c.id)+'">Full details ›</button></div></div>'};
  box.innerHTML='<h3>Open claims ('+open.length+')</h3>'+(open.length?'<div class="csgrid">'+open.map(card).join('')+'</div>':'<p class="muted">No open claims right now.</p>')+
    '<details class="card" id="csClosed"><summary><b>Closed claims ('+closed.length+')</b></summary>'+(closed.length?closed.map(function(c){return '<div class="csrow"><button type="button" class="linkbtn" data-cs="'+esc(c.id)+'">'+esc(c.type||'VA claim')+' #'+esc(c.id)+'</button> <span class="muted">filed '+esc(dshort(c.date))+(c.closed?', closed '+esc(dshort(c.closed)):'')+'</span></div>'}).join(''):'<p class="muted">None.</p>')+'</details>'}
function claimSnapshot(id,res){S.claimDetail=S.claimDetail||{};var prev=S.claimDetail[id],a=res.data.attributes||{},pd=a.claimPhaseDates||{};
  var snap={at:res.fetchedAt||new Date().toISOString(),phase:phaseNum(pd.latestPhaseType,a.status),phaseType:pd.latestPhaseType||'',phaseChangeDate:pd.phaseChangeDate||'',back:!!pd.currentPhaseBack,tempJ:a.tempJurisdiction||'',jur:a.jurisdiction||'',status:a.status||''};
  var hist=(prev&&prev.history)||[],last=hist[hist.length-1];
  if(!last||last.phase!==snap.phase||last.tempJ!==snap.tempJ||last.jur!==snap.jur||last.back!==snap.back||last.phaseChangeDate!==snap.phaseChangeDate){
    snap.events=[];if(last){if(snap.phase<last.phase)snap.events.push('Phase moved BACK from step '+last.phase+' to step '+snap.phase);else if(snap.phase!==last.phase)snap.events.push('Phase changed from step '+last.phase+' to step '+snap.phase);
      if(snap.tempJ!==last.tempJ)snap.events.push(snap.tempJ?'Temporary jurisdiction set: '+snap.tempJ+(last.tempJ?' (was '+last.tempJ+')':''):'Temporary jurisdiction ended (was '+last.tempJ+')');
      if(snap.jur!==last.jur)snap.events.push('Jurisdiction changed: '+(last.jur||'none')+' → '+(snap.jur||'none'))}
    else{snap.events.push('First seen in VA to Z: step '+snap.phase+(snap.tempJ?', temporary jurisdiction '+snap.tempJ:''))}
    if(snap.back&&!(last&&last.back))snap.events.push('VA marks this claim as moved back a phase (currentPhaseBack)');
    hist=hist.concat([snap]).slice(-200)}
  S.claimDetail[id]={data:res.data,fetchedAt:res.fetchedAt||new Date().toISOString(),history:hist};saveNow()}
var CS_PENDING={};
function fetchClaim(id){if(!canPullClaims()){$('csMsg').innerHTML='<div class="warn">Getting full claim details needs the <b>VA to Z Sync</b> extension (desktop Chrome or Edge). See Tools → Sync VA Data to install it, or use the all-in-one VA to Z extension.</div>';return}
  $('csMsg').innerHTML='<p class="muted">Reading claim #'+esc(id)+' from VA.gov…</p>';
  var done=function(r){delete CS_PENDING[id];if(!r||!r.ok){$('csMsg').innerHTML='<span class="err">'+(r&&r.error==='not-logged-in'?'You don\'t seem to be signed in to VA.gov. Sign in there, then press Refresh.':'Could not read this claim'+(r&&r.error?' ('+esc(r.error)+')':'')+'.')+'</span>';return}
    try{var a=r.data&&r.data.attributes;if(!a||typeof a!=='object')throw 0;claimSnapshot(id,r);$('csMsg').innerHTML='<div class="okbox">✓ Claim details updated.</div>'}catch(e){$('csMsg').innerHTML='<span class="err">VA.gov sent something unexpected.</span>';return}
    if(CS_VIEW===id)renderClaimDetail(id);else renderStatus()};
  CS_PENDING[id]=done;
  if(IS_EXT)chrome.runtime.sendMessage({type:'VATOZ_PULL_CLAIM',id:id}).then(done,function(e){done({ok:false,error:e.message})});
  else window.postMessage({type:'VATOZ_CLAIM_REQUEST',id:id},'*')}
function fl(v){return v===true?'<span class="yes">Yes</span>':v===false?'No':'<span class="muted">Not shown</span>'}
function renderClaimDetail(id){var box=$('csBody'),c=((S.vaClaims&&S.vaClaims.list)||[]).filter(function(x){return x.id===id})[0]||{id:id},d=csDetail(id);
  var h='<button type="button" class="b alt sm" id="csBack">← All claims</button> <button type="button" class="b sm" id="csRefresh" data-id="'+esc(id)+'">Refresh from VA.gov</button>'+
    '<div class="card"><h2 style="margin:0">'+esc(c.type||'VA claim')+' <span class="muted">#'+esc(id)+'</span></h2><p class="muted" id="csUpd">'+(d?'Last updated: '+esc(fmtWhen(d.fetchedAt)):'Not loaded yet.')+'</p>';
  if(!d){box.innerHTML=h+'<p>Full details haven\'t been loaded for this claim.</p></div>';if(canPullClaims()&&!CS_PENDING[id])fetchClaim(id);return}
  var a=d.data.attributes||{},pd=a.claimPhaseDates||{},pp=pd.previousPhases||{},n=phaseNum(pd.latestPhaseType,a.status);
  h+='<div class="csfacts"><div><span>Filed</span><b>'+esc(dshort(a.claimDate||c.date)||'—')+'</b></div><div><span>Status</span><b>'+esc(a.status||c.status||'—')+'</b></div><div><span>Current phase</span><b>Step '+(n||'?')+' of 8 · '+esc(phaseName(n))+'</b></div><div><span>Phase changed</span><b>'+esc(dshort(pd.phaseChangeDate)||'—')+'</b></div>'+
    '<div><span>Estimated decision</span><b>'+(a.minEstClaimDate||a.maxEstClaimDate?esc(dshort(a.minEstClaimDate)||'?')+' – '+esc(dshort(a.maxEstClaimDate)||'?'):'Not provided')+'</b></div><div><span>Closed</span><b>'+esc(dshort(a.closeDate)||'—')+'</b></div>'+
    '<div><span>Claim type code</span><b>'+esc(a.claimTypeCode||'—')+'</b></div><div><span>End product code</span><b>'+esc(a.endProductCode||a.baseEndProductCode||'—')+'</b></div></div>';
  if(pd.currentPhaseBack||pd.everPhaseBack)h+='<div class="csalert">⚠ '+(pd.currentPhaseBack?'This claim has <b>moved back</b> to an earlier phase.':'This claim <b>moved back</b> a phase at some point.')+' That often means VA needs more evidence or an exam. Check tracked items below.</div>';
  h+='<div class="csjur'+(a.tempJurisdiction?' on':'')+'"><div><span>Station of jurisdiction</span><b>'+esc(a.jurisdiction||'—')+'</b></div><div><span>Temporary jurisdiction</span><b>'+esc(a.tempJurisdiction||'None')+'</b></div>'+(a.tempJurisdiction?'<p>Temporary jurisdiction means the claim was sent to a regional office to be worked on (often a rater or reviewer). "National Work Queue" means it\'s waiting to be assigned.</p>':'')+'</div></div>';
  h+='<div class="card"><h3>Phase timeline</h3><ol class="cstl">'+PHASES.map(function(p,i){var k=i+1,dt=pp['phase'+k+'CompleteDate']||pp['phase'+k+'_complete_date'];return '<li class="'+(k<n?'done':k===n?'cur':'')+'"><b>Step '+k+': '+esc(p[1])+'</b>'+(dt?' <span class="muted">completed '+esc(dshort(dt))+'</span>':k===n?' <span class="muted">current'+(pd.phaseChangeDate?' since '+esc(dshort(pd.phaseChangeDate)):'')+'</span>':'')+'</li>'}).join('')+'</ol></div>';
  var hist=d.history||[];
  h+='<div class="card"><h3>Change history (seen by VA to Z)</h3><p class="muted">VA.gov only shows the current phase and jurisdiction, so VA to Z records changes each time you refresh.</p>'+(hist.length?'<table class="cstab"><tr><th>Seen</th><th>Step</th><th>Temp jurisdiction</th><th>What changed</th></tr>'+hist.slice().reverse().map(function(s){var back=(s.events||[]).some(function(e){return /BACK|moved back/.test(e)}),tj=(s.events||[]).some(function(e){return /Temporary jurisdiction/.test(e)});return '<tr class="'+(back?'rback':tj?'rtj':'')+'"><td>'+esc(fmtWhen(s.at))+'</td><td>'+s.phase+'</td><td>'+esc(s.tempJ||'—')+'</td><td>'+esc((s.events||[]).join('; '))+'</td></tr>'}).join('')+'</table>':'<p>None yet.</p>')+'</div>';
  var ti=Array.isArray(a.trackedItems)?a.trackedItems:[],isOpen=function(t){return !t.closedDate&&!/ACCEPTED|NO_LONGER_REQUIRED|CLOSED/i.test(t.status||'')};
  var trow=function(t){return '<tr class="'+(t.overdue?'rback':'')+'"><td><b>'+esc(t.displayName||t.name||'Item')+'</b>'+(t.description?'<div class="muted">'+esc(String(t.description).replace(/<[^>]*>/g,' ')).slice(0,600)+'</div>':'')+'</td><td>'+esc(t.status||'')+'</td><td>'+esc(dshort(t.requestedDate))+'</td><td>'+esc(dshort(t.suspenseDate))+(t.overdue?' <span class="csbad">Overdue</span>':'')+'</td><td>'+esc(dshort(t.receivedDate||t.closedDate))+'</td></tr>'};
  var thd='<tr><th>Item</th><th>Status</th><th>Requested</th><th>Due</th><th>Received / closed</th></tr>';
  var to=ti.filter(isOpen),tc=ti.filter(function(t){return !isOpen(t)});
  h+='<div class="card"><h3>Tracked items / evidence requests ('+ti.length+')</h3>'+(to.length?'<h4>Open ('+to.length+')</h4><div class="tscroll"><table class="cstab">'+thd+to.map(trow).join('')+'</table></div>':'<p>No open items.</p>')+(tc.length?'<details><summary>Closed ('+tc.length+')</summary><div class="tscroll"><table class="cstab">'+thd+tc.map(trow).join('')+'</table></div></details>':'')+'</div>';
  var docs=Array.isArray(a.supportingDocuments)?a.supportingDocuments:[];
  h+='<div class="card"><h3>Documents on this claim ('+docs.length+')</h3>'+(docs.length?'<div class="tscroll"><table class="cstab"><tr><th>Type</th><th>File</th><th>Uploaded</th><th>Tracked item</th></tr>'+docs.map(function(x){return '<tr><td>'+esc(x.documentTypeLabel||'')+'</td><td>'+esc(x.originalFileName||'')+'</td><td>'+esc(dshort(x.uploadDate||x.uploadDateTime))+'</td><td>'+esc(x.trackedItemId||'')+'</td></tr>'}).join('')+'</table></div>':'<p class="muted">None listed.</p>')+'</div>';
  var ct=Array.isArray(a.contentions)?a.contentions:[];
  h+='<div class="card"><h3>Contentions (conditions claimed)</h3>'+(ct.length?'<ul>'+ct.map(function(x){return '<li>'+esc(x.name||x.text||JSON.stringify(x))+'</li>'}).join('')+'</ul>':'<p class="muted">None listed.</p>')+
    '<h3>Letters and flags</h3><div class="csfacts"><div><span>Decision letter sent</span><b>'+fl(a.decisionLetterSent)+'</b></div><div><span>Development letter sent</span><b>'+fl(a.developmentLetterSent)+'</b></div><div><span>5103 waiver submitted</span><b>'+fl(a.evidenceWaiverSubmitted5103)+'</b></div><div><span>Documents needed</span><b>'+fl(a.documentsNeeded)+'</b></div></div></div>';
  h+='<details class="card" id="csRaw"><summary><b>All data from VA.gov (nothing hidden)</b></summary><pre class="csraw">'+esc(JSON.stringify(d.data,null,2))+'</pre></details>';
  box.innerHTML=h}
document.addEventListener('click',function(e){var b=e.target.closest('[data-cs]');if(b){CS_VIEW=b.dataset.cs;renderStatus();window.scrollTo(0,0);if(!csDetail(CS_VIEW)&&!CS_PENDING[CS_VIEW])fetchClaim(CS_VIEW);return}
  if(e.target.id==='csBack'){CS_VIEW=null;$('csMsg').innerHTML='';renderStatus()}else if(e.target.id==='csRefresh')fetchClaim(e.target.dataset.id)
  else if(e.target.id==='csPull'&&$('extPull'))$('extPull').click()});
var EXT_BRIDGE=false;
window.addEventListener('message',function(e){if(e.source!==window||!e.data||e.data.source!=='vatoz-sync-ext')return;
  if(e.data.type==='VATOZ_EXT_READY'){EXT_BRIDGE=true}
  else if(e.data.type==='VATOZ_CLAIM_DATA'&&CS_PENDING[e.data.id]){var r=e.data.result;CS_PENDING[e.data.id](r&&typeof r==='object'?r:{ok:false,error:'bad reply'})}});

/* ---------- Total Rating panel ---------- */

// ---- Claim step bar + explainer (sources: research/claim-steps.md) ----
var VA_AVG={days:68.2,month:'September 2026',src:'VA.gov, "The VA claim process after you file your claim" (updated Oct 5, 2026)'};
var STEP8=['Claim received','Initial review','Evidence gathering','Evidence review','Rating','Preparing decision letter','Final review','Claim decided'];
var STEP5=['Claim received','Initial review','Evidence gathering, review, and decision','Preparation for notification','Complete'];
var BACK='Claims can move <b>back</b> to Evidence gathering if VA needs more evidence or you send new evidence. That is common and does not mean your claim was denied.';
var UNOFF='Unofficial estimate based on VA Claims Insider; VA does not publish per-step times.';
var EX8=[
 {what:'VA has your claim in its system. If you filed online, you saw an on-screen confirmation. If you mailed it, VA sends a letter about 1 week (plus mailing time) after it arrives.',todo:'Nothing yet. Keep a copy of what you sent.',wait:'Varies; often about 3–4 days.'},
 {what:'VA checks your claim for basic information it needs, like your name and Social Security number.',todo:'Nothing, unless VA contacts you about missing information. Answer quickly if it does.',wait:'Varies; often about 5–6 days.'},
 {what:'VA makes sure it has all the evidence it needs. It may ask you for evidence, schedule a claim exam (C&P exam), ask your private doctors for records, or pull your VA records. This is usually the longest step.',todo:'Watch for letters and tracked items asking for something. Go to every exam VA schedules. You can send evidence at any time.',wait:'Varies; often about 30–36 days, and sometimes several months (for example, while waiting on exams or records).',back:1},
 {what:'VA reviews all the evidence it has for your claim.',todo:'Usually nothing. If you send new evidence now, the claim goes back to Evidence gathering.',wait:'Varies; often about 9–11 days.',back:1},
 {what:'A rater decides your claim and sets your disability rating, using VA\'s rating schedule (38 CFR Part 4).',todo:'Wait. Sending new evidence now moves the claim back to Evidence gathering.',wait:'Varies; often about 8–10 days, and longer when there is a backlog of claims waiting for a rater.',back:1},
 {what:'VA is writing your decision letter. If you\'re eligible, it will show your rating, your monthly payment, and the date payments start.',todo:'Nothing. Watch your mail and the claim status tool.',wait:'Varies; often about 7–8 days.',back:1},
 {what:'A senior reviewer does a final check of your claim and the decision letter.',todo:'Nothing. Your decision is close.',wait:'Varies; often about 6–7 days.',back:1},
 {what:'VA has decided your claim. You can read and download your decision letter in VA\'s claim status tool. VA also mails a copy.',todo:'Read the whole letter. If you disagree, you have decision review options (generally within 1 year).',wait:'The mailed letter should arrive within 10 business days, but may take longer (VA).',official:1}];
var EX5=[{what:'VA received your claim but has not assigned it to a reviewer yet.',todo:'Nothing yet.',wait:'Varies; often a few days.'},
 {what:'VA assigned your claim to a reviewer, who decides if more information is needed from you.',todo:'Answer any VA requests quickly.',wait:'Varies; often about a week.'},
 {what:'VA is getting evidence (from you, your providers, government agencies, and others), reviewing it, and making a decision. Several kinds of work happen inside this one step, so claims often stay here the longest.',todo:'Watch for letters asking for something, go to any exam, and send requested evidence.',wait:'Varies; often about 2 months, and sometimes much longer.',back:1},
 {what:'VA has made a decision and is getting your decision letter ready to mail.',todo:'Nothing. Watch your mail.',wait:'Varies; often about a week.'},
 {what:'VA has sent you a decision letter by U.S. mail explaining the decision.',todo:'Read the whole letter. If you disagree, look at your decision review options.',wait:'Allow normal mailing time.'}];
function is8Step(c,a){var t=String((a&&(a.claimType||a.claimTypeBase||a.displayTitle))||c.type||'')+' '+String(c.typeCode||a&&a.claimTypeCode||'');
  if(!t.trim())return true;return /compensation|disab/i.test(t)}
function stepInfo(c,n){var d=csDetail(c.id),a=d&&d.data&&d.data.attributes||{};var e=is8Step(c,a);
  var cur=!n?0:e?n:(n<=2?n:n<=6?3:n===7?4:5);return {eight:e,total:e?8:5,labels:e?STEP8:STEP5,cur:cur,phase:n}}
function stepBar(id,st){var h='<div class="cssteps'+(st.eight?' s8':' s5')+'" role="list" aria-label="Claim steps. '+(st.cur?'Current step '+st.cur+' of '+st.total+': '+esc(st.labels[st.cur-1]):'Current step unknown')+'. Select a step to learn about it.">';
  for(var i=1;i<=st.total;i++){var cls=i<st.cur?'done':i===st.cur?'cur':'todo',state=i<st.cur?'done':i===st.cur?'current step':'not started';
    h+='<div role="listitem" class="cst '+cls+'">'+(i===st.cur?'<span class="cspt" aria-hidden="true">▼</span>':'')+'<button type="button" class="cstbtn" data-step="'+i+'" data-sclaim="'+esc(id)+'"'+(i===st.cur?' aria-current="step"':'')+' aria-label="Step '+i+' of '+st.total+': '+esc(st.labels[i-1])+' ('+state+'). Open explainer." aria-haspopup="dialog"><span class="cstn">'+(i<st.cur?'✓':i)+'</span><span class="cstl2">'+esc(st.labels[i-1])+'</span></button></div>'}
  return h+'</div>'}
var STEP_OPEN=null,STEP_RET=null;
function openStep(claimId,i){var L=(S.vaClaims&&S.vaClaims.list)||[],c=L.filter(function(x){return String(x.id)===String(claimId)})[0]||{id:claimId},d=csDetail(claimId),a=d&&d.data&&d.data.attributes||{},pd=a.claimPhaseDates||{};
  var st=stepInfo(c,phaseNum(pd.latestPhaseType||c.phaseType,a.status||c.status));i=Math.max(1,Math.min(st.total,i));STEP_OPEN={id:claimId,i:i,st:st};
  var ex=(st.eight?EX8:EX5)[i-1],when=i<st.cur?'Your claim has finished this step.':i===st.cur?'▼ Your claim is in this step now'+(pd.phaseChangeDate||c.phaseChangeDate?' (since '+esc(dshort(pd.phaseChangeDate||c.phaseChangeDate))+')':'')+'.':'Your claim has not reached this step yet.';
  $('stKicker').textContent='Step '+i+' of '+st.total+(st.eight?'':' (VA shows 5 steps for this type of claim)');$('stTitle').textContent=st.labels[i-1];
  $('stBody').innerHTML='<p class="stwhen'+(i===st.cur?' now':'')+'">'+when+'</p>'+
   '<h3>What happens</h3><p>'+ex.what+'</p><h3>What you should do</h3><p>'+ex.todo+'</p>'+
   '<h3>Typical wait</h3><p>'+ex.wait+'</p><p class="muted stsrc">'+(ex.official?'From VA.gov.':UNOFF)+' Every claim is different; this is not a guarantee.</p>'+
   (ex.back?'<div class="warn stback">'+BACK+'</div>':'')+
   '<div class="stavg"><b>VA national average:</b> '+VA_AVG.days+' days to complete disability-related claims ('+VA_AVG.month+'). <span class="muted">Source: '+esc(VA_AVG.src)+'.</span></div>'+
   '<p class="muted" style="font-size:.8rem">Step names match VA.gov\'s claim status tool. Not affiliated with VA.</p>';
  $('stPrev').disabled=i<=1;$('stNext').disabled=i>=st.total;
  if($('stepModal').hidden){STEP_RET=document.activeElement;$('stepModal').hidden=false}$('stTitle').focus()}
function closeStep(){if($('stepModal').hidden)return;$('stepModal').hidden=true;var r=STEP_RET;STEP_OPEN=null;STEP_RET=null;
  if(r&&document.body.contains(r))r.focus();else{var q=document.querySelector('.cstbtn[aria-current]');if(q)q.focus()}}
document.addEventListener('click',function(e){var b=e.target.closest('.cstbtn');if(b){e.preventDefault();e.stopPropagation();openStep(b.dataset.sclaim,+b.dataset.step)}},true);
$('stClose').onclick=closeStep;$('stPrev').onclick=function(){if(STEP_OPEN)openStep(STEP_OPEN.id,STEP_OPEN.i-1)};$('stNext').onclick=function(){if(STEP_OPEN)openStep(STEP_OPEN.id,STEP_OPEN.i+1)};
$('stepModal').addEventListener('click',function(e){if(e.target===this)closeStep()});
$('stepModal').addEventListener('keydown',function(e){if(e.key==='Escape'){e.preventDefault();closeStep();return}
  if(e.key==='Tab'){var f=[].slice.call(this.querySelectorAll('button:not([disabled]),a[href],[tabindex="-1"]#stTitle'));f=f.filter(function(x){return x.id!=='stTitle'});if(!f.length)return;var fst=f[0],lst=f[f.length-1];
    if(e.shiftKey&&(document.activeElement===fst||document.activeElement===$('stTitle'))){e.preventDefault();lst.focus()}else if(!e.shiftKey&&document.activeElement===lst){e.preventDefault();fst.focus()}}
  if((e.key==='ArrowRight'||e.key==='ArrowLeft')&&STEP_OPEN&&!/INPUT|TEXTAREA/.test(document.activeElement.tagName)){e.preventDefault();openStep(STEP_OPEN.id,STEP_OPEN.i+(e.key==='ArrowRight'?1:-1))}});
document.addEventListener('keydown',function(e){var b=e.target.closest&&e.target.closest('.cstbtn');if(!b||(e.key!=='ArrowRight'&&e.key!=='ArrowLeft'&&e.key!=='Home'&&e.key!=='End'))return;
  var all=[].slice.call(b.closest('.cssteps').querySelectorAll('.cstbtn')),k=all.indexOf(b);e.preventDefault();
  k=e.key==='Home'?0:e.key==='End'?all.length-1:Math.max(0,Math.min(all.length-1,k+(e.key==='ArrowRight'?1:-1)));all[k].focus()});
function openRatingPanel(){var v=S.vaData,b=$('rpBody'),h='';
  if(!v||!(v.conditions||[]).length&&(v.combined===null||v.combined===undefined)){
    var r=vaCombined(S.calc.entries);h='<p><b>No VA.gov ratings yet.</b> Sync your VA.gov data to see your service-connected conditions here.</p><p class="muted">The ring now shows your calculator result: '+r.rounded+'%.</p><button class="b red" id="rpSync">Sync VA Data</button> <button class="b alt" id="rpCalc">Open calculator</button>'}
  else{var sc=v.conditions.filter(function(c){return !/not service/i.test(c.decision||'')}),nsc=v.conditions.filter(function(c){return /not service/i.test(c.decision||'')});
    var st=function(x){return x===true?'Static':x===false?'Not static':'Unknown'};
    h='<div class="rptop"><div class="rpbig">'+(v.combined!==null&&v.combined!==undefined?esc(String(v.combined))+'%':'—')+'</div><div><b>Combined rating from VA.gov</b><div class="muted">Last synced: '+esc(S.vaSyncedAt?fmtWhen(S.vaSyncedAt):'—')+(v.pulledAt?' · pulled '+esc(fmtWhen(v.pulledAt)):'')+'</div></div></div>'+
      '<h3>Service-connected disabilities ('+sc.length+')</h3>'+(sc.length?'<div class="tscroll"><table class="cstab rptab"><tr><th>Condition</th><th>DC</th><th>%</th><th>Effective</th><th>Static?</th></tr>'+sc.map(function(c){return '<tr><td>'+esc(c.name||'')+'</td><td>'+esc(c.dc||'')+'</td><td><b>'+(c.percent===null||c.percent===undefined?'—':esc(String(c.percent))+'%')+'</b></td><td>'+esc(dshort(c.effective)||'—')+'</td><td>'+st(c.static)+'</td></tr>'}).join('')+'</table></div>':'<p class="muted">None listed.</p>')+
      '<h3>Not service connected ('+nsc.length+')</h3>'+(nsc.length?'<ul class="rpnsc">'+nsc.map(function(c){return '<li>'+esc(c.name||'Condition')+(c.dc?' (DC '+esc(c.dc)+')':'')+(c.effective?' — decided '+esc(dshort(c.effective)):'')+'</li>'}).join('')+'</ul>':'<p class="muted">None listed.</p>')+
      '<p><button class="b alt" id="rpCalc">Open calculator</button> <button class="b alt" id="rpSync">Sync again</button></p>'}
  b.innerHTML=h;$('ratingModal').hidden=false;setTimeout(function(){$('rpClose').focus()},0)}
function closeRatingPanel(){$('ratingModal').hidden=true}
document.addEventListener('click',function(e){var id=e.target.id;if(id==='hdrRing'||e.target.closest&&e.target.closest('#hdrRing')){openRatingPanel();return}
  if(id==='rpClose'||e.target===$('ratingModal'))closeRatingPanel();else if(id==='rpCalc'){closeRatingPanel();goTool('tool-calc')}else if(id==='rpSync'){closeRatingPanel();goTool('tool-sync')}});
document.addEventListener('keydown',function(e){if(e.key==='Escape'&&$('ratingModal')&&!$('ratingModal').hidden)closeRatingPanel()});

/* ---------- lookup ---------- */
var COMMON=[['6260','Tinnitus'],['6100','Hearing loss'],['9411','PTSD'],['9434','Depression'],['9400','Anxiety'],['8100','Migraines'],['5237','Back/neck strain'],['5242','Spine arthritis/DDD'],['5243','Disc (IVDS)'],['5260','Knee flexion'],['5261','Knee extension'],['5257','Knee instability'],['5201','Shoulder'],['8520','Sciatic (leg) nerve'],['8515','Median nerve (wrist)'],['6847','Sleep apnea'],['6522','Allergic rhinitis'],['6602','Asthma'],['7101','Hypertension'],['7346','Hiatal hernia/GERD'],['7319','IBS'],['7913','Diabetes'],['5276','Flat feet'],['5271','Ankle'],['5252','Hip flexion'],['7806','Dermatitis/eczema'],['7522','Erectile dysfunction'],['8045','TBI']];
var ABR=[['6260','Tinnitus (ringing in the ears)'],['5260','Knee: limited bending (flexion)'],['8520','Sciatic nerve (leg nerve, sciatica)'],['5237','Back or neck strain'],['9411','PTSD'],['6100','Hearing loss'],['5201','Shoulder/arm: limited motion'],['7802','Scars, burns (2nd degree)'],['8100','Migraine headaches'],['5271','Ankle: limited motion']];
$('common').innerHTML=ABR.filter(function(c){return BYDC[c[0]]}).map(function(c,i){return '<button class="cc" data-cc="'+c[0]+'"><span class="rk">#'+(i+1)+'</span><span>'+esc(c[1])+'<small>DC '+c[0]+(c[0]==='7802'?' (or 7801 if deep)':'')+'</small></span></button>'}).join('');
$('common').addEventListener('click',function(e){var b=e.target.closest('[data-cc]');if(!b)return;$('q').value=b.dataset.cc;doSearch();pick(b.dataset.cc);if(window.innerWidth<760)$('detail').scrollIntoView({behavior:'smooth',block:'start'})});
var hits=[],shown=0;
var SYN={ptsd:'posttraumatic',back:'spine lumbosacral',neck:'cervical',gerd:'reflux hiatal',ed:'erectile',tbi:'traumatic brain',ibs:'irritable',depression:'depressive',apnea:'sleep apnea',sciatica:'sciatic',carpal:'median nerve',flatfoot:'flatfoot',ringing:'tinnitus'};
function srch(e){return (e._s||(e._s=(e.c+' '+e.n+' '+e.h+' '+e.t+' '+e.x.join(' ')).toLowerCase()))}
function doSearch(){
  var q=$('q').value.trim().toLowerCase();
  if(!q){hits=ABR.map(function(c){return BYDC[c[0]]}).filter(Boolean);}
  else{var terms=q.split(/\s+/).map(function(t){return SYN[t]||t});
    hits=CFR.map(function(e){var s=srch(e),nm=(e.c+' '+e.n).toLowerCase(),sc=0;
      for(var i=0;i<terms.length;i++){var alt=terms[i].split(' '),m=false;for(var j=0;j<alt.length;j++){if(nm.indexOf(alt[j])>=0){sc+=10;m=true}else if(s.indexOf(alt[j])>=0){sc+=1;m=true}}if(!m)return null}
      if(e.c===q)sc+=100;return [sc,e]}).filter(Boolean).sort(function(a,b){return b[0]-a[0]}).map(function(x){return x[1]});}
  shown=0;$('results').innerHTML='';$('qCount').textContent=q?hits.length+' match(es) out of '+CFR.length+' diagnostic codes.':'Showing Common Claims. '+CFR.length+' diagnostic codes available—type to search all.';
  showMore();
}
function regHTML(e){
  var h='<div class="muted">'+esc(e.h)+(e.t?' — '+esc(e.t):'')+(e.k?' <span class="pill">Columns: '+esc(e.k)+'</span>':'')+'</div>';
  h+='<div><b>'+esc(e.c+' '+e.n)+'</b></div>';
  function ln(l){var m=l.match(/^(.*) — ([\d ]+)$/);return m?'<div><span class="pct">'+esc(m[2])+'%</span>'+esc(m[1])+'</div>':'<div>'+esc(l)+'</div>'}
  h+=e.x.map(ln).join('');
  if(e.f){h+='<div style="margin-top:8px"><b>Applies to this code: '+esc(e.f[0])+'</b></div>'+e.f[1].map(ln).join('')}
  if(!e.x.length&&!e.f)h+='<div class="muted">No separate criteria listed under this code. It is rated by analogy or under another code/formula in '+esc(e.h)+'. See the full section on eCFR.</div>';
  return h;
}
function regText(e){var t=e.h+(e.t?' — '+e.t:'')+(e.k?' (columns: '+e.k+')':'')+'\nDC '+e.c+' '+e.n+'\n'+e.x.join('\n');if(e.f)t+='\n\n'+e.f[0]+':\n'+e.f[1].join('\n');return t}
function systemOf(e){var s=e.s;return s==='4.71a'?'musculoskeletal':s==='4.73'?'muscle':s.indexOf('4.79')===0||s==='4.84a'?'eye':s==='4.85'||s==='4.87'?'ear':s==='4.88b'?'infectious':s==='4.97'?'respiratory':s==='4.104'?'cardio':s==='4.114'?'digestive':s==='4.115b'?'genitourinary':s==='4.116'?'gyn':s==='4.117'?'blood':s==='4.118'?'skin':s==='4.119'?'endocrine':s==='4.124a'?'neuro':s==='4.130'?'mental':s==='4.150'?'dental':'other'}
var HOW={musculoskeletal:'Ask your doctor or the VA exam to measure range of motion with a goniometer, including pain on motion, repeated use, and flare-ups. Describe in your statement what you can\'t do on bad days.',ear:'Get a hearing test (audiogram) by a licensed audiologist. VA uses the Maryland CNC speech test plus puretone results. Tie it to noise exposure from your job (MOS/rating) in service.',mental:'You need a mental health diagnosis. For PTSD, describe the stressor (what happened, where, when, unit). Show how symptoms affect work, family, and social life.',neuro:'For nerve conditions, EMG/nerve conduction studies help. For migraines, keep a headache log showing how often attacks make you stop and lie down (prostrating).',respiratory:'Get the right test: a sleep study for sleep apnea, or pulmonary function tests (PFTs) for lung conditions. Keep proof of CPAP or inhaler prescriptions.',cardio:'Gather blood pressure readings over time and any heart tests (echo, stress test, METs).',digestive:'Gather records of symptoms, treatments, and any scopes or imaging. A symptom diary helps.',skin:'Take dated photos during flare-ups and note how much of your body is affected and what treatments you use.',endocrine:'Gather lab results and medication records showing how the condition is controlled.',eye:'Get an eye exam showing visual acuity and visual fields.',genitourinary:'Gather urology records, test results, and treatment history.'};
function howHTML(e){var sys=systemOf(e);return '<h3>How to claim this (plain language)</h3><p>To win service connection, VA generally needs three things:</p><ol><li><b>A current diagnosis</b> from a doctor (VA or private).</li><li><b>Something in service</b>: an injury, event, exposure, or symptoms (service records, treatment records, or statements).</li><li><b>A link ("nexus")</b>: a medical opinion that it is "at least as likely as not" (50% or more) caused or made worse by service—or by another service-connected condition (secondary).</li></ol>'+(HOW[sys]?'<p><b>Tip for this condition:</b> '+esc(HOW[sys])+'</p>':'')+'<p><b>Forms:</b> New claim: VA Form 21-526EZ. Denied before? File a Supplemental Claim, VA Form 21-0995, with new and relevant evidence. Your own or a buddy\'s statement: VA Form 21-10210 (Lay/Witness Statement). Your doctor can fill out a Disability Benefits Questionnaire (DBQ) for this condition. Private records: VA Forms 21-4142 and 21-4142a.</p><p class="muted">Rating levels come from the official text above. The examiner\'s findings decide which level fits.</p>'}
var selDC=null;
function resHTML(e){return '<button class="res'+(e.c===selDC?' sel':'')+'" role="option" aria-selected="'+(e.c===selDC)+'" data-pick="'+esc(e.c)+'"><span class="dc">'+esc(e.c)+'</span><span>'+esc(e.n)+'</span></button>'}
function pick(dc){var e=BYDC[dc];if(!e)return;selDC=dc;document.querySelectorAll('.cc').forEach(function(b){b.classList.toggle('sel',b.dataset.cc===dc)});document.querySelectorAll('.res').forEach(function(b){var on=b.dataset.pick===dc;b.classList.toggle('sel',on);b.setAttribute('aria-selected',on)});
  $('detail').innerHTML='<h3 style="margin-top:14px"><span class="dc">'+esc(e.c)+'</span> '+esc(e.n)+'</h3><div class="reg">'+regHTML(e)+'</div><div class="howto">'+howHTML(e)+'<a class="muted" href="https://www.ecfr.gov/current/title-38/section-'+esc(e.s)+'" target="_blank" rel="noopener">Read § '+esc(e.s)+' on eCFR</a></div>';
  $('selInfo').innerHTML='Chosen: <b>'+esc(e.c+' '+e.n)+'</b>';$('fileBtn').disabled=false;$('fileBtn').textContent="Let's File It: "+e.c;}
$('fileBtn').onclick=function(){if(selDC)fileIt(selDC)};
function condHTML(e){return '<details class="cond"><summary><span class="dc">'+esc(e.c)+'</span><span>'+esc(e.n)+'</span></summary><div class="reg">'+regHTML(e)+'</div><div class="howto">'+howHTML(e)+'<button class="b" data-file="'+esc(e.c)+'">Let\'s File It</button> <a class="muted" href="https://www.ecfr.gov/current/title-38/section-'+esc(e.s)+'" target="_blank" rel="noopener">Read § '+esc(e.s)+' on eCFR</a></div></details>'}
function showMore(){var n=hits.slice(shown,shown+40);shown+=n.length;$('results').insertAdjacentHTML('beforeend',n.map(resHTML).join(''));$('more').style.display=shown<hits.length?'':'none'}
$('more').onclick=showMore;
var qT;$('q').addEventListener('input',function(){clearTimeout(qT);qT=setTimeout(doSearch,200)});
$('results').addEventListener('click',function(e){var b=e.target.closest('[data-pick]');if(b){pick(b.dataset.pick);if(window.innerWidth<760)$('detail').scrollIntoView({behavior:'smooth',block:'start'})}});

/* ---------- claims ---------- */
function checklistFor(e){
  var sys=systemOf(e),n=(e.n||'').toLowerCase(),L=[
  'Current diagnosis from a doctor (VA or private medical records)',
  'Service treatment records (STRs) showing the injury, event, or symptoms in service',
  'Service personnel records / DD-214 (job, deployments, duty history)',
  'Nexus opinion: doctor letter saying it is "at least as likely as not" related to service (or to a service-connected condition)',
  'Your personal statement (VA Form 21-10210 or 21-4138): when it started, what happened, how it affects you now',
  'Buddy/family statement(s) (VA Form 21-10210)',
  'Disability Benefits Questionnaire (DBQ) for this condition, filled out by your doctor (optional but helpful)',
  'Private records release if needed (VA Forms 21-4142 and 21-4142a)',
  'VA Form 21-526EZ (new claim), or 21-0995 Supplemental Claim if denied before'];
  var X={musculoskeletal:['Range-of-motion measurements (including pain, repeated use, flare-ups)','X-ray or MRI results','Notes on flare-ups: how often, how long, what you can\'t do'],
  ear:['Audiogram with Maryland CNC speech test and puretone thresholds','Proof of noise exposure (MOS/rating, weapons, aircraft, engines)'],
  mental:['Mental health treatment records (therapy, medications)','Notes on how symptoms affect work and relationships'],
  neuro:['Neurology records','EMG / nerve conduction study (for nerve conditions)'],
  respiratory:['Pulmonary function tests (PFT) or chest imaging'],cardio:['Blood pressure log or readings over time','Heart test results (EKG, echo, stress test/METs)'],
  digestive:['GI records, scope or imaging results','Symptom diary'],skin:['Dated photos of flare-ups','List of treatments (creams, pills, how often)'],
  endocrine:['Lab results (e.g., A1C)','Medication and diet/activity restriction records'],eye:['Eye exam: visual acuity and visual field results'],genitourinary:['Urology records and test results']}[sys]||[];
  L=L.concat(X);
  if(/ptsd|posttraumatic/.test(n)||e.c==='9411')L.push('Stressor details (VA Form 21-0781): what happened, date range, location, unit');
  if(/sleep apnea/.test(n))L.push('Sleep study (polysomnography) confirming the diagnosis','CPAP/breathing device prescription');
  if(/migraine/.test(n))L.push('Headache log: dates, how long, whether you had to stop and lie down');
  if(/tinnitus/.test(n))L.push('Statement describing when the ringing started and noise exposure');
  if(e.s==='4.88b'||/agent orange|herbicide|burn pit/.test(n))L.push('Exposure info (deployment locations/dates); check PACT Act presumptives on va.gov');
  return L.map(function(t){return {t:t,d:false}});
}
function fileIt(dc){
  var e=BYDC[dc];if(!e)return;
  var id='c'+Date.now().toString(36)+Math.random().toString(36).slice(2,6);
  S.claims[id]={id:id,dc:dc,name:e.n,status:'Gathering evidence',created:new Date().toISOString(),cdocs:[],notes:'',evidence:'',chat:[],prevDenied:false};
  S.order.unshift(id);S.current=id;saveNow();tab('claims');
}
var STAT=['Gathering evidence','Ready to file','Filed','Exam scheduled','Decision received','Appeal / Supplemental','Granted','Closed'];
function renderClaims(){migClaims();
  var L=$('claimList');
  L.innerHTML=S.order.length?S.order.map(function(id){var c=S.claims[id];if(!c)return '';var nd=(c.cdocs||[]).length;return '<button class="b '+(id===S.current?'':'alt')+'" data-cl="'+id+'"><b>'+esc(c.dc)+'</b> '+esc(c.name.slice(0,48))+'<br><small>'+esc(c.status)+' · '+nd+' doc'+(nd===1?'':'s')+'</small></button>'}).join(''):'<p class="muted">No claims yet.</p>';
  renderClaim();
}
$('claimList').addEventListener('click',function(e){var b=e.target.closest('[data-cl]');if(b){S.current=b.dataset.cl;save();renderClaims()}});
function renderClaim(){
  var c=S.claims[S.current],V=$('claimView');
  if(!c){V.innerHTML='<div class="card"><p>Pick a claim on the left, or go to <b>Conditions</b> and press <b>Let\'s File It</b> on a condition.</p></div>';return}
  var e=BYDC[c.dc];
  V.innerHTML='<div class="card"><h2><span class="dc">'+esc(c.dc)+'</span> '+esc(c.name)+'</h2>'+
  '<div class="row"><div><label for="cStat">Status</label><select id="cStat">'+STAT.map(function(s){return '<option'+(s===c.status?' selected':'')+'>'+s+'</option>'}).join('')+'</select></div><div><label for="cDen">Denied before?</label><select id="cDen"><option value="0">No / first time</option><option value="1"'+(c.prevDenied?' selected':'')+'>Yes (use 21-0995 Supplemental)</option></select></div></div>'+
  '<details style="margin-top:10px"><summary><b>Official rating text (38 CFR)</b></summary><div class="reg">'+(e?regHTML(e):'')+'</div></details></div>'+
  '<div class="card cdcard"><h3 id="cdAddH">➕ Add a document</h3><div id="cdDesc" class="cddesc" aria-live="polite">'+cdDescHTML(CDSHOW,c)+'</div><label for="cdSel">Add a document type VA recognizes</label><select id="cdSel" aria-describedby="cdHelp cdDesc">'+cdSelHTML(c)+'</select><p class="muted" id="cdHelp">Items at the top are required or recommended for this claim. "Required" is used only where VA says so. Medical record types (treatment records, STRs, DBQs, exams, medical opinions, test results) are not offered.</p>'+
  '<div id="cdConfirm" class="cdconfirm" role="group" aria-labelledby="cdQ" hidden><p id="cdQ"></p><button class="b sm" id="cdYes">Yes</button> <button class="b alt sm" id="cdNo">No</button></div><div id="cdMsg" class="muted" aria-live="polite"></div></div>'+
  '<div class="card cdlistcard" role="region" aria-labelledby="cdH"><div class="cdlhead"><h3 id="cdH">Claim Documents <span class="cdcount">('+c.cdocs.length+' added)</span></h3></div>'+
  '<ul id="cdList" class="cdlist" aria-labelledby="cdH">'+(c.cdocs.length?c.cdocs.map(function(x){return cdItemHTML(c,x)}).join(''):'<li class="cdempty"><span class="cdeico" aria-hidden="true">🗂️</span><p class="cdetxt">No documents added to this claim yet. Pick one in <b>Add a document</b> above. Required and recommended items are listed first.</p></li>')+'</ul></div>'+
  '<div class="card"><h3>My notes</h3><p class="muted">Timeline, how it affects work and daily life.</p><p class="nomedhint">Don\'t paste medical records or treatment details here.</p><textarea id="cNotes">'+esc(c.notes)+'</textarea>'+
  '<h3>Evidence log</h3><p class="muted">No uploads here. Write down what you have and where it is (e.g., "DD-214 – in my files", "Buddy statement from Sgt. Lee – requested 10/1").</p><p class="nomedhint">Don\'t paste medical records or treatment details here.</p><textarea id="cEvid">'+esc(c.evidence)+'</textarea></div>'+
  '<div class="card"><h3>AI claim helper</h3><p class="muted">Grok gets this condition\'s 38 CFR text, your notes, evidence log, and claim documents list. Uses your xAI key (billed by xAI). Double-check everything; AI can make mistakes. Your profile is sent only if you turn on AI access in the Profile tab.</p>'+
  '<div class="chips"><span class="chip" data-p="List the documents and evidence I still need for this claim, based on my notes and claim documents.">What docs do I need?</span><span class="chip" data-p="Help me draft my personal statement (VA Form 21-10210) using my notes. Ask me questions about anything missing.">Draft my statement</span><span class="chip" data-p="Draft a buddy statement template a fellow service member or family member could fill in for this condition.">Buddy statement</span><span class="chip" data-p="Draft a polite letter asking my doctor for a nexus opinion, including what the opinion should address and the at least as likely as not standard.">Nexus letter request</span><span class="chip" data-p="Explain in plain language which rating level might fit my symptoms based on the regulation text, and what the examiner will look for.">Which rating level?</span></div>'+
  '<div class="chat" id="chat">'+(c.chat.length?c.chat.map(function(m){return '<div class="msg '+m.role+'">'+esc(m.content)+'</div>'}).join(''):'<p class="muted">No messages yet.</p>')+'</div>'+
  '<textarea id="cMsg" style="min-height:70px;margin-top:8px" placeholder="Ask a question..."></textarea><button class="b" id="cSend">Send</button><button class="b alt sm" id="cClearChat">Clear chat</button><span id="cBusy" class="muted"></span></div>'+
  '<div class="card"><button class="b red sm" id="cDel">Delete this claim</button></div>'+auditCardHTML(c);
  var ch=$('chat');ch.scrollTop=ch.scrollHeight;
}
$('claimView').addEventListener('input',function(ev){var c=S.claims[S.current];if(!c)return;var t=ev.target;if(t.dataset.cdnote){var h=cdFind(S.current,t.dataset.cdnote),f=h&&cdFile(h.d);if(f){f.note=t.value;save()}return}if(t.id==='cdSel')return;
  if(t.id==='cNotes')c.notes=t.value;else if(t.id==='cEvid')c.evidence=t.value;else if(t.id==='cStat'){c.status=t.value;renderClaimsListOnly()}else if(t.id==='cDen')c.prevDenied=t.value==='1';
  save()});
var CDPEND='',CDSHOW='';
$('claimView').addEventListener('input',function(ev){if(ev.target.id==='cdSel'){CDSHOW=ev.target.value;$('cdDesc').innerHTML=cdDescHTML(CDSHOW,S.claims[S.current])}});
$('claimView').addEventListener('change',async function(ev){var t0=ev.target;if(t0.dataset&&t0.dataset.cdup){await cdUpload(t0);return}
  if(ev.target.id==='cdSel'){var g=vaDocBy(ev.target.value);CDPEND=g?g[0]:'';CDSHOW=ev.target.value;$('cdDesc').innerHTML=cdDescHTML(CDSHOW,S.claims[S.current]);$('cdMsg').textContent='';var bx=$('cdConfirm');if(!g){bx.hidden=true;return}$('cdQ').innerHTML='Add <b>'+esc(g[1])+'</b> to this claim?';bx.hidden=false;ev.target.blur();$('cdYes').focus();return}if(ev.target.dataset.ci!=null||ev.target.id==='cStat'||ev.target.id==='cDen')ev.target.dispatchEvent(new Event('input',{bubbles:true}))});
function renderClaimsListOnly(){var y=window.scrollY;var L=$('claimList');L.innerHTML=S.order.map(function(id){var c=S.claims[id];if(!c)return '';var nd=(c.cdocs||[]).length;return '<button class="b '+(id===S.current?'':'alt')+'" data-cl="'+id+'"><b>'+esc(c.dc)+'</b> '+esc(c.name.slice(0,48))+'<br><small>'+esc(c.status)+' · '+nd+' doc'+(nd===1?'':'s')+'</small></button>'}).join('');window.scrollTo(0,y)}
$('claimView').addEventListener('click',async function(ev){var c=S.claims[S.current];if(!c)return;var t=ev.target;
  if(t.id==='cdYes'&&CDPEND){var g=vaDocBy(CDPEND);CDPEND='';if(g){if(c.cdocs.some(function(y){return y.code===g[0]})){renderClaims();$('cdMsg').textContent=g[1]+' is already in this claim.';$('cdSel').focus();return}var nid=uid();c.cdocs.push({id:nid,code:g[0],type:g[1],cat:g[2],added:new Date().toISOString()});saveNow();renderClaims();renderDocs();var fn=CODEFORM[g[0]];$('cdMsg').textContent='Added '+g[1]+' to Claim Documents and Documents ('+catName(g[2])+').'+(fn?' A blank official VA Form '+fn+' is attached. Tap it to fill it out.':' See "How to get it" and upload your copy.');$('cdSel').focus()}return}
  if(t.id==='cdNo'){CDPEND='';$('cdSel').value='';$('cdConfirm').hidden=true;$('cdMsg').textContent='Not added.';$('cdSel').focus();return}
  var cb=t.closest&&t.closest('[data-cdopen],[data-cdfill],[data-cdhow],[data-cdblank],[data-cddl],[data-cdprint],[data-cdview],[data-cdren]');if(cb){await cdAction(c,cb);return}
  if(t.dataset.cdrm){c.cdocs=c.cdocs.filter(function(y){return y.id!==t.dataset.cdrm});saveNow();renderClaims();renderDocs();$('cdMsg').textContent='Removed.';var s2=$('cdSel');if(s2)s2.focus();return}
  else if(t.dataset.p){$('cMsg').value=t.dataset.p;sendChat()}
  else if(t.id==='cSend')sendChat();
  else if(t.id==='cClearChat'){if(confirm('Clear the chat history for this claim?')){c.chat=[];saveNow();renderClaim()}}
  else if(t.id==='cDel'){if(confirm('Delete this claim and its notes and chat? This cannot be undone (unless you have a backup).')){(S.docs||[]).forEach(function(x){if(x.claim===c.id)x.claim=''});delete S.claims[c.id];S.order=S.order.filter(function(x){return x!==c.id});S.current=S.order[0]||null;saveNow();renderClaims()}}
});

/* ---------- AI claim audit ---------- */
var AUDIT_BUSY=false;
function aiOn(){return !!(S.apiKey&&S.apiKey.trim())}
function auditCardHTML(c){var on=aiOn(),ready=!!c.auditReady,a=c.audit;
  return '<div class="card auditcard" id="auditCard"><h3>AI claim audit</h3>'+
  '<p class="muted">When your claim is filled out, an AI acting as an experienced VA rating specialist can review it and your document list and tell you what is strong, what is missing, and how to fix it.</p>'+
  '<p class="auditnote" id="auditNote">'+(on?'✓ AI is turned on in Setup.':'⚠ <b>AI must be turned on in Setup for this to work.</b> Add your xAI API key in Setup first.')+(on?'':' <button type="button" class="b alt sm" id="auditGoSetup">Go to AI setting</button>')+'</p>'+
  '<label class="chk"><input type="checkbox" id="auditReady"'+(ready?' checked':'')+'> I\'ve finished filling this out and want an AI audit</label>'+
  '<button type="button" class="b auditbtn" id="auditBtn"'+(on&&ready&&!AUDIT_BUSY?'':' disabled')+' aria-describedby="auditNote">'+(AUDIT_BUSY?'Auditing…':'Audit This Claim')+'</button>'+
  '<p class="muted auditpriv">Sent to xAI: this claim\'s condition, regulation text, notes, evidence log, claim documents list'+(S.docAI?', and your document names/notes':'')+'. Your profile is included only if AI access is on in Profile, and even then your name, SSN'+(ensureProfile().aiSSN?' (except: you allowed SSN)':'')+', VA file number, address, phone, email, and date of birth are removed.</p>'+
  '<div id="auditOut" aria-live="polite">'+(a&&a.text?auditPanel(a):'')+'</div></div>'}
function auditPanel(a){return '<div class="auditres" role="region" aria-label="AI audit result"><div class="auditbar"><b>Audit result</b><span class="muted"> · '+esc(fmtWhen(a.at))+(a.model?' · '+esc(a.model):'')+'</span><span class="sp"></span><button type="button" class="b alt sm" id="auditCopy">Copy</button><button type="button" class="b alt sm" id="auditToNotes">Save to claim notes</button></div>'+
  '<div class="audittxt">'+esc(a.text)+'</div><p class="muted" style="font-size:.8rem">AI-generated estimate. Not legal advice and not an official VA decision. Free help: an accredited Veterans Service Organization (VSO).</p></div>'}
var AUDIT_DROP={middle:1,last:1,suffix:1,otherNames:1,dob:1,pob:1,vaFile:1,phone:1,phone2:1,email:1,contactMethod:1,contactTime:1,mStreet:1,mApt:1,mCity:1,mState:1,mZip:1,mCountry:1,sameAddr:1,pStreet:1,pApt:1,pCity:1,pState:1,pZip:1,homelessDetail:1,serviceNum:1,spFirst:1,spLast:1,spDob:1,spSsn:1,marDate:1,marPlace:1,parents:1,claims:1,repName:1,repPhone:1,poaCode:1,first:1};
var AUDIT_DROP_LIST={children:'*'};
function scrubIds(t,keepSSN){t=String(t||'');if(!keepSSN)t=t.replace(/\b\d{3}[- ]?\d{2}[- ]?\d{4}\b/g,'[SSN removed]');
  return t.replace(/\b[\w.+-]+@[\w-]+\.[\w.]+\b/g,'[email removed]').replace(/\(?\b\d{3}\)?[-. ]\d{3}[-. ]\d{4}\b/g,'[phone removed]')}
function auditProfile(){var p=ensureProfile();if(!p.ai)return '(Profile not shared: AI access is off in the Profile tab.)';var out=[],keep=!!p.aiSSN;
  function fmt(v){return Array.isArray(v)?v.join(', '):String(v===true?'yes':v)}
  PSCHEMA.forEach(function(sec){var lines=[];
    sec.f.forEach(function(f){var k=f[0],v=p.f[k];if(AUDIT_DROP[k])return;if(k==='ssn'&&!keep)return;if(v===''||v==null||v===false||(Array.isArray(v)&&!v.length))return;lines.push(f[1]+': '+scrubIds(fmt(v),keep))});
    (sec.l||[]).forEach(function(L){var dl=AUDIT_DROP_LIST[L.k];if(dl==='*')return;p.l[L.k].forEach(function(it,i){var parts=[];L.f.forEach(function(f){var v=it[f[0]];if(dl&&dl[f[0]])return;if(f[0]==='ssn'&&!keep)return;if(v)parts.push(f[1]+': '+scrubIds(v,keep))});if(parts.length)lines.push(L.t+' #'+(i+1)+': '+parts.join('; '))})});
    if(lines.length)out.push('['+sec.t+']\n'+lines.join('\n'))});
  return out.length?out.join('\n\n'):'(Profile is empty.)'}
var AUDIT_SYS='You are an experienced VA Rating Veterans Service Representative (RVSR) auditing a veteran\'s disability compensation claim before it is filed. You have expert knowledge of 38 CFR Part 3 (adjudication: e.g., 3.102 benefit of the doubt, 3.159 duty to assist, 3.303 direct service connection, 3.304 and 3.304(f) PTSD, 3.306 aggravation of pre-service conditions, 3.307/3.309 and 3.320 presumptives including PACT Act toxic-exposure presumptives, 3.310 secondary service connection and aggravation, 3.12 character of discharge, 3.400 effective dates), 38 CFR Part 4 (VASRD rating schedule, including 4.1-4.31 general policy, 4.16 TDIU), the M21-1 Adjudication Procedures Manual, the Caluza elements (current diagnosis, in-service event/injury/disease/exposure, and a nexus between them), lay evidence and buddy statements (38 CFR 3.159(a)(2), Jandreau/Buchanan principles), DBQs, C&P exam preparation, effective dates, and TDIU, and the evidence needed for each criterion. Audit the claim workspace and document list below to make the claim as solid as possible.\n\nRules:\n- Plain language, short paragraphs, headings. Write for a veteran, not a lawyer.\n- Cite the regulation (e.g., 38 CFR 3.310) whenever you state a rule. Use the 38 CFR Part 4 text provided for this condition for rating criteria; if you rely on anything outside the provided text, say so. Never invent regulation text, rates, or case law.\n- Do not make up facts about the veteran; if something is unknown, say it is missing.\n- Benefits generally require a qualifying discharge (38 CFR 3.12): flag any condition that may relate only to an other-than-honorable or otherwise non-qualifying period of service; the claim must rely on the honorable period.\n- Never ask for or repeat a Social Security number.\n\nUse exactly these sections:\n1. Overall strength: Strong / Needs work / Weak, with a one-paragraph reason.\n2. Elements (each marked Present / Partial / Missing, with why): current diagnosis; in-service event, injury, or exposure; nexus (and presumptive, secondary 38 CFR 3.310, or aggravation 38 CFR 3.306 theories if they fit).\n3. Likely rating range: by diagnostic code and the VASRD criteria, clearly labeled as an ESTIMATE, not a decision.\n4. Missing evidence and exactly how to get it (which form, e.g., VA Form 21-4142/4142a, 21-10210, 21-0781, DBQ, nexus letter; who to ask; what it must say).\n5. Wording fixes for the veteran\'s statement and notes (quote the weak wording and give a better version, without inventing facts).\n6. Red flags: inconsistencies, gaps in treatment, timeline problems, discharge-character issues, effective-date issues.\n7. C&P exam tips for this condition.\n8. Next steps checklist (short, ordered).\nEnd with: "This is an AI review, not legal advice and not an official VA decision. For free help, contact an accredited Veterans Service Organization (VSO) representative."';
function auditUserMsg(c){var e=BYDC[c.dc],keep=!!ensureProfile().aiSSN;
  return 'Please audit this claim.\n\n=== Condition ===\nDC '+c.dc+' '+(c.name||'')+'\n\n=== 38 CFR Part 4 text for this condition ===\n'+(e?regText(e):'(not available)')+
  '\n\n=== Claim form (filled in by the veteran) ===\nStatus: '+c.status+'\nPreviously denied: '+(c.prevDenied?'yes (Supplemental Claim, VA Form 21-0995, needs new and relevant evidence)':'no')+
  '\nClaim documents:\n'+scrubIds(cdocLines(c),keep)+'\n\nNotes / statement draft:\n'+(scrubIds(c.notes,keep)||'(none)')+'\n\nEvidence log:\n'+(scrubIds(c.evidence,keep)||'(none)')+
  (S.docAI?scrubIds(docsForAI(c),keep):'\n\n(Document list not shared: the veteran has not allowed document names to be sent.)')+
  '\n\n=== Veteran profile (direct identifiers removed; SSN '+(keep?'allowed by the veteran':'withheld')+') ===\n'+auditProfile()}
async function runAudit(){var c=S.claims[S.current];if(!c||AUDIT_BUSY)return;var out=$('auditOut');
  if(!aiOn()){out.innerHTML='<p class="err">AI is off. Add your xAI API key in Setup, then try again.</p>';return}
  if(!c.auditReady)return;AUDIT_BUSY=true;$('auditBtn').disabled=true;$('auditBtn').textContent='Auditing…';out.innerHTML='<p class="muted">Auditing your claim. This can take a minute…</p>';
  try{var t=await callGrok([{role:'system',content:AUDIT_SYS},{role:'user',content:auditUserMsg(c)}]);if(!t||!String(t).trim())throw new Error('The AI returned an empty answer.');
    c.audit={at:new Date().toISOString(),text:String(t),model:S.model||'grok-4.7'};saveNow();AUDIT_BUSY=false;if(S.claims[S.current]===c){$('auditOut').innerHTML=auditPanel(c.audit)}auditBtnReset()}
  catch(e){AUDIT_BUSY=false;if(S.claims[S.current]===c){$('auditOut').innerHTML='<div class="err">Could not run the audit: '+esc(e.message)+'<br><span class="muted">Check your xAI key, model name, credits, and internet connection in Setup.</span></div>'+(c.audit?auditPanel(c.audit):'')}auditBtnReset()}}
function auditBtnReset(){var b=$('auditBtn'),c=S.claims[S.current];if(b&&c){b.textContent='Audit This Claim';b.disabled=!(aiOn()&&c.auditReady)}} // whichever claim is on screen now
$('claimView').addEventListener('change',function(ev){var t=ev.target;if(t.id!=='auditReady')return;var c=S.claims[S.current];if(!c)return;c.auditReady=t.checked;save();$('auditBtn').disabled=!(aiOn()&&t.checked)||AUDIT_BUSY});
$('claimView').addEventListener('click',function(ev){var t=ev.target.closest('button');if(!t)return;var c=S.claims[S.current];
  if(t.id==='auditBtn')runAudit();
  else if(t.id==='auditGoSetup'){tab('tools');var k=$('apikey');if(k){k.scrollIntoView({block:'center'});setTimeout(function(){k.focus()},50)}}
  else if(t.id==='auditCopy'&&c&&c.audit){var done=function(){t.textContent='Copied ✓';setTimeout(function(){t.textContent='Copy'},2000)};
    if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(c.audit.text).then(done,function(){fallbackCopy(c.audit.text);done()});else{fallbackCopy(c.audit.text);done()}}
  else if(t.id==='auditToNotes'&&c&&c.audit){c.notes=(c.notes?c.notes.replace(/\s+$/,'')+'\n\n':'')+'--- AI audit ('+new Date(c.audit.at).toLocaleString()+') ---\n'+c.audit.text;saveNow();var n=$('cNotes');if(n)n.value=c.notes;t.textContent='Saved to notes ✓'}});
function fallbackCopy(txt){var ta=document.createElement('textarea');ta.value=txt;ta.style.position='fixed';ta.style.left='-9999px';document.body.appendChild(ta);ta.select();try{document.execCommand('copy')}catch(e){}ta.remove()}
function sysPrompt(c){var e=BYDC[c.dc];return 'You are the AI claim helper inside the VA to Z app, a friendly helper for a U.S. military veteran preparing a VA disability compensation claim. Use plain language and short paragraphs. You are not a lawyer or VA employee; do not promise outcomes; suggest accredited VSOs for free help when useful. Never invent regulation text: rely on the 38 CFR text below, and say when something is outside it. Relevant forms: VA Form 21-526EZ (new claim), 21-0995 (Supplemental Claim with new and relevant evidence), 21-10210 (lay/witness statement), 21-4138 (statement in support), 21-0781 (PTSD stressor), 21-4142/4142a (private records), DBQs. Service connection generally needs: current diagnosis, in-service event/injury/exposure, and a nexus opinion (at least as likely as not). When drafting statements or letters, use the veteran\'s own details and leave [brackets] for missing facts; do not make up facts. Do not ask for SSN.\n\n=== 38 CFR Part 4 text for this condition ===\n'+(e?regText(e):'DC '+c.dc)+'\n\n=== Veteran\'s claim workspace ===\nStatus: '+c.status+'\nPreviously denied: '+(c.prevDenied?'yes':'no')+'\nClaim documents:\n'+cdocLines(c)+'\n\nNotes:\n'+(c.notes||'(none)')+'\n\nEvidence log:\n'+(c.evidence||'(none)')+docsForAI(c)+profileForAI()}
var busy=false;
async function sendChat(){var c=S.claims[S.current];if(!c||busy)return;var t=$('cMsg').value.trim();if(!t)return;
  c.chat.push({role:'user',content:t});saveNow();renderClaim();busy=true;$('cBusy').textContent=' Thinking...';$('cSend').disabled=true;
  try{var a=await callGrok([{role:'system',content:sysPrompt(c)}].concat(c.chat.slice(-30)));c.chat.push({role:'assistant',content:a})}
  catch(e){c.chat.push({role:'assistant',content:'⚠️ Could not reach Grok: '+e.message})}
  busy=false;saveNow();if(S.claims[S.current]===c)renderClaim();}
$('claimView').addEventListener('keydown',function(e){if(e.target.id==='cMsg'&&e.key==='Enter'&&(e.ctrlKey||e.metaKey)){e.preventDefault();sendChat()}});

/* ---------- backup ---------- */
function blankState(){return {apiKey:'',model:'grok-4.7',calc:{entries:[],deps:{spouse:0,aa:0,parents:0,kids:0,school:0},smc:{level:'',k:0}},claims:{},order:[],current:null,tab:'intro',docs:[],mirrorTrash:[]}}
function buildBackup(){return JSON.stringify({app:'VA to Z',version:1,exported:new Date().toISOString(),data:S},null,2)} // settings-only JSON (legacy format)
async function buildFullBackup(){ensureDocs();var files=[];for(var i=0;i<S.docs.length;i++){var d=S.docs[i],r=await readFile(d.id);files.push({id:d.id,hash:d.hash||await sha(r.buf),type:r.type,b64:await b64(r.buf)})}
  var dS=JSON.parse(JSON.stringify(S));delete dS.medPending;delete dS.provPending;var dataStr=JSON.stringify(dS),payload=JSON.stringify({app:'VA to Z',version:2,exported:new Date().toISOString(),dataHash:await sha(new TextEncoder().encode(dataStr)),data:dS,files:files});
  if(CAN_GZ){var g=await gzip(new TextEncoder().encode(payload),true);return {blob:new Blob([g],{type:'application/gzip'}),ext:'.vaz',type:'application/gzip',bytes:g.byteLength,raw:payload.length}}
  return {blob:new Blob([payload],{type:'application/json'}),ext:'.json',type:'application/json',bytes:payload.length,raw:payload.length}}
function showLastBackup(){setTimeout(toolSums,0);$('lastBackup').innerHTML=S.lastBackup?'Last backup saved: <b>'+esc(new Date(S.lastBackup).toLocaleString())+'</b>':'No backup saved yet on this device.'}
function backupDone(how){S.lastBackup=new Date().toISOString();saveNow();showLastBackup();renderRemind();$('expMsg').innerHTML='<div class="okbox">✓ Backup '+how+'.</div>'}
function plainDownload(name,blob,note){var a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;document.body.appendChild(a);a.click();setTimeout(function(){URL.revokeObjectURL(a.href);a.remove()},1500);
  backupDone('downloaded to your Downloads folder');if(note)$('expMsg').insertAdjacentHTML('beforeend','<p class="muted">'+esc(note)+'</p>')}
function isAbort(e){return e&&(e.name==='AbortError')}
$('exp').onclick=async function(){
  $('expMsg').innerHTML='<p class="muted">Preparing backup…</p>';var bk;try{bk=await buildFullBackup()}catch(e){$('expMsg').innerHTML='<span class="err">Could not build the backup: '+esc(e.message)+'</span>';return}
  $('expMsg').innerHTML='';var name='va-to-z-backup-'+new Date().toISOString().slice(0,10)+bk.ext,note='';
  try{if(navigator.canShare&&navigator.share&&typeof File==='function'){var types=[bk.type,'application/octet-stream','text/plain'],f=null;
      for(var i=0;i<types.length&&!f;i++){var tf=new File([bk.blob],name,{type:types[i]});if(navigator.canShare({files:[tf]}))f=tf}
      if(f){try{await navigator.share({files:[f],title:'VA to Z backup'});backupDone('shared/saved');return}
        catch(e){if(isAbort(e)){$('expMsg').innerHTML='<p class="muted">Backup canceled. Nothing was saved.</p>';return}note='Your browser could not open the share menu here ('+(e.name||'error')+'), so the backup was downloaded instead.'}}}}
  catch(e){note='Share menu not available here, so the backup was downloaded instead.'}
  if(window.showSaveFilePicker){try{var acc={};acc[bk.type]=[bk.ext];var h=await window.showSaveFilePicker({suggestedName:name,types:[{description:'VA to Z backup',accept:acc}]});var w=await h.createWritable();await w.write(bk.blob);await w.close();backupDone('saved as '+(h.name||name));return}
    catch(e){if(isAbort(e)){$('expMsg').innerHTML='<p class="muted">Backup canceled. Nothing was saved.</p>';return}note='Your browser blocked the "Save As" window on this page ('+(e.name||'error')+'), so the backup was downloaded instead.'}}
  plainDownload(name,bk.blob,note)};
async function restoreFrom(text,msgId,tabAfter,opts){opts=opts||{};msgId=msgId||'restoreMsg';var o=JSON.parse(text);var d=o.data||o;if(!d||!d.claims||!d.calc)throw new Error('This file is not a VA to Z backup.');
  var files=Array.isArray(o.files)?o.files:[],docs=Array.isArray(d.docs)?d.docs:[];
  if(o.version>=2){if(o.dataHash){var dh=await sha(new TextEncoder().encode(JSON.stringify(d)));if(dh&&dh!==o.dataHash)throw new Error('Backup is damaged (data check failed).')}var provSkip=false;if(d.profile){var dp=d.profile;if(dp.l&&dp.l.providers){provSkip=dp.l.providers.length>0;delete dp.l.providers}if(dp.f){if(dp.f.vha||dp.f.vaFacility)provSkip=true;delete dp.f.vha;delete dp.f.vaFacility}}delete d.provPending;
    var bufs={};for(var i=0;i<files.length;i++){var fb=unb64(files[i].b64),hh=await sha(fb);if(files[i].hash&&hh&&hh!==files[i].hash)throw new Error('Backup is damaged (file check failed).');bufs[files[i].id]=[fb,files[i].type]}
    docs.forEach(function(x){if(!bufs[x.id])throw new Error('Backup is missing the file for "'+x.name+'".')})}
  else docs=[];
  var medSkip=docs.filter(isMedDoc).length;docs=docs.filter(function(x){return !isMedDoc(x)});delete d.medPending;delete d.provPending;
  var n=Object.keys(d.claims).length,when=o.exported?new Date(o.exported).toLocaleString():'unknown date';
  if(!opts.noConfirm&&!confirm('Restore this backup from '+when+' ('+n+' claim'+(n===1?'':'s')+(docs.length?', '+docs.length+' document'+(docs.length===1?'':'s'):'')+')?\n\nThis REPLACES everything on this device now.'))return false;
  if(DB){await idbClear('files').catch(function(){});for(var j=0;j<docs.length;j++){var x=docs[j],r=await storeFile(x.id,bufs[x.id][0],bufs[x.id][1]||x.type,x.hash);x.stored=r.stored;x.gz=r.gz;x.mpath=''}}
  var lb=S.lastBackup;d.docs=docs;S=Object.assign(blankState(),d);S.tab=tabAfter||'tools';if(!S.lastBackup)S.lastBackup=lb;S.mirrorTrash=[];saveNow();init();if(DIRSTATE==='ok')mirrorAll(true);
  $('restoreMsg').innerHTML=$('restoreMsg2').innerHTML='';$(msgId).innerHTML='<div class="okbox">✓ Backup restored. '+n+' claim'+(n===1?'':'s')+(docs.length?' and '+docs.length+' document'+(docs.length===1?'':'s'):'')+' loaded (backup from '+esc(when)+'). All integrity checks passed.'+(provSkip?' Medical provider info in the backup was not imported.':'')+(medSkip?' '+medSkip+' medical-record document'+(medSkip===1?' was':'s were')+' not imported (VA to Z no longer stores medical records; they are still in your backup file).':'')+'</div>';return true}
// ---- Google backup (website only): GIS token client + Drive appDataFolder. One sign-in, then automatic. ----
// Opt-in flag + email hint live in localStorage ('vatoz.cloud'); the access token is kept in memory only, never stored.
var CLOUD={token:null,exp:0,fileId:null,gisP:null,tc:null,pend:null,state:'off',dirty:false,timer:null,busy:false,quiet:false,refreshT:null},CLOUD_FILE='va-to-z-backup.json',
  CLOUD_SCOPE='https://www.googleapis.com/auth/drive.appdata openid email',CLOUD_DEBOUNCE=15000,CLOUD_KEY='vatoz.cloud';
function cloudOrigin(){try{return location.origin===GOOGLE_ORIGIN}catch(e){return false}}
// Extension: Google backup uses chrome.identity with the manifest oauth2 client (a "Chrome Extension" OAuth client). Placeholder EXT_CLIENT_ID = not configured yet.
function extOAuth(){try{var m=chrome.runtime.getManifest(),o=m&&m.oauth2;return !!(o&&o.client_id&&o.client_id!=='EXT_CLIENT_ID'&&chrome.identity&&chrome.identity.getAuthToken)}catch(e){return false}}
var EXT_CLOUD=IS_EXT&&extOAuth();if(EXT_CLOUD)document.documentElement.classList.add('extcloud');
function cloudOn(){return EXT_CLOUD||(!IS_EXT&&!!GOOGLE_CLIENT_ID&&cloudOrigin())}
function extToken(interactive){return new Promise(function(ok,no){try{chrome.identity.getAuthToken({interactive:!!interactive},function(t){var le=chrome.runtime.lastError;var tok=t&&typeof t==='object'?t.token:t;
  if(le||!tok)return no(new Error(interactive?'Google sign-in did not finish'+(le&&le.message?' ('+le.message+')':'')+'.':'Silent sign-in not available.'));CLOUD.token=tok;CLOUD.exp=Date.now()+50*60*1000;ok()})}catch(e){no(e)}})}
var CLOUD_SITE_NOTE='<b>Google backup works on the website version.</b> Open <a href="'+SITE_URL+'" target="_blank" rel="noopener">VA to Z on the web</a> to sign in and back up to Google Drive. Here, use <b>Download Backup</b> in Tools to keep a copy.';
function cloudSigned(){return !!CLOUD.token&&Date.now()<CLOUD.exp}
function cloudPref(){try{return JSON.parse(localStorage.getItem(CLOUD_KEY)||'null')||{}}catch(e){return {}}}
function setCloudPref(p){try{if(p)localStorage.setItem(CLOUD_KEY,JSON.stringify(p));else localStorage.removeItem(CLOUD_KEY)}catch(e){}}
function cloudMsg(h){['cloudMsg','gsMsg'].forEach(function(id){var e=$(id);if(e)e.innerHTML=h})}
function agoText(iso){var s=Math.max(0,(Date.now()-Date.parse(iso))/1000);if(s<60)return 'just now';var m=Math.round(s/60);if(m<60)return m+' min ago';var h=Math.round(m/60);if(h<24)return h+' hr ago';return new Date(iso).toLocaleDateString()}
function renderCloud(){var c=S.cloud||{},on=cloudOn(),si=cloudSigned(),pref=cloudPref(),st=CLOUD.state;
  ['cloudNotSet','gsNotSet'].forEach(function(id){var e=$(id);if(!e)return;e.hidden=IS_EXT||on;if(!on&&GOOGLE_CLIENT_ID&&!e.dataset.site){e.dataset.site=1;e.innerHTML=CLOUD_SITE_NOTE}});
  ['gsLive'].forEach(function(id){var e=$(id);if(e)e.hidden=!on});
  if($('cloudSSN')){$('cloudSSN').checked=!!c.incSSN;$('cloudSSN').disabled=!on}
  var status=!on?(GOOGLE_CLIENT_ID?'Google backup works on the <a href="'+SITE_URL+'" target="_blank" rel="noopener">website version</a>.':'Google backup is coming soon.'):si?'✓ On. Your work backs up to your Google Drive automatically'+(pref.email?' ('+esc(pref.email)+')':'')+'.':st==='connecting'?'Connecting to Google…':pref.on?'⚠ Google backup is paused. Tap <b>Reconnect</b> to resume. Your work is still saved on this device.':'Off. Sign in once and your work backs up automatically.';
  ['cloudStatus','gsStatus'].forEach(function(id){var e=$(id);if(e)e.innerHTML=status});
  var last=c.lastBackup?'Last Google backup: <b>'+esc(new Date(c.lastBackup).toLocaleString())+'</b>':'No Google backup from this device yet.';
  ['cloudLast','gsLast'].forEach(function(id){var e=$(id);if(e)e.innerHTML=last});
  if($('gsIn')){$('gsIn').hidden=!on||si;$('gsIn').disabled=!on||st==='connecting';$('gsIn').textContent=pref.on?'Reconnect Google backup':'Sign in with Google'}
  if($('cloudIn')){$('cloudIn').hidden=!on||si;$('cloudIn').disabled=!on||st==='connecting';$('cloudIn').textContent=pref.on?'Reconnect':'Sign in with Google'}
  ['cloudUp','cloudRestore','cloudOut'].forEach(function(id){var e=$(id);if(e)e.disabled=!on||!si});
  // header status
  var h=$('cloudHdr');if(h){if(!on||!pref.on){h.hidden=true}else{h.hidden=false;
    if(si){h.className='cloudhdr ok';h.disabled=true;h.innerHTML='<span aria-hidden="true">☁</span> '+(CLOUD.busy?'Backing up…':c.lastBackup?'Backed up '+agoText(c.lastBackup):'Google backup on');h.title='Google Drive backup is on'}
    else if(st==='connecting'){h.className='cloudhdr';h.disabled=true;h.innerHTML='<span aria-hidden="true">☁</span> Connecting…'}
    else{h.className='cloudhdr chip';h.disabled=false;h.innerHTML='<span aria-hidden="true">☁</span> Tap to reconnect Google backup';h.title='Your work is still saved on this device'}}}
  var s=$('sum-cloud');if(s)s.textContent=!GOOGLE_CLIENT_ID?'Coming soon':!on?'On the website':si?(c.lastBackup?'Backed up '+agoText(c.lastBackup):'On'):pref.on?'Paused':'Off'}
function loadGIS(){if(window.google&&google.accounts&&google.accounts.oauth2)return Promise.resolve();if(CLOUD.gisP)return CLOUD.gisP;
  CLOUD.gisP=new Promise(function(ok,no){var s=document.createElement('script');s.src='https://accounts.google.com/gsi/client';s.async=true;s.onload=function(){ok()};s.onerror=function(){CLOUD.gisP=null;no(new Error('Could not load Google sign-in. Check your internet connection.'))};document.head.appendChild(s)});return CLOUD.gisP}
function tokenClient(){if(CLOUD.tc)return CLOUD.tc;
  CLOUD.tc=google.accounts.oauth2.initTokenClient({client_id:GOOGLE_CLIENT_ID,scope:CLOUD_SCOPE,callback:function(r){var p=CLOUD.pend;CLOUD.pend=null;if(!p)return;
      if(!r||r.error||!r.access_token)return p.no(new Error(r&&r.error?'Google said: '+r.error:'Sign-in did not finish.'));
      CLOUD.token=r.access_token;CLOUD.exp=Date.now()+((+r.expires_in||3600)-60)*1000;p.ok()},
    error_callback:function(e){var p=CLOUD.pend;CLOUD.pend=null;if(p)p.no(new Error(e&&e.type==='popup_closed'?'The Google window was closed before sign-in finished.':e&&e.type==='popup_failed_to_open'?'The browser blocked the Google window.':'Google sign-in was blocked or canceled ('+(e&&e.type||'error')+').'))}});return CLOUD.tc}
// interactive=false: silent attempt (prompt:'' + login_hint). Browsers may still block it (no user tap) -> caller shows the reconnect chip.
function getToken(interactive){if(EXT_CLOUD)return extToken(interactive);return loadGIS().then(function(){return new Promise(function(ok,no){var pref=cloudPref(),cfg={prompt:''};if(pref.email)cfg.login_hint=pref.email;
  CLOUD.pend={ok:ok,no:no};try{tokenClient().requestAccessToken(cfg)}catch(e){CLOUD.pend=null;no(e)}
  if(!interactive)setTimeout(function(){if(CLOUD.pend&&CLOUD.pend.no===no){CLOUD.pend=null;no(new Error('Silent sign-in timed out.'))}},20000)})})}
async function gfetch(url,opt){opt=opt||{};opt.headers=Object.assign({Authorization:'Bearer '+CLOUD.token},opt.headers||{});var r=await fetch(url,opt);
  if(r.status===401){CLOUD.token=null;CLOUD.state='paused';renderCloud();throw new Error('Your Google sign-in expired. Tap Reconnect.')}
  if(!r.ok)throw new Error('Google Drive error '+r.status+'.');return r}
async function cloudFind(){var q=encodeURIComponent("name='"+CLOUD_FILE+"' and trashed=false");
  var r=await gfetch('https://www.googleapis.com/drive/v3/files?spaces=appDataFolder&q='+q+'&fields=files(id,name,modifiedTime,size)&orderBy=modifiedTime desc');
  var j=await r.json(),f=(j.files||[])[0]||null;CLOUD.fileId=f?f.id:'';return f}
function stripSSN(d){var p=d.profile;if(!p)return d;if(p.f){delete p.f.ssn;delete p.f.spSsn}if(p.l&&Array.isArray(p.l.children))p.l.children.forEach(function(c){delete c.ssn});return d}
async function buildCloudPayload(){ensureDocs();var files=[];for(var i=0;i<S.docs.length;i++){var d=S.docs[i],r=await readFile(d.id);files.push({id:d.id,hash:d.hash||await sha(r.buf),type:r.type,b64:await b64(r.buf)})}
  var data=JSON.parse(JSON.stringify(S)),inc=!!(S.cloud&&S.cloud.incSSN);if(!inc)stripSSN(data);delete data.cloud;delete data.medPending;delete data.provPending;data.docs=(data.docs||[]).filter(function(d){return !isMedDoc(d)});
  return JSON.stringify({app:'VA to Z',version:2,exported:new Date().toISOString(),ssnIncluded:inc,dataHash:await sha(new TextEncoder().encode(JSON.stringify(data))),data:data,files:files})}
async function cloudUpload(keepalive){var body=await buildCloudPayload();if(CLOUD.fileId===null)await cloudFind();
  var meta=CLOUD.fileId?{name:CLOUD_FILE,mimeType:'application/json'}:{name:CLOUD_FILE,mimeType:'application/json',parents:['appDataFolder']},b='vaz'+Math.random().toString(36).slice(2);
  var mp='--'+b+'\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n'+JSON.stringify(meta)+'\r\n--'+b+'\r\nContent-Type: application/json\r\n\r\n'+body+'\r\n--'+b+'--';
  var url=CLOUD.fileId?'https://www.googleapis.com/upload/drive/v3/files/'+encodeURIComponent(CLOUD.fileId)+'?uploadType=multipart&fields=id,modifiedTime':'https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,modifiedTime';
  var opt={method:CLOUD.fileId?'PATCH':'POST',headers:{'Content-Type':'multipart/related; boundary='+b},body:mp};if(keepalive&&mp.length<60000)opt.keepalive=true;
  var r=await gfetch(url,opt);var j=await r.json();CLOUD.fileId=j.id||CLOUD.fileId;return j}
function cloudMark(when){S.cloud=S.cloud||{};S.cloud.lastBackup=when;CLOUD.quiet=true;try{saveNow()}finally{CLOUD.quiet=false}}
async function cloudBackupNow(why,keepalive){if(!cloudSigned()||CLOUD.busy)return false;clearTimeout(CLOUD.timer);CLOUD.busy=true;CLOUD.dirty=false;renderCloud();
  try{var j=await cloudUpload(keepalive);if(!cloudSigned())return CLOUD.busy=false;cloudMark(j.modifiedTime||new Date().toISOString());CLOUD.busy=false;renderCloud();
    if(CLOUD.dirty)CLOUD.timer=setTimeout(function(){cloudBackupNow('auto')},CLOUD_DEBOUNCE); // something changed while this upload was running
    return true}
  catch(e){CLOUD.busy=false;CLOUD.dirty=true;renderCloud();if(why==='manual')throw e;return false}}
// called from saveNow(): debounce an automatic backup after any change
function cloudOnSave(){if(CLOUD.quiet||!cloudOn()||!cloudPref().on)return;CLOUD.dirty=true;if(!cloudSigned())return;clearTimeout(CLOUD.timer);CLOUD.timer=setTimeout(function(){cloudBackupNow('auto')},CLOUD_DEBOUNCE)}
function cloudFlush(){if(CLOUD.dirty&&cloudSigned()&&!CLOUD.busy)cloudBackupNow('hide',true)}
function localHasData(){var p=S.profile&&S.profile.f||{};var prof=Object.keys(p).some(function(k){var v=p[k];return v!==''&&v!=null&&v!==false&&!(Array.isArray(v)&&!v.length)});
  return !!(S.order&&S.order.length)||!!(S.docs&&S.docs.length)||!!(S.calc&&S.calc.entries&&S.calc.entries.length)||prof||!!S.vaData}
async function cloudRestoreFile(f,ask){var r=await gfetch('https://www.googleapis.com/drive/v3/files/'+encodeURIComponent(f.id)+'?alt=media'),text=await r.text(),old=JSON.parse(JSON.stringify(S)),keep=S.cloud;
  var done=await restoreFrom(text,'cloudMsg',S.tab||'setup',{noConfirm:!ask});if(!done)return false;
  keepLocalSSN(old);S.cloud=Object.assign({},keep||{},{linked:f.id,lastBackup:f.modifiedTime});CLOUD.quiet=true;try{saveNow()}finally{CLOUD.quiet=false}CLOUD.dirty=false;init();renderCloud();return true}
// after any successful connect: link this device to the Drive backup (auto-restore on an empty device, ask once if both have data)
async function cloudLink(){var c=S.cloud=S.cloud||{};var f=await cloudFind();
  if(!f){c.linked='new';await cloudBackupNow('auto');return}
  if(c.linked===f.id||c.linked==='new'&&c.lastBackup){if(CLOUD.dirty)cloudBackupNow('auto');return}
  var when=new Date(f.modifiedTime).toLocaleString();
  if(!localHasData()){if(await cloudRestoreFile(f,false)){cloudMsg('<div class="okbox">✓ Your Google backup from '+esc(when)+' was restored on this device.</div>');return true}return}
  if(confirm('Use your Google backup from '+when+'?\n\nOK = replace what is on this device with your Google backup.\nCancel = keep this device\'s data (it will be backed up to Google instead).')){
    if(await cloudRestoreFile(f,false)){cloudMsg('<div class="okbox">✓ Restored your Google backup from '+esc(when)+'.</div>');return true}}
  else{c.linked=f.id;CLOUD.quiet=true;try{saveNow()}finally{CLOUD.quiet=false}await cloudBackupNow('auto');cloudMsg('<p class="muted">Kept this device\'s data. It is now your Google backup.</p>');return true}}
async function cloudConnect(interactive){if(!cloudOn())return false;CLOUD.state='connecting';renderCloud();
  try{await getToken(interactive)}catch(e){CLOUD.state=cloudPref().on?'paused':'off';renderCloud();if(interactive)cloudMsg('<span class="err">'+esc(e.message)+'</span>');return false}
  CLOUD.state='on';var pref=cloudPref();pref.on=true;
  if(!pref.email){try{var u=await (await fetch('https://www.googleapis.com/oauth2/v3/userinfo',{headers:{Authorization:'Bearer '+CLOUD.token}})).json();if(u&&u.email)pref.email=String(u.email).slice(0,120)}catch(e){}}
  setCloudPref(pref);renderCloud();
  clearTimeout(CLOUD.refreshT);CLOUD.refreshT=setTimeout(function(){if(cloudPref().on)cloudConnect(false)},Math.max(60000,CLOUD.exp-Date.now()-120000));
  try{var said=await cloudLink();if(interactive&&!said)cloudMsg('<div class="okbox">✓ Google backup is on. From now on your work backs up automatically.</div>')}catch(e){cloudMsg('<span class="err">Google backup: '+esc(e.message)+'</span>')}
  renderCloud();return true}
function cloudBoot(){renderCloud();if(cloudOn()&&cloudPref().on)cloudConnect(false);setInterval(renderCloud,30000)}
function keepLocalSSN(old){var p=S.profile,o=old&&old.profile;if(!p||!o)return;p.f=p.f||{};o.f=o.f||{};['ssn','spSsn'].forEach(function(k){if(!p.f[k]&&o.f[k])p.f[k]=o.f[k]});
  var oc=(o.l&&o.l.children)||[];((p.l&&p.l.children)||[]).forEach(function(c,i){if(c.ssn)return;var m=oc.filter(function(x){return x.name&&x.name===c.name})[0]||(!c.name?oc[i]:null);if(m&&m.ssn)c.ssn=m.ssn})}
document.addEventListener('visibilitychange',function(){if(document.visibilityState==='hidden')cloudFlush()});window.addEventListener('pagehide',cloudFlush);
if($('tool-cloud')){
  $('cloudSSN').onchange=function(){S.cloud=S.cloud||{};S.cloud.incSSN=this.checked;save()};
  ['gsIn','cloudIn','cloudHdr'].forEach(function(id){var e=$(id);if(e)e.onclick=function(){if(!cloudOn()||cloudSigned())return;if(IS_POPUP){openWindow({tab:'tools',label:'Sign in with Google'});return}cloudMsg('<p class="muted">Opening Google sign-in…</p>');cloudConnect(true)}});
  $('cloudUp').onclick=async function(){if(!cloudSigned())return renderCloud();cloudMsg('<p class="muted">Backing up to Google Drive…</p>');
    try{if(!await cloudBackupNow('manual'))return cloudMsg('<p class="muted">A backup is already running. Try again in a moment.</p>');cloudMsg('<div class="okbox">✓ Backed up to your Google Drive ('+(S.cloud.incSSN?'SSNs included':'SSNs left out')+').</div>')}catch(e){cloudMsg('<span class="err">Backup failed: '+esc(e.message)+'</span>')}};
  $('cloudRestore').onclick=async function(){if(!cloudSigned())return renderCloud();cloudMsg('<p class="muted">Looking for your backup in Google Drive…</p>');
    try{var f=await cloudFind();if(!f)return cloudMsg('<p>No Google backup found yet.</p>');var ok=await cloudRestoreFile(f,true);
      cloudMsg(ok?'<div class="okbox">✓ Restored from your Google Drive backup (saved '+esc(new Date(f.modifiedTime).toLocaleString())+').</div>':'<p class="muted">Restore canceled. Nothing changed.</p>')}
    catch(e){cloudMsg('<span class="err">Restore failed: '+esc(e.message)+'</span>')}};
  $('cloudOut').onclick=cloudTurnOff;
  renderCloud()}
function cloudTurnOff(){var t=CLOUD.token;CLOUD.dirty=false;CLOUD.token=null;CLOUD.fileId=null;CLOUD.state='off';clearTimeout(CLOUD.timer);clearTimeout(CLOUD.refreshT);setCloudPref(null);if(S.cloud){delete S.cloud.linked}
    try{if(EXT_CLOUD&&t){chrome.identity.removeCachedAuthToken({token:t},function(){});fetch('https://oauth2.googleapis.com/revoke?token='+encodeURIComponent(t),{method:'POST'}).catch(function(){})}else if(t&&window.google&&google.accounts&&google.accounts.oauth2)google.accounts.oauth2.revoke(t,function(){})}catch(e){}renderCloud();cloudMsg('<p class="muted">Google backup is off on this device. Your last backup is still in your Drive.</p>')}
function wireRestore(inputId,msgId,tabAfter){$(inputId).onchange=function(){var f=this.files[0];if(!f)return;this.value='';$(msgId).innerHTML='<p class="muted">Checking backup…</p>';
  f.arrayBuffer().then(async function(buf){var u=new Uint8Array(buf),text;
    if(u[0]===0x1f&&u[1]===0x8b){if(!CAN_GZ)throw new Error('This browser can\'t open compressed (.vaz) backups. Try Chrome, Edge, or a current Safari.');text=new TextDecoder().decode(await gzip(buf,false))}else text=new TextDecoder().decode(buf);
    var r=await restoreFrom(text,msgId,tabAfter);if(r===false)$(msgId).innerHTML=''}).catch(function(e){$(msgId).innerHTML='<span class="err">Restore failed: '+esc(e.message)+'</span>'})}}
wireRestore('imp','restoreMsg','tools');wireRestore('imp2','restoreMsg2','tools');
$('clr').onclick=async function(){if(!confirm('Erase ALL data from this device: API key, profile, calculator, claims, notes, chats, and documents?\n\nThis cannot be undone. Download a backup first if you want to keep it. (Google backup is turned off on this device, but your last backup stays in your Google Drive. Files already in a save folder on your computer are not deleted.)'))return;
  cloudTurnOff(); // first, so the empty app is never uploaded over the Google backup
  try{localStorage.removeItem(KEY)}catch(e){}if(DB){await idbClear('files').catch(function(){});await idbClear('kv').catch(function(){})}DIR=null;DIRSTATE='none';
  S=blankState();S.tab='tools';init();saveNow();renderDir();alert('All data cleared.')};
$('about').textContent='Regulation text: '+CFR.length+' diagnostic codes from 38 CFR Part 4 (eCFR, current as of October 19, 2026 (last amended August 27, 2026)), embedded word-for-word. Rating tables in the VA Disability Calculator (Tools): VA '+RATES.year+'. Some codes are rated under a shared formula, which is shown with the code. Hearing loss (6100) shows the § 4.85 text; the audiometric tables are on eCFR.';

function init(){ensureProfile();renderWelcome();ensureDocs();medSplit();setTimeout(medNotice,0);renderProfile();renderDocs();$('apikey').value=S.apiKey||'';$('model').value=S.model||'grok-4.7';migrateCalc();preloadCalc(false);renderCalc();renderVARings();renderSyncLast();doSearch();renderClaims();showLastBackup();tab(S.tab||'setup');if(!storageOK){$('saveStatus').innerHTML='<span class="err">This browser is blocking local storage. Use <a href="#" data-go="tool-backup">Download Backup in Tools</a> to save your work.</span>';$('saveInd').innerHTML='<a href="#" data-go="tool-backup" style="color:#ffc72c">⚠ Not saved · Back up</a>'}}
boot();
