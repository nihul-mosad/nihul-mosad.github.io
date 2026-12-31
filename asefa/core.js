'use strict';
/* אסיפת הורים — קוד משותף לדף ההורים (index.html) ולדף המנהל (admin.html).
   הנתונים: insts/{מוסד}/meets/{אסיפה} בפרויקט Firebase של ניהול המוסד. החוקים: firestore.rules במאגר nihul-mosad.
     {אסיפה}          כותרת, תאריך, שעות, כיתות ושמות התלמידים. נקרא בלי כניסה רק כשההרשמה פתוחה
     slots/{q}        השעה תפוסה (בלי שם). ציבורי
     own/{q}          {b} איזה שיבוץ מחזיק בשעה. מנהל בלבד
     kids/{k}         {b} נעילה: שיבוץ אחד לכל תלמיד. מנהל בלבד
     bk/{b}           {c,k,t,q,at} השיבוץ. המזהה אקראי ושמור רק אצל ההורה, והוא מה שמאפשר לו לשנות או לבטל
     priv/map         התאמה בין מזהי התלמידים כאן למזהים במערכת. מנהל בלבד
   q = {לוח שעות}_{דקות מחצות}. כיתות עם אותו מחנך יכולות לחלוק לוח שעות אחד. */
const FB_CONFIG={apiKey:"AIzaSyC1T3SBl84VJ9iMhXTgxpO2N0Vcw5VJpdk",authDomain:"nihul-mosad.firebaseapp.com",projectId:"nihul-mosad",
  storageBucket:"nihul-mosad.firebasestorage.app",messagingSenderId:"930039998457",appId:"1:930039998457:web:8d22bbc56c2feec9b2ff28"};
const $=id=>document.getElementById(id);
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function rnd(n){const A='ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789',a=new Uint8Array(n);crypto.getRandomValues(a);return Array.from(a,b=>A[b%A.length]).join('');}
const hm=t=>String(Math.floor(t/60)).padStart(2,'0')+':'+String(t%60).padStart(2,'0');
const toMin=s=>{const m=/^(\d{1,2}):(\d{2})/.exec(s||'');return m?+m[1]*60+ +m[2]:NaN;};
/* כל השעות שבהן פגישה שלמה נכנסת עד שעת הסיום */
function timesOf(from,to,step){const r=[];for(let t=from;t+step<=to;t+=step)r.push(t);return r;}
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
/* name: דף ההורים רץ תחת שם נפרד, כדי שלא ישתמש בכניסה של המנהל אם הוא מחובר באותו דפדפן */
function openFs(name){
  if(!window.firebase)return null;
  const app=name?firebase.initializeApp(FB_CONFIG,name):firebase.initializeApp(FB_CONFIG),fs=app.firestore();
  try{fs.settings({experimentalForceLongPolling:true,merge:true});}catch(e){}
  if(window.__EMU__)fs.useEmulator('127.0.0.1',8080);            // בדיקות אוטומטיות בלבד
  return {app,fs};
}
const now=()=>firebase.firestore.FieldValue.serverTimestamp();
const denied=e=>/permission-denied/.test((e&&e.code)||'');
