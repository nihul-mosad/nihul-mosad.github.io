(()=>{const E=c=>Object.assign(new Error(c),{code:c});window.firebase={initializeApp:o=>{let user=null;const mk=u=>({uid:u,getIdToken:async()=>'T'});
const auth={get currentUser(){return user},onAuthStateChanged:cb=>{setTimeout(()=>cb(user),0);return()=>{}},setPersistence:async()=>{},sendPasswordResetEmail:async()=>{},signInWithEmailAndPassword:async(e,p)=>{const u=await __db('login',[e,p]);if(!u)throw E('auth/invalid-credential');user=mk(u);}};
return{options:o,auth:()=>auth}}};})();
