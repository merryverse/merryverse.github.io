import {getApp} from "https://www.gstatic.com/firebasejs/11.1.0/firebase-app.js";
import {getAuth,onAuthStateChanged} from "https://www.gstatic.com/firebasejs/11.1.0/firebase-auth.js";
import {getFirestore,doc,getDoc,setDoc} from "https://www.gstatic.com/firebasejs/11.1.0/firebase-firestore.js";
const app=getApp(), ref=doc(getFirestore(app),'games_config','main'), $=id=>document.getElementById(id);
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const icon=s=>/^<img class="logo" src="\/[\w./-]+" alt="">$/.test(s)?s:esc(s);
// ভিডিও, প্লেলিস্ট বা চ্যানেল (/channel/UC...) লিংক থেকে embed লিংক
function embed(link){
  try{
    const u=new URL(link.trim()); if(!/(^|\.)(youtube\.com|youtube-nocookie\.com|youtu\.be)$/.test(u.hostname))return null;
    const list=u.searchParams.get('list'), ch=u.pathname.match(/\/channel\/UC([\w-]{22})/);
    const vid=u.hostname==='youtu.be'?u.pathname.slice(1):u.searchParams.get('v')||u.pathname.match(/\/(?:embed|shorts|live)\/([\w-]{11})/)?.[1];
    const base='https://www.youtube.com/embed/';
    if(ch)return base+'videoseries?list=UU'+ch[1];
    if(list)return base+(vid&&vid!=='videoseries'?vid:'videoseries')+'?list='+encodeURIComponent(list);
    return vid&&/^[\w-]{11}$/.test(vid)?base+vid+'?rel=0':null;
  }catch{return null}
}
const rows=(text,n)=>text.split('\n').map(l=>l.split('|').map(x=>x.trim())).filter(r=>r.length>=n&&r[0]);
const now={video:$('vp').src,channels:CH.map(c=>c.join(' | ')).join('\n'),games:GAMES.map(g=>[g[1],g[0],g[4],g[2],g[3]].join(' | ')).join('\n')};
const LETTERS=['abc','sw','bj'], ORIG=Object.fromEntries(LETTERS.map(k=>[k,DATA[k].items.map(x=>[...x])]));
// কিডস লার্নিং: অক্ষর | নতুন শব্দ | ছবির লিংক (অডিও শব্দ থেকেই তৈরি হয়)
function learn(text){
  window.LEARN_IMG={};
  for(const k of LETTERS)DATA[k].items=ORIG[k].map(x=>[...x]);
  for(const [letter,word,url] of rows(text,2))for(const k of LETTERS){
    const it=DATA[k].items.find(x=>x[0]===letter); if(!it)continue;
    if(word){it[2]=word;it.length=k==='bj'?4:3}
    if(url&&/^https:\/\/[^\s"'<>`]+$/.test(url))window.LEARN_IMG[letter]=url;
  }
}
function apply(d){
  if(typeof d.learn==='string')learn(d.learn);
  const v=d.video&&embed(d.video); if(v&&v!==$('vp').src)$('vp').src=v;
  if(typeof d.channels==='string'){
    CH.splice(0,CH.length,...rows(d.channels,3).map(r=>[r[0],r[1],embed(r[2])]).filter(r=>r[2]));
    $('chan').innerHTML=CH.map((c,i)=>`<button data-f data-v="${i}"><b>${icon(c[0])}</b>${esc(c[1])}</button>`).join('');
  }
  if(typeof d.games==='string'){
    GAMES.splice(0,GAMES.length,...rows(d.games,4).map(r=>[r[1],r[0],r[3],r[4]||'#3da5ff',r[2]]));
    $('gl').innerHTML=GAMES.filter(g=>!window.IS_TV||TV_GAMES.includes(g[2])).map(g=>`<a class="g" data-f href="${esc(/^https?:\/\//.test(g[2])?g[2]:BASE+g[2]+'/index.html')}" style="background:${esc(g[3])}"><b>${esc(g[1])}</b>${esc(g[0])}<small>${esc(g[4])}</small></a>`).join('');
  }
  Object.assign(now,d);
}
try{const s=await getDoc(ref);if(s.exists())apply(s.data())}catch(e){console.warn(e.code)}
if(!window.IS_TV){
  const gear=document.createElement('button');gear.type='button';gear.textContent='⚙️';gear.hidden=true;gear.setAttribute('aria-label','সেটিং');
  gear.style.cssText='border:0;background:none;font-size:24px;cursor:pointer';$('acct').before(gear);
  const dlg=document.createElement('dialog');dlg.style.cssText='width:min(94vw,520px);border:0;border-radius:16px;padding:14px';
  const area=(id,label)=>`<label>${label}<textarea id="${id}" rows="6" style="width:100%;font:13px monospace;white-space:pre"></textarea></label>`;
  dlg.innerHTML=`<label>উপরের ভিডিও (ভিডিও/প্লেলিস্ট/চ্যানেল লিংক)<input id="eV" style="width:100%"></label>
  ${area('eC','চ্যানেল বাটন: আইকন | নাম | লিংক')}${area('eG','গেম: আইকন | নাম | বাংলা নাম | ফোল্ডার বা লিংক | রং')}
  ${area('eL','কিডস লার্নিং (শুধু যেগুলো বদলাবেন): অক্ষর | শব্দ | ছবির লিংক')}
  <p>প্রতি লাইনে একটি। লাইন মুছলে বাদ যাবে, উপরে-নিচে করলে ক্রম বদলাবে।</p><button id="eS">Save</button> <button id="eX">বাতিল</button>`;
  document.body.append(dlg);
  // খেলার কী-কন্ট্রোল যেন লেখায় বাধা না দেয়
  dlg.addEventListener('keydown',e=>e.stopPropagation());
  gear.onclick=()=>{$('eV').value=now.video;$('eC').value=now.channels;$('eG').value=now.games;$('eL').value=now.learn||'';dlg.showModal()};
  $('eX').onclick=()=>dlg.close();
  $('eS').onclick=async()=>{
    const d={video:$('eV').value.trim(),channels:$('eC').value,games:$('eG').value,learn:$('eL').value};
    const bad=rows(d.channels,1).filter(r=>r.length<3||!embed(r[2])).map(r=>r.join(' | '));
    if(d.video&&!embed(d.video))bad.unshift(d.video);
    if(bad.length)return alert('এই লিংক চলবে না:\n'+bad.join('\n'));
    try{await setDoc(ref,d);apply(d);dlg.close()}catch(e){alert('Save হয়নি: '+e.code)}
  };
  onAuthStateChanged(getAuth(app),u=>gear.hidden=u?.email?.toLowerCase()!=='madina.manjeel@gmail.com');
}
