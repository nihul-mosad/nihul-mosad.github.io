// EMU=1: מול האמולטור עם החוקים האמיתיים. בלי: מאגר מדומה.
import {rest} from './rest.mjs';import http from 'node:http';import fs from 'node:fs';import path from 'node:path';import {createRequire} from 'node:module';import {pathToFileURL} from 'node:url';
const SN=process.env.SN,SITE=process.env.SITE,EMU=!!process.env.EMU,OUT=process.env.OUT||'/tmp/e2e/shots';
const req=createRequire(SN+'/package.json');const {chromium}=req('playwright');
const {buildSeed,USERS}=await import(pathToFileURL(SN+'/seed.mjs'));fs.mkdirSync(OUT,{recursive:true});
let env;if(EMU){const r=await (await import(pathToFileURL(SN+'/seed-emulator.mjs'))).seedEmulator();env=r.env;const u=r.uidMap.U_ADMIN;await env.withSecurityRulesDisabled(c=>c.firestore().doc('admins/'+u).set({role:'owner'}));}
const srv=http.createServer((q,r)=>{let p=path.join(SITE,decodeURIComponent(q.url.split('?')[0]));if(p.endsWith('/'))p+='index.html';if(!fs.existsSync(p)){r.writeHead(404);return r.end();}
  r.writeHead(200,{'content-type':{'.html':'text/html; charset=utf-8','.js':'text/javascript','.css':'text/css','.png':'image/png'}[path.extname(p)]||'x/x'});let b=fs.readFileSync(p);if(/core\.js$|names\.html$/.test(p))b=String(b).replace(/projectId:"nihul-\w+"/g,'projectId:"demo-nihul"');r.end(b);}).listen(0,'127.0.0.1');
await new Promise(r=>srv.on('listening',r));const URL0='http://127.0.0.1:'+srv.address().port+'/asefa/';
const br=await chromium.launch({executablePath:process.env.CHROME||undefined,env:{...process.env,LANG:'C.UTF-8'}});const errs=[];
const UT={};let OFF=false;const store={docs:{},users:{}};if(!EMU){const s=buildSeed();store.docs=s.docs;store.users=s.users;}
const fake=fs.readFileSync(new URL('./fake.js',import.meta.url),'utf8');
async function ctx(w,h,mobile){const c=await br.newContext({viewport:{width:w,height:h},isMobile:!!mobile,hasTouch:!!mobile,locale:'he-IL',timezoneId:'Asia/Jerusalem'});
  if(!EMU){await c.exposeFunction('__db',(op,a)=>{const D=store.docs;
    if(op==='login')return store.users[a[0]]&&store.users[a[0]].password===a[1]?store.users[a[0]].uid:null;});}
  await c.addInitScript(e=>{if(e)window.__EMU__=1;localStorage.setItem('tt:inst','demo');},EMU);
  await c.route(/^https?:\/\/(?!127\.0\.0\.1)/,r=>{if(/firestore\.googleapis/.test(r.request().url())){if(/channel/.test(r.request().url()))errs.push('ערוץ חסום בנטפרי');return EMU?r.abort():OFF?r.abort():r.fulfill(rest(store.docs,UT,r.request()));}const m=/firebasejs\/[^/]+\/(.+)$/.exec(r.request().url());
    if(!m)return r.abort();if(EMU)return r.fulfill({contentType:'text/javascript',body:fs.readFileSync(SN+'/node_modules/firebase/'+m[1])});
    return r.fulfill({contentType:'text/javascript',body:m[1].includes('app-compat')?fake:''});});
  const p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));p.on('dialog',d=>d.accept());return p;}
const ok=(c,m)=>{if(!c)throw new Error('נכשל: '+m);console.log('✓',m);};
const shot=(p,n)=>p.screenshot({path:OUT+'/'+n+'.png',fullPage:true});
const sees=(p,t)=>p.getByText(t,{exact:false}).first().waitFor({timeout:12000});
try{
const A=await ctx(1200,900);await A.goto(URL0+'admin.html');await A.fill('#lu',USERS.admin.email);await A.fill('#lp',USERS.admin.password);await A.click('[data-a=forgot]');await sees(A,'נשלח אליה מייל');await A.waitForFunction(()=>!S.busy);ok(true,'שכחתי סיסמה');await shot(A,'a0');await A.click('#lb');
await sees(A,'עוד אין אסיפות');await A.getByText('אסיפה חדשה').first().click();await A.waitForSelector('#f-date');
await A.fill('#f-date','2027-01-12');ok(await A.locator('[data-nm]').count()===5,'בלי ניהול המוסד: חמש כיתות להדבקה');await A.fill('[data-nm="0"]','ראשון\nשני');await shot(A,'a1b');
await A.click('[data-a=save]');await sees(A,'אין שמות');await A.click('[data-a=pull]');await sees(A,'לא נמצאה כניסה');ok(true,'הודעה כשאין כניסה לניהול המוסד');
await A.evaluate(([e,p])=>NM.contentWindow.nmAuth.signInWithEmailAndPassword(e,p),[USERS.admin.email,USERS.admin.password]);await A.click('[data-a=pull]');await A.waitForFunction(()=>S.f.cl.length===3&&!S.busy);ok(await A.inputValue('#f-date')==='2027-01-12','משיכת שמות מניהול המוסד');await A.selectOption('[data-sh="2"]','1');await shot(A,'a1');await A.click('[data-a=save]');
await A.waitForSelector('.linkbox');const link=(await A.textContent('.linkbox')).trim();ok(/\?m=\w{16}$/.test(link),'קישור '+link);await shot(A,'a2');
const url=URL0+link.slice(link.indexOf('?'));
const P=await ctx(375,740,1);await P.goto(url);await sees(P,'באיזו כיתה');await shot(P,'p1');
await P.click('[data-c=c1]');await sees(P,'אני ההורה של');await shot(P,'p2');await P.locator('[data-k]').first().click();
await P.click('[data-t="1040"]');await P.screenshot({path:OUT+'/p3.png'});
const Q=await ctx(375,740,1);await Q.goto(url);await Q.click('[data-c=c1]');await Q.locator('[data-k]').nth(1).click();await Q.click('[data-t="1040"]');
await Promise.all([P.click('#save'),Q.click('#save')]);
await P.waitForFunction(()=>!BUSY&&(MINE.length||document.getElementById('err').textContent));await Q.waitForFunction(()=>!BUSY&&(MINE.length||document.getElementById('err').textContent));
const w=[await P.evaluate(()=>MINE.length),await Q.evaluate(()=>MINE.length)];ok(w[0]+w[1]===1,'שתי שמירות באותו רגע: רק אחת הצליחה '+w);
const [W,L]=w[0]?[P,Q]:[Q,P];await sees(W,'השעה שלכם נשמרה');await shot(W,'p4');await shot(L,'p5');ok((await L.textContent('#err')).includes('נתפסה'),'המפסיד קיבל הודעה');
await L.evaluate(()=>poll());ok(await L.locator('[data-t="1040"]').isDisabled(),'17:20 מוצג משובץ');
await L.click('[data-t="1050"]');await L.click('#save');await sees(L,'השעה שלכם נשמרה');
await W.getByText('שינוי שעה').click();await W.click('[data-t="1100"]');await shot(W,'p6');await W.click('#save');await W.waitForFunction(()=>MINE[0].t===1100&&!BUSY);ok(true,'שינוי שעה');
const X=await ctx(375,740,1);await X.goto(url);await X.click('[data-c=c1]');await X.locator('[data-k]').first().click();await X.locator('[data-t="1040"]').waitFor();ok(await X.locator('[data-t="1040"]').isEnabled(),'השעה הישנה התפנתה');
await X.click('[data-t="1040"]');await X.click('#save');await sees(X,'כבר נקבעה שעה');ok(true,'תלמיד שכבר נקבע לו נחסם ממכשיר אחר');
// לוח משותף
await X.click('[data-a=c]');await X.click('[data-c=c2]');await X.locator('[data-k]').first().click();await X.click('[data-t="1020"]');await X.click('#save');await sees(X,'השעה שלכם נשמרה');
await X.click('[data-a=add]');await X.click('[data-c=c3]');await X.locator('[data-k]').first().click();await X.locator('[data-t="1020"]').waitFor();ok(await X.locator('[data-t="1020"]').isDisabled(),'לוח משותף: תפוס גם בכיתה השנייה');await X.click('[data-t="1030"]');await X.click('#save');await X.waitForFunction(()=>MINE.length===2&&!MINE[1].pend&&!BUSY);await shot(X,'p7');
await X.reload();await sees(X,'השעה שלכם נשמרה');ok(await X.locator('.mine').count()===2,'השיבוצים נשארים אחרי רענון');
// דשבורד
await A.waitForFunction(()=>live().length===4);await A.selectOption('[data-as="1020"]',{index:1});await A.waitForFunction(()=>live().length===5&&!S.busy);ok(true,'שיבוץ ידני');
await A.locator('[data-a=block]').first().click();await A.waitForFunction(()=>Object.values(S.own).includes('x')&&!S.busy);
await A.click('[data-a=ask]');await A.selectOption('[data-mv]',{index:3});await A.waitForFunction(()=>!S.busy&&live().length===5);
await A.waitForTimeout(500);await shot(A,'a3');
await A.evaluate(()=>{window.print=()=>{window.__p=1;};});await A.click('[data-a=pall]');await A.waitForFunction(()=>window.__p);await A.pdf({path:OUT+'/print.pdf',preferCSSPageSize:true,printBackground:false});ok(true,'הדפסה');
await A.click('[data-a=edit]');const ta=await A.inputValue('[data-nm="0"]');await A.fill('[data-nm="0"]',ta.replace('כהן אברהם\n','')+'\nתלמיד חדש');await shot(A,'a5');await A.click('[data-a=save]');await sees(A,'נשארו ברשימה');await A.waitForFunction(()=>live().length===5&&Object.values(S.m.cls.c1.k).length===5);ok(true,'עריכת שמות שומרת על השיבוצים');
await X.locator('[data-a=cancel]').first().click();await X.waitForFunction(()=>MINE.length===1&&!BUSY);await A.waitForFunction(()=>live().length===4);ok(true,'ביטול הורה מתעדכן בדשבורד');
// צמצום שעות
await A.click('[data-a=edit]');await A.click('[data-a=shrink]');await shot(A,'n1');ok(await A.inputValue('[data-ce="0"]')==='18:10','צמצום לפי 5 תלמידים + 2');await A.click('[data-a=save]');await A.waitForSelector('[data-a=edit]');
const Z=await ctx(375,740,1);await Z.goto(url);await Z.click('[data-c=c1]');await Z.locator('[data-k]').first().click();await Z.locator('[data-t]').first().waitFor();ok(await Z.locator('[data-t]').count()===7,'הורה רואה רק את השעות המצומצמות');ok(await A.evaluate(()=>{const d=boardData(boards()[0]);return Object.keys(d.at).every(t=>d.ts.includes(+t));}),'שיבוץ מחוץ לטווח נשאר בלוח');
// זימון אישי
const opt=await A.locator('[data-inv] option').nth(1).getAttribute('value');await A.selectOption('[data-inv]',opt);await A.waitForSelector('#v-from');const vf=await A.inputValue('#v-from');await shot(A,'n2');
await A.fill('#v-from','17:00');await A.click('[data-a=isave]');await sees(A,'חופפות לשעות הרגילות');await A.fill('#v-from',vf);await A.click('[data-a=isave]');await A.waitForSelector('[data-a=icopy]');ok(true,'זימון נוצר ב-'+vf);
const ms=await A.evaluate(()=>{const v=S.inv[0];return [invMsg(v,v.inv.a),invMsg(v,v.inv.b)];});const lk=ms.map(x=>URL0+/asefa\/(\S+)/.exec(x)[1]);
const F=await ctx(375,740,1),G=await ctx(375,740,1);await F.goto(lk[0]);await F.locator('[data-t]').first().waitFor();await shot(F,'n3');const t0=await F.locator('[data-t]').first().getAttribute('data-t');await F.locator('[data-t]').first().click();await F.click('#save');await sees(F,'השעה שלכם נשמרה');await shot(F,'n4');
await G.goto(lk[1]);await G.locator('[data-t]').first().waitFor();ok(await G.locator('[data-t="'+t0+'"]').count()===0&&!(await G.textContent('main')).includes('משובץ'),'ההורה השני לא רואה את השעה של הראשון');await G.locator('[data-t]').first().click();await G.click('#save');await sees(G,'השעה שלכם נשמרה');
await F.getByText('שינוי שעה').click();await F.locator('[data-t]').first().click();await F.click('#save');await F.waitForFunction(o=>!BUSY&&MINE[0].t!==+o,t0);ok(true,'שינוי שעה בזימון אישי');
await A.evaluate(()=>invites().then(render));ok(await A.locator('.who b').count()===2,'שתי השעות בדשבורד');await shot(A,'n5');await A.evaluate(()=>{window.__p=0;});await A.click('[data-a=iprint]');await A.waitForFunction(()=>window.__p);await A.pdf({path:OUT+'/print2.pdf',preferCSSPageSize:true});
await Z.reload();await sees(Z,'באיזו כיתה');ok(!(await Z.evaluate(()=>JSON.stringify(M))).includes('inv'),'אין זכר לזימון בקישור הכללי');
await A.click('[data-a=list]');await sees(A,'אסיפה חדשה');ok(await A.locator('[data-a=open]').count()===1,'הזימון לא מופיע כאסיפה');await A.click('[data-a=open]');await A.waitForSelector('[data-a=toggle]');
{await A.click('[data-a=toggle]');await X.evaluate(()=>poll());await A.getByText('פתיחת ההרשמה').waitFor();await X.evaluate(()=>poll());await sees(X,'ההרשמה סגורה');ok(true,'סגירת ההרשמה');await shot(X,'p8');}
const mob=await A.context().newPage();await mob.setViewportSize({width:390,height:800});
await A.setViewportSize({width:390,height:800});await shot(A,'a4');ok(await A.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'דשבורד בטלפון בלי גלילה לצדדים');
if(!EMU){OFF=true;await A.click('[data-a=list]');await A.getByText('אין חיבור לשרת').first().waitFor();ok(!(await A.textContent('#app')).includes('עוד אין אסיפות'),'בלי חיבור: שגיאה, לא רשימה ריקה');OFF=false;await A.reload();await A.fill('#lu',USERS.admin.email);await A.fill('#lp',USERS.admin.password);await A.click('#lb');await A.click('[data-a=open]');await A.waitForSelector('[data-a=wipe]');}
await A.click('[data-a=wipe]');await sees(A,'עוד אין אסיפות');ok(true,'מחיקה');
ok(!errs.length,'בלי שגיאות JavaScript '+errs);
}catch(e){console.log('ERR',e.message,errs);for(const c of br.contexts())for(const p of c.pages()){console.log('---',await p.evaluate(()=>document.body.innerText.slice(0,500)).catch(()=>''));}process.exitCode=1;}
await br.close();srv.close();if(env)await env.cleanup();process.exit();
