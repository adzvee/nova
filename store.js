// Saving. Everything lives in this phone's IndexedDB: one "state" record, and one record per photo or recording.
// Each log has its own id and an updated time (u), so an online account can be connected later without losing anything.
const DB=new Promise((ok,no)=>{const r=indexedDB.open('nova2',1);r.onupgradeneeded=()=>{r.result.createObjectStore('state');r.result.createObjectStore('media')};r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)});
const db=async(store,mode,fn)=>{const d=await DB;return new Promise((ok,no)=>{const t=d.transaction(store,mode),q=fn(t.objectStore(store));t.oncomplete=()=>ok(q?.result);t.onerror=t.onabort=()=>no(t.error)})};
const fresh=()=>({v:2,start:iso(new Date()),goals:[],basics:[],water:0,logs:[],days:{},minw:{},student:0,courses:[],missMax:2,limits:[],hob:[],off:[],got:{},closed:{},done:{},base:null,snaps:{},gone:[],drafts:[]});
let S=null,saving=Promise.resolve();
const save=()=>{const c=JSON.stringify(S);saving=saving.then(()=>db('state','readwrite',s=>s.put(c,'main'))).catch(()=>toast('That didn’t save. Your phone may be out of space.'));return saving};
const load=async()=>{const c=await db('state','readonly',s=>s.get('main'));S=c?{...fresh(),...JSON.parse(c)}:fresh()};
const uuid=()=>crypto.randomUUID?crypto.randomUUID():'x'+Date.now().toString(36)+Math.random().toString(36).slice(2);
// media is stored as raw bytes because older iPhones are unreliable with Blobs in IndexedDB
const urls=new Map();
const putMedia=async b=>{const id=uuid(),buf=await b.arrayBuffer();await db('media','readwrite',s=>s.put({buf,type:b.type},id));urls.set(id,URL.createObjectURL(b));return id};
const mediaURL=async id=>{if(urls.has(id))return urls.get(id);const m=await db('media','readonly',s=>s.get(id));if(!m)return '';const u=URL.createObjectURL(new Blob([m.buf],{type:m.type}));urls.set(id,u);return u};
const hydrate=root=>root.querySelectorAll('[data-m]').forEach(async e=>{const id=e.dataset.m;e.removeAttribute('data-m');e.src=await mediaURL(id)});
const b64=buf=>{let s='';const a=new Uint8Array(buf);for(let i=0;i<a.length;i+=32768)s+=String.fromCharCode(...a.subarray(i,i+32768));return btoa(s)};
const usedMedia=()=>new Set([...[...S.logs,...S.drafts].flatMap(l=>[l.photo,l.audio]),S.base?.audio].filter(Boolean));
const exportAll=async()=>{const parts=['{"nova":2,"state":',JSON.stringify(S),',"media":{'];let first=1;for(const id of usedMedia()){const m=await db('media','readonly',s=>s.get(id));if(!m)continue;parts.push(`${first?'':','}${JSON.stringify(id)}:{"type":${JSON.stringify(m.type)},"b":"`,b64(m.buf),'"}');first=0}parts.push('}}');return new Blob(parts,{type:'application/json'})};
const importAll=async file=>{const j=JSON.parse(await file.text());if(j.nova==='setup')return addSetup(j);if(j.nova!==2||!Array.isArray(j.state?.logs))throw Error('not a Nova backup');for(const[id,m]of Object.entries(j.media||{})){const bin=atob(m.b),a=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)a[i]=bin.charCodeAt(i);await db('media','readwrite',s=>s.put({buf:a.buffer,type:m.type},id))}S={...fresh(),...j.state};await save()};
// a setup file fills in goals, daily basics, gym days and courses. It adds to what's there and never touches logs.
const addSetup=async j=>{(j.goals||[]).slice(0,40).map(cleanGoal).filter(Boolean).forEach(g=>{const k=S.goals.findIndex(x=>x.id===g.id);k<0?S.goals.push(g):S.goals[k]=g});
 if(Array.isArray(j.basics))S.basics=BASIC.map(b=>b[0]).filter(k=>j.basics.includes(k));if(j.water!=null)S.water=int(j.water,0,6000);if(j.weekShower)S.weekShower=1;if(j.student)S.student=1;
 if(Array.isArray(j.plan))S.plan=j.plan.slice(0,7).map(p=>({n:str(p.n),x:(p.x||[]).slice(0,15).map(e=>str(e))}));
 (j.courses||[]).slice(0,12).forEach(n=>{n=str(n,40);if(n&&!S.courses.some(c=>c.s===sem()&&c.n.toLowerCase()===n.toLowerCase()))S.courses.push({n,s:sem(),miss:[],add:today()})});
 (j.limits||[]).slice(0,8).forEach(l=>{const n=str(l.n,40);if(n&&!S.limits.some(x=>x.n===n))S.limits.push({n,from:today(),to:/^\d{4}-\d\d-\d\d$/.test(l.to)?l.to:'',log:[]})});
 if(j.pre)S.pre=Object.fromEntries(Object.entries(j.pre).slice(0,20).map(([k,v])=>[str(k,40),str(v,200)]));S.done.hi=1;await save();return 'setup'};
// drop photos and recordings nothing points to any more
const sweep=async()=>{const u=usedMedia(),k=await db('media','readonly',s=>s.getAllKeys());for(const id of k)if(!u.has(id))await db('media','readwrite',s=>s.delete(id))};
