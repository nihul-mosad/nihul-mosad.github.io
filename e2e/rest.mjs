// דימוי קטן של Firestore REST, לבדיקות מקומיות
const toV=v=>v===null?{nullValue:null}:typeof v==='boolean'?{booleanValue:v}:typeof v==='number'?{integerValue:String(v)}:typeof v==='string'?{stringValue:v}:Array.isArray(v)?{arrayValue:{values:v.map(toV)}}:v.__ts?{timestampValue:v.__ts}:{mapValue:{fields:toF(v)}};
const toF=o=>Object.fromEntries(Object.entries(o).map(([k,v])=>[k,toV(v)]));
const fromV=v=>'integerValue' in v?+v.integerValue:'stringValue' in v?v.stringValue:'booleanValue' in v?v.booleanValue:'timestampValue' in v?{__ts:v.timestampValue}:'arrayValue' in v?(v.arrayValue.values||[]).map(fromV):'mapValue' in v?fromF(v.mapValue.fields||{}):null;
const fromF=f=>Object.fromEntries(Object.entries(f||{}).map(([k,v])=>[k,fromV(v)]));
export function rest(D,UT,req){
  const u=new URL(req.url()),admin=!!req.headers().authorization,p0=decodeURIComponent(u.pathname).split('/documents')[1]||'';
  const J=(s,b)=>({status:s,contentType:'application/json',headers:{'access-control-allow-origin':'*','access-control-allow-headers':'*'},body:JSON.stringify(b)});
  if(req.method()==='OPTIONS')return J(200,{});
  const den=()=>J(403,{error:{status:'PERMISSION_DENIED'}}),out=k=>({name:decodeURIComponent(u.pathname).split('/v1/')[1].split('/documents')[0]+'/documents/'+k,fields:toF(D[k]),updateTime:UT[k]||'0'});
  const open=k=>admin||(D[k.split('/').slice(0,2).join('/')]||{}).open;
  if(p0===':commit'){const w=req.postDataJSON().writes;const N=x=>x.split('/documents/')[1];
    for(const x of w){const k=N(x.delete||x.update.name),c=x.currentDocument;if(!open(k))return den();if(!admin&&x.update&&!x.updateMask&&D[k]!==undefined)return den();
      if(c&&((c.exists===false&&D[k])||(c.exists===true&&!D[k])||(c.updateTime&&UT[k]!==c.updateTime)))return J(400,{error:{status:'FAILED_PRECONDITION'}});}
    for(const x of w){if(x.delete){delete D[N(x.delete)];continue;}const k=N(x.update.name),d=fromF(x.update.fields);(x.updateTransforms||[]).forEach(t=>d[t.fieldPath]={__ts:new Date().toISOString()});
      D[k]=x.updateMask?{...D[k],...d}:d;UT[k]=String(++rest.n);}return J(200,{});}
  if(p0.endsWith(':runQuery')){const q=req.postDataJSON().structuredQuery,base=p0.slice(1,-9)+'/'+q.from[0].collectionId;if(!open(base))return den();let ks=Object.keys(D).filter(k=>k.startsWith(base+'/'));const f=q.where;
    if(f.compositeFilter){const [a,b]=f.compositeFilter.filters.map(z=>z.fieldFilter.value.referenceValue.split('/documents/')[1]);ks=ks.filter(k=>k>=a&&k<b);}
    else ks=ks.filter(k=>(D[k].at||{}).__ts>=f.fieldFilter.value.timestampValue);return J(200,ks.length?ks.map(k=>({document:out(k)})):[{readTime:'x'}]);}
  const k=p0.slice(1),n=k.split('/').length;if(n%2){if(!admin)return den();return J(200,{documents:Object.keys(D).filter(x=>x.startsWith(k+'/')&&x.split('/').length===n+1).map(out)});}
  if(k.includes('/bk/')){return D[k]?J(200,out(k)):J(404,{});}
  if(!open(k))return den();return D[k]?J(200,out(k)):J(404,{});
}
rest.n=0;
