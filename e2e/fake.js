(()=>{const clone=o=>JSON.parse(JSON.stringify(o));const E=c=>Object.assign(new Error(c),{code:c});
const mk=()=>{let user=null;const ls=[];const sn=(p,d)=>({id:p.split('/').pop(),ref:doc(p),exists:d!=null,data:()=>d});
const watch=(get,cb)=>{let last;const f=async()=>{const s=await get();const j=JSON.stringify(s.raw);if(j!==last){last=j;cb(s.snap);}};f();const i=setInterval(f,120);return()=>clearInterval(i);};
const commit=async ops=>{const e=await __db('commit',{ops,anon:!user});if(e)throw E(e);};
const doc=p=>({path:p,firestore:fs,collection:c=>col(p+'/'+c),get:async()=>sn(p,await __db('get',p)),set:d=>commit([{t:'set',p,d:clone(d)}]),update:d=>commit([{t:'update',p,d:clone(d)}]),delete:()=>commit([{t:'delete',p}]),
 onSnapshot:cb=>watch(async()=>{const d=await __db('get',p);return{raw:d,snap:sn(p,d)}},cb)});
const col=p=>{const g=async()=>{const l=await __db('list',p);return{raw:l,snap:{docs:l.map(([k,d])=>sn(k,d))}}};return{doc:i=>doc(p+'/'+i),get:async()=>(await g()).snap,onSnapshot:cb=>watch(g,cb)}};
const batch=()=>{const o=[];return{set:(r,d)=>o.push({t:'set',p:r.path,d:clone(d)}),update:(r,d)=>o.push({t:'update',p:r.path,d:clone(d)}),delete:r=>o.push({t:'delete',p:r.path}),commit:()=>commit(o)}};
const fs={doc,collection:col,batch,settings(){},runTransaction:async f=>{const b=batch();b.get=r=>r.get();await f(b);await b.commit();}};
const auth={onAuthStateChanged:cb=>{setTimeout(()=>cb(user),0);return()=>{}},setPersistence:async()=>{},sendPasswordResetEmail:async()=>{},signInWithEmailAndPassword:async(e,p)=>{const u=await __db('login',[e,p]);if(!u)throw E('auth/invalid-credential');user={uid:u};}};
return{firestore:()=>fs,auth:()=>auth}};
const F=()=>{};F.FieldValue={serverTimestamp:()=>1};const A=()=>{};A.Auth={Persistence:{SESSION:'s'}};
window.firebase={initializeApp:mk,firestore:F,auth:A};})();
