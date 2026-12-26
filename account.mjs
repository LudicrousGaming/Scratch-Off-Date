import {login, logout, getUser, handleAuthCallback, acceptInvite, updateUser, requestPasswordRecovery} from '@netlify/identity';
let invite=null, changing=false;
function render(user){
 profileUsername.value=user?.name||'';
 const choosing=!!invite||changing;
 accountEmail.textContent=user?.email||'Signed out';
 loginForm.hidden=!!user&&!choosing;accountTools.hidden=!user||choosing;
 emailLabel.hidden=choosing;email.required=!choosing;recover.hidden=choosing;
 pass.autocomplete=choosing?'new-password':'current-password';
 authSubmit.textContent=choosing?'Set password':'Sign in';
 pushDate.hidden=!user;cloudLogin.hidden=!!user;sharedTools.hidden=!user;
}
async function run(task){try{authStatus.textContent='';await task()}catch(e){authStatus.textContent=e.message||'Please try again.'}}
loginForm.onsubmit=e=>{e.preventDefault();run(async()=>{
 const user=invite?await acceptInvite(invite,pass.value):changing?await updateUser({password:pass.value}):await login(email.value.trim(),pass.value);
 pass.value='';invite=null;changing=false;render(user||await getUser());authStatus.textContent='Account ready.';if(cloud.open)await listShared()
})};
usernameForm.onsubmit=event=>{
 event.preventDefault();
 const name=profileUsername.value.trim();
 if(!name){authStatus.textContent='Enter a username.';profileUsername.focus();return}
 saveUsername.disabled=true;
 run(async()=>{
  try{
   await updateUser({data:{full_name:name}});
   profileUsername.value=name;
   authStatus.textContent='Username saved.';
  }finally{saveUsername.disabled=false}
 });
};
editPassword.onclick=()=>run(async()=>{changing=true;render(await getUser());pass.focus()});
recover.onclick=()=>run(async()=>{if(!email.value||!email.reportValidity()){email.focus();return}await requestPasswordRecovery(email.value.trim());authStatus.textContent='Check your inbox for a password reset link.'});
signout.onclick=()=>run(async()=>{await logout();invite=null;changing=false;pass.value='';cloudList.replaceChildren();draw();render(null);authStatus.textContent='Signed out.'});
run(async()=>{
 const callback=location.hash.startsWith('#ticket=')?null:await handleAuthCallback();
 invite=callback?.type==='invite'?callback.token:null;changing=callback?.type==='recovery';
 render(await getUser());if(invite||changing){settings.showModal();authStatus.textContent='Choose your password to continue.'}
});
