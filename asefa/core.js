'use strict';
/* אסיפת הורים — קוד משותף לדף ההורים (index.html) ולדף המנהל (admin.html).
   בלי קשר לניהול המוסד: הנתונים בפרויקט Firebase של התקציב (nihul-budget), באוסף נפרד, כמו מבצע חנוכה.
   החוקים: firestore.rules במאגר budget, בלוק "אסיפת הורים".
     פגישה בזימון אישי היא אסיפה קטנה בפני עצמה, עם שדה inv:{m,c,k,a,b}: האסיפה הראשית, הכיתה, התלמיד ומזהי שני הקישורים.
     asefa/{אסיפה}    כותרת, תאריך, שעות, כיתות ושמות התלמידים. נקרא בלי כניסה רק כשההרשמה פתוחה
       slots/{q}      השעה תפוסה (בלי שם). ציבורי
       own/{q}        {b} איזה שיבוץ מחזיק בשעה. מנהל בלבד
       kids/{k}       {b} נעילה: שיבוץ אחד לכל תלמיד. מנהל בלבד
       bk/{b}         {c,k,t,q,at} השיבוץ. המזהה אקראי ושמור רק אצל ההורה, והוא מה שמאפשר לו לשנות או לבטל
   q = {לוח שעות}_{דקות מחצות}. כיתות עם אותו מחנך יכולות לחלוק לוח שעות אחד. */
const FB_CONFIG={apiKey:"AIzaSyCOi-AbDw-PI8wgdO6VCFwJoRuSbkxka9Y",authDomain:"nihul-budget.firebaseapp.com",projectId:"nihul-budget",appId:"1:77202976821:web:8acd2a961c4024ac98417c"};
const $=id=>document.getElementById(id);
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function rnd(n){const A='ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789',a=new Uint8Array(n);crypto.getRandomValues(a);return Array.from(a,b=>A[b%A.length]).join('');}
const hm=t=>String(Math.floor(t/60)).padStart(2,'0')+':'+String(t%60).padStart(2,'0');
const toMin=s=>{const m=/^(\d{1,2}):(\d{2})/.exec(s||'');return m?+m[1]*60+ +m[2]:NaN;};
/* כל השעות שבהן פגישה שלמה נכנסת עד שעת הסיום */
function timesOf(from,to,step){const r=[];for(let t=from;t+step<=to;t+=step)r.push(t);return r;}
/* השעות של לוח מסוים. לכיתה קטנה אפשר לקבוע טווח מצומצם: f התחלה, e סיום (בדקות). בלעדיהם — כל שעות האסיפה */
const rangeOf=(m,g)=>{const b=m.cls[g]||{};return {f:b.f==null?m.from:b.f,e:b.e==null?m.to:b.e};};
const boardTimes=(m,g)=>{const x=rangeOf(m,g);return m.times.filter(t=>t>=x.f&&t+m.step<=x.e);};
const slotKey=(g,t)=>g+'_'+t;
const coll=new Intl.Collator('he',{numeric:true});
const kidsOf=c=>Object.keys(c.k||{}).map(id=>({id,name:c.k[id]})).sort((a,b)=>coll.compare(a.name,b.name));
const clsOf=m=>Object.keys(m.cls||{}).map(id=>Object.assign({id},m.cls[id])).sort((a,b)=>a.i-b.i);

function gem(n){const o=['','א','ב','ג','ד','ה','ו','ז','ח','ט'],t=['','י','כ','ל','מ','נ','ס','ע','פ','צ'],h=['','ק','ר','ש','ת'];
  let s='';while(n>=400){s+='ת';n-=400;}if(n>=100){s+=h[Math.floor(n/100)];n%=100;}if(n===15)s+='טו';else if(n===16)s+='טז';else{s+=t[Math.floor(n/10)];s+=o[n%10];}
  return s.length>1?s.slice(0,-1)+'״'+s.slice(-1):s+'׳';}
function dateText(isoDate){
  const p=/^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate||'');if(!p)return '';
  const d=new Date(+p[1],+p[2]-1,+p[3],12);
  const day='יום '+['ראשון','שני','שלישי','רביעי','חמישי','שישי','שבת'][d.getDay()],greg=+p[3]+'.'+ +p[2]+'.'+p[1];
  let heb='';try{const q=new Intl.DateTimeFormat('he-u-ca-hebrew',{day:'numeric',month:'long',year:'numeric'}).formatToParts(d),g=k=>q.find(x=>x.type===k).value;
    heb=gem(+g('day'))+' '+(/^ב/.test(g('month'))?'':'ב')+g('month')+' '+gem(+g('year')%1000);}catch(e){}
  return day+(heb?', '+heb:'')+' ('+greg+')';
}
/* גישה ל-Firestore בבקשות רגילות (REST), כמו בתקציב ובחנוכה. נטפרי חוסם את ערוץ הסנכרון של ספריית Firebase
   (Write/channel, שגיאה 418), ולכן אין כאן firebase-firestore. עדכונים מגיעים בשאילתה חוזרת. */
const NOW={now:1},now=()=>NOW;
const denied=e=>/permission-denied/.test((e&&e.code)||'');
const toV=v=>v===null?{nullValue:null}:typeof v==='boolean'?{booleanValue:v}:typeof v==='number'?(Number.isInteger(v)?{integerValue:String(v)}:{doubleValue:v}):typeof v==='string'?{stringValue:v}:Array.isArray(v)?{arrayValue:{values:v.map(toV)}}:{mapValue:{fields:toF(v)}};
const toF=o=>{const r={};Object.keys(o).forEach(k=>{if(o[k]!==undefined&&o[k]!==NOW)r[k]=toV(o[k]);});return r;};
const fromV=v=>'integerValue' in v?+v.integerValue:'doubleValue' in v?+v.doubleValue:'stringValue' in v?v.stringValue:'booleanValue' in v?v.booleanValue:'timestampValue' in v?v.timestampValue:'arrayValue' in v?(v.arrayValue.values||[]).map(fromV):'mapValue' in v?fromF(v.mapValue.fields):null;
const fromF=f=>{const r={};Object.keys(f||{}).forEach(k=>r[k]=fromV(f[k]));return r;};
function openFs(project,token){
  const ROOT='projects/'+project+'/databases/(default)/documents',HOST=window.__EMU__?'http://127.0.0.1:8080/v1/':'https://firestore.googleapis.com/v1/';
  async function rq(method,path,body){
    const h={};if(body)h['Content-Type']='application/json';
    const ab=new AbortController(),tm=setTimeout(()=>ab.abort(),20000);let r,j;
    try{const t=token&&await token();if(t)h.Authorization='Bearer '+t;
      r=await fetch(HOST+ROOT+path,{method,headers:h,body:body&&JSON.stringify(body),signal:ab.signal,cache:'no-store'});
      if(r.status===404&&method==='GET')return null;
      if(r.ok)return await r.json();
      j=await r.json().catch(()=>null);
    }catch(e){throw Object.assign(new Error('unavailable'),{code:'unavailable'});}finally{clearTimeout(tm);}
    const st=j&&(j.error||(j[0]&&j[0].error)||{}).status;
    const code=r.status===403?'permission-denied':r.status===409||st==='FAILED_PRECONDITION'||st==='NOT_FOUND'?'aborted':r.status===400||r.status===401?'invalid':'unavailable';
    throw Object.assign(new Error(code),{code});
  }
  const snap=(p,d)=>({id:p.split('/').pop(),ref:doc(p),exists:!!d,data:()=>d?fromF(d.fields):undefined,ut:d&&d.updateTime});
  const wr=(o)=>{
    if(o.t==='delete')return Object.assign({delete:ROOT+'/'+o.p},o.pre&&{currentDocument:o.pre});
    const w={update:{name:ROOT+'/'+o.p,fields:toF(o.d)}},ts=Object.keys(o.d).filter(k=>o.d[k]===NOW);
    if(ts.length)w.updateTransforms=ts.map(k=>({fieldPath:k,setToServerValue:'REQUEST_TIME'}));
    if(o.t==='update')w.updateMask={fieldPaths:Object.keys(o.d).filter(k=>o.d[k]!==NOW)};
    const pre=o.pre||(o.t==='update'?{exists:true}:null);if(pre)w.currentDocument=pre;
    return w;
  };
  const commit=ops=>ops.length?rq('POST',':commit',{writes:ops.map(wr)}):Promise.resolve();
  const doc=p=>({path:p,collection:c=>col(p+'/'+c),get:async()=>snap(p,await rq('GET','/'+p)),set:d=>commit([{t:'set',p,d}]),update:d=>commit([{t:'update',p,d}]),delete:()=>commit([{t:'delete',p}])});
  /* where: מסנן בפורמט structuredQuery */
  async function query(p,where){
    const i=p.lastIndexOf('/'),j=await rq('POST',(i<0?'':'/'+p.slice(0,i))+':runQuery',{structuredQuery:{from:[{collectionId:p.slice(i+1)}],where}});
    return {docs:(j||[]).filter(x=>x.document).map(x=>snap(x.document.name.slice(ROOT.length+1),x.document))};
  }
  const field=(f,op,value)=>({fieldFilter:{field:{fieldPath:f},op,value}});
  const col=p=>({doc:i=>doc(p+'/'+i),
    get:async()=>{const out=[];let t='';do{const j=await rq('GET','/'+p+'?pageSize=300'+(t?'&pageToken='+encodeURIComponent(t):''));((j&&j.documents)||[]).forEach(d=>out.push(snap(d.name.slice(ROOT.length+1),d)));t=j&&j.nextPageToken;}while(t);return {docs:out};},
    since:(f,time)=>query(p,field(f,'GREATER_THAN_OR_EQUAL',{timestampValue:time})),
    prefix:x=>query(p,{compositeFilter:{op:'AND',filters:[field('__name__','GREATER_THAN_OR_EQUAL',{referenceValue:ROOT+'/'+p+'/'+x}),field('__name__','LESS_THAN',{referenceValue:ROOT+'/'+p+'/'+x+'~'})]}})});
  const batch=()=>{const o=[];return {ops:o,set:(r,d)=>o.push({t:'set',p:r.path,d}),update:(r,d)=>o.push({t:'update',p:r.path,d}),delete:r=>o.push({t:'delete',p:r.path}),commit:()=>commit(o)};};
  /* כל מסמך שנקרא ואז נכתב חייב להישאר כמו שהיה, אחרת הכתיבה כולה נדחית */
  const runTransaction=async f=>{const b=batch(),seen={};b.get=async r=>{const s=await r.get();seen[r.path]=s.exists?{updateTime:s.ut}:{exists:false};return s;};
    await f(b);b.ops.forEach(o=>{if(seen[o.p])o.pre=seen[o.p];});
    try{await b.commit();}catch(e){throw e.code==='aborted'?new Error('הנתונים השתנו בינתיים. נסו שוב.'):e;}};
  return {doc,collection:col,batch,runTransaction};
}
