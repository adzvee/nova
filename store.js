// Saving. Everything lives in this phone's IndexedDB: one "state" record, and one record per photo or recording.
// Each log has its own id and an updated time (u). cloud.js uses those to keep an online copy in step.
const DB=new Promise((ok,no)=>{const r=indexedDB.open('nova2',1);r.onupgradeneeded=()=>{r.result.createObjectStore('state');r.result.createObjectStore('media')};r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)});
const db=async(store,mode,fn)=>{const d=await DB;return new Promise((ok,no)=>{const t=d.transaction(store,mode),q=fn(t.objectStore(store));t.oncomplete=()=>ok(q?.result);t.onerror=t.onabort=()=>no(t.error)})};
const fresh=()=>({v:3,look:'lotus',start:iso(new Date()),goals:[],secs:[],dailies:[],water:0,logs:[],days:{},minw:{},limits:[],hob:[],off:[],got:{},closed:{},done:{},base:null,past:[],snaps:{},dead:{},cu:0,owner:'',drafts:[]});
let S=null,saving=Promise.resolve();
const save=quiet=>{if(quiet!==1){note();soonSync()}const c=JSON.stringify(S);saving=saving.then(()=>db('state','readwrite',s=>s.put(c,'main'))).catch(()=>toast('That didn’t save. Your phone may be out of space.'));return saving};
const load=async()=>{const c=await db('state','readonly',s=>s.get('main')),k=await db('state','readonly',s=>s.get('cloud'));if(k)C={...C,...JSON.parse(k)};S=c?{...fresh(),...JSON.parse(c)}:fresh();upgrade();(S.gone||[]).forEach(id=>S.dead[id]=S.dead[id]||Date.now());delete S.gone;if(!S.cu&&S.goals.length)S.cu=Date.now();mark()};
const uuid=()=>crypto.randomUUID?crypto.randomUUID():'x'+Date.now().toString(36)+Math.random().toString(36).slice(2);
// media is stored as raw bytes because older iPhones are unreliable with Blobs in IndexedDB
const urls=new Map();
const putMedia=async b=>{const id=uuid(),buf=await b.arrayBuffer();await db('media','readwrite',s=>s.put({buf,type:b.type},id));urls.set(id,URL.createObjectURL(b));return id};
const mediaURL=async id=>{if(urls.has(id))return urls.get(id);const m=await db('media','readonly',s=>s.get(id))||await getFile(id).catch(()=>null);if(!m)return '';const u=URL.createObjectURL(new Blob([m.buf],{type:m.type}));urls.set(id,u);return u};
const hydrate=root=>root.querySelectorAll('[data-m]').forEach(async e=>{const id=e.dataset.m;e.removeAttribute('data-m');e.src=await mediaURL(id)});
const b64=buf=>{let s='';const a=new Uint8Array(buf);for(let i=0;i<a.length;i+=32768)s+=String.fromCharCode(...a.subarray(i,i+32768));return btoa(s)};
const usedMedia=()=>new Set([...[...S.logs,...S.drafts].flatMap(l=>[l.photo,l.before,l.audio]),...S.dailies.map(d=>d.pic),S.base?.audio].filter(Boolean));
const exportAll=async()=>{const parts=['{"nova":3,"state":',JSON.stringify(S),',"media":{'];let first=1;for(const id of usedMedia()){const m=await db('media','readonly',s=>s.get(id));if(!m)continue;parts.push(`${first?'':','}${JSON.stringify(id)}:{"type":${JSON.stringify(m.type)},"b":"`,b64(m.buf),'"}');first=0}parts.push('}}');return new Blob(parts,{type:'application/json'})};
const importAll=async file=>{const j=JSON.parse(await file.text());if(j.nova==='setup')return addSetup(j);if(![2,3].includes(j.nova)||!Array.isArray(j.state?.logs))throw Error('not a Nova backup');for(const[id,m]of Object.entries(j.media||{})){const bin=atob(m.b),a=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)a[i]=bin.charCodeAt(i);await db('media','readwrite',s=>s.put({buf:a.buffer,type:m.type},id))}const cur=S;S={...fresh(),...j.state};delete S.gone;upgrade();if(C.ses&&cur.owner===C.ses.uid){const old=S;S=merge(cur,{...old,cu:0,dead:{},logs:old.logs.map(l=>cur.dead[l.id]?{...l,u:Date.now()}:l)});mark();await save();return 'joined'}S.owner='';mark();await save()};
// a setup file fills in goals, dailies and limits. It adds to what's there and never touches logs. Older files still work.
const addSetup=async j=>{(j.goals||[]).slice(0,40).map(cleanGoal).filter(Boolean).forEach(g=>{const k=S.goals.findIndex(x=>x.id===g.id);k<0?S.goals.push(g):S.goals[k]=g});
 (j.dailies||[]).slice(0,20).map(cleanDaily).filter(Boolean).forEach(d=>{if(!S.dailies.some(x=>x.id===d.id))S.dailies.push(d)});(j.secs||[]).slice(0,8).forEach(c=>{c=str(c,24);if(c&&!S.secs.includes(c))S.secs.push(c)});if(Object.hasOwn(LOOKS,j.look))S.look=j.look;if(j.water!=null)S.water=int(j.water,0,6000);
 (j.limits||[]).slice(0,20).forEach(l=>{const o=cleanLimit({max:0,...l,log:[]});if(o&&!S.limits.some(x=>x.n===o.n))S.limits.push(o)});
 if(Array.isArray(j.basics))S.basics=j.basics;if(j.weekShower)S.weekShower=1;if(Array.isArray(j.plan))S.plan=j.plan.slice(0,7);if(Array.isArray(j.courses)){const m=+today().slice(5,7);S.courses=j.courses.slice(0,12).map(n=>({n:str(n,40),s:m<5?'winter':m<9?'summer':'fall',miss:[],add:today()})).filter(c=>c.n&&!S.limits.some(l=>l.n===c.n))}
 upgrade();syncSecs();if(j.pre)S.pre=Object.fromEntries(Object.entries(j.pre).slice(0,20).map(([k,v])=>[str(k,40),str(v,200)]));S.done.hi=1;await save();return 'setup'};
// drop photos and recordings nothing points to any more
const sweep=async()=>{const u=usedMedia(),k=await db('media','readonly',s=>s.getAllKeys());for(const id of k)if(!u.has(id))await db('media','readwrite',s=>s.delete(id))};
