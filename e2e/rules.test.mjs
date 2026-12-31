import { test, before, after } from 'node:test';import fs from 'node:fs';import {createRequire} from 'node:module';
const req=createRequire(process.env.SN+'/package.json');const { initializeTestEnvironment, assertSucceeds, assertFails } = req('@firebase/rules-unit-testing');const firebase=req('firebase/compat/app').default;req('firebase/compat/firestore');
let env;before(async()=>{env=await initializeTestEnvironment({projectId:'demo-nihul',firestore:{host:'127.0.0.1',port:8080,rules:fs.readFileSync(process.env.RULES,'utf8')}});});after(()=>env.cleanup());
const as=u=>env.authenticatedContext(u).firestore(),anon=()=>env.unauthenticatedContext().firestore();
test('נתוני התקציב נשארים חסומים לאורח',async()=>{for(const p of ['y/2026','ph/a','admins/U_ADMIN','hanuka/a'])await assertFails(anon().doc(p).get());});
// ---------- אסיפת הורים (meets): הורים בלי כניסה ----------
const MT = 'asefa/MeetTest0001/';
const bid = n => 'ParentBooking' + String(n).padStart(12, '0');
const stamp = () => firebaseTs();
function firebaseTs() { return firebase.firestore.FieldValue.serverTimestamp(); }
const MEET = { title: 'אסיפת הורים', date: '2027-01-12', from: 1020, to: 1230, step: 10, times: [1020, 1030, 1040], open: true,
  cls: { c1: { n: 'א', i: 0, g: 'c1', k: { k1: 'תלמיד א', k2: 'תלמיד ב' } }, c2: { n: 'ד', i: 1, g: 'c2', k: { k3: 'תלמיד ג' } }, c3: { n: 'ה', i: 2, g: 'c2', k: { k4: 'תלמיד ד' } } } };
async function freshMeet(over) {
  await env.withSecurityRulesDisabled(async ctx => {
    const db = ctx.firestore();
    for (const c of ['slots', 'own', 'kids', 'bk']) for (const d of (await db.collection(MT + c).get()).docs) await d.ref.delete();
    await db.doc(MT.slice(0, -1)).set(Object.assign({}, MEET, over)); await db.doc('admins/U_ADMIN').set({ role: 'owner' }); await db.doc('admins/U_TA').set({ role: 'member' });
  });
}
function book(db, b, c, k, g, t, skip = []) {
  const q = g + '_' + t, w = db.batch();
  if (!skip.includes('bk')) w.set(db.doc(MT + 'bk/' + b), { c, k, t, q, at: stamp() });
  if (!skip.includes('own')) w.set(db.doc(MT + 'own/' + q), { b });
  if (!skip.includes('slots')) w.set(db.doc(MT + 'slots/' + q), { x: 1 });
  if (!skip.includes('kids')) w.set(db.doc(MT + 'kids/' + k), { b });
  return w.commit();
}
function moveTo(db, b, q0, g, t, skip = []) {
  const q = g + '_' + t, w = db.batch();
  w.update(db.doc(MT + 'bk/' + b), { t, q, at: stamp() });
  if (!skip.includes('old')) { w.delete(db.doc(MT + 'own/' + q0)); w.delete(db.doc(MT + 'slots/' + q0)); }
  w.set(db.doc(MT + 'own/' + q), { b }); w.set(db.doc(MT + 'slots/' + q), { x: 1 });
  return w.commit();
}
test('אסיפת הורים: הורה קובע, משנה ומבטל; השעה הישנה משתחררת', async () => {
  await freshMeet(); const p = anon(), b = bid(1);
  await assertSucceeds(p.doc(MT.slice(0, -1)).get());
  await assertSucceeds(book(p, b, 'c1', 'k1', 'c1', 1020));
  await assertSucceeds(p.collection(MT + 'slots').get());
  await assertSucceeds(p.doc(MT + 'bk/' + b).get());
  await assertSucceeds(moveTo(p, b, 'c1_1020', 'c1', 1040));
  await assertSucceeds(book(p, bid(2), 'c1', 'k2', 'c1', 1020));
  const w = p.batch(); w.update(p.doc(MT + 'bk/' + b), { t: 0, q: '', at: stamp() });
  ['own/c1_1040', 'slots/c1_1040', 'kids/k1'].forEach(x => w.delete(p.doc(MT + x)));
  await assertSucceeds(w.commit());
  await assertSucceeds(book(p, bid(3), 'c1', 'k1', 'c1', 1040));
});
test('אסיפת הורים: שעה תפוסה, תלמיד שכבר נקבע לו, ולוח משותף — נחסמים; שני הורים יחד — רק אחד מצליח', async () => {
  await freshMeet(); const p = anon();
  await assertSucceeds(book(p, bid(1), 'c1', 'k1', 'c1', 1020));
  await assertFails(book(p, bid(2), 'c1', 'k2', 'c1', 1020));
  await assertFails(book(p, bid(3), 'c1', 'k1', 'c1', 1030));
  await assertSucceeds(book(p, bid(4), 'c2', 'k3', 'c2', 1020));
  await assertFails(book(p, bid(5), 'c3', 'k4', 'c2', 1020));
  await assertFails(moveTo(p, bid(1), 'c1_1020', 'c1', 1020));
  await freshMeet();
  const r = await Promise.allSettled([book(anon(), bid(6), 'c1', 'k1', 'c1', 1030), book(anon(), bid(7), 'c1', 'k2', 'c1', 1030)]);
  if (r.filter(x => x.status === 'fulfilled').length !== 1) throw new Error('בדיוק הורה אחד אמור להצליח');
});
test('אסיפת הורים: אי אפשר לזייף — כתיבה חלקית, שעה או כיתה לא נכונות, תפיסת שתי שעות', async () => {
  await freshMeet(); const p = anon();
  for (const s of ['bk', 'own', 'slots', 'kids']) await assertFails(book(p, bid(1), 'c1', 'k1', 'c1', 1020, [s]));
  await assertFails(book(p, bid(1), 'c1', 'k1', 'c1', 1025));
  await assertFails(book(p, bid(1), 'c1', 'k3', 'c1', 1020));
  await assertFails(book(p, bid(1), 'c1', 'k1', 'c2', 1020));
  await assertFails(book(p, 'short', 'c1', 'k1', 'c1', 1020));
  await assertSucceeds(book(p, bid(1), 'c1', 'k1', 'c1', 1020));
  await assertFails(moveTo(p, bid(1), 'c1_1020', 'c1', 1030, ['old']));
  await assertFails(p.doc(MT + 'slots/c1_1040').set({ x: 1 }));
  await assertFails(p.doc(MT + 'slots/c1_1020').delete());
  await assertFails(p.doc(MT + 'own/c1_1020').delete());
  await assertFails(p.doc(MT + 'kids/k1').delete());
});
test('אסיפת הורים: הורים ומורים לא רואים מי נרשם ולא משנים את האסיפה; אסיפה סגורה חסומה; מנהל — הכול', async () => {
  await freshMeet(); await assertSucceeds(book(anon(), bid(1), 'c1', 'k1', 'c1', 1020));
  for (const db of [anon(), as('U_TA')]) {
    for (const c of ['bk', 'own', 'kids']) await assertFails(db.collection(MT + c).get());
    await assertFails(db.doc(MT + 'own/c1_1020').get()); await assertFails(db.doc(MT + 'kids/k1').get());
    await assertFails(db.collection('asefa').get()); await assertFails(db.doc(MT.slice(0, -1)).update({ open: false }));
    await assertFails(db.doc(MT + 'bk/' + bid(1)).delete());
  }
  const ad = as('U_ADMIN');
  await assertSucceeds(ad.collection('asefa').get()); await assertSucceeds(ad.collection(MT + 'bk').get());
  await assertSucceeds(ad.doc(MT + 'own/c1_1030').set({ b: 'x' })); await assertSucceeds(ad.doc(MT + 'slots/c1_1030').set({ x: 1 }));
  const d = anon(), w2 = d.batch(); w2.delete(d.doc(MT + 'own/c1_1030')); w2.delete(d.doc(MT + 'slots/c1_1030'));
  await assertFails(w2.commit());
  await assertSucceeds(ad.doc(MT.slice(0, -1)).update({ open: false }));
  await assertFails(anon().doc(MT.slice(0, -1)).get()); await assertFails(anon().collection(MT + 'slots').get());
  await assertFails(book(anon(), bid(2), 'c1', 'k2', 'c1', 1040));
});
