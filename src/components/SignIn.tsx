import { useState } from 'react'
import { Link } from '@tanstack/react-router'
import { authClient } from '~/lib/auth-client'
export function SignIn(){
 const [email,setEmail]=useState(''),[password,setPassword]=useState(''),[message,setMessage]=useState(''),[busy,setBusy]=useState(false)
 async function act(mode:'password'|'magic'|'reset'){
  setBusy(true);setMessage('')
  try{const result=mode==='password'?await authClient.signIn.email({email,password}):mode==='magic'?await authClient.signIn.magicLink({email,callbackURL:'/dashboard'}):await authClient.requestPasswordReset({email,redirectTo:`${location.origin}/reset-password`});if(result.error)throw new Error(result.error.message);if(mode==='password')location.assign('/dashboard');else setMessage('Check your email for the link.')}catch(e){setMessage(e instanceof Error?e.message:'Sign in failed')}finally{setBusy(false)}
 }
 return <form className="max-w-md mx-auto my-16 space-y-5 rounded-xl border p-8" onSubmit={e=>{e.preventDefault();void act('password')}}><h1 className="text-2xl font-semibold">Sign in to OpenKYC</h1><label className="block">Email<input className="mt-2 border rounded p-2 w-full" type="email" required value={email} onChange={e=>setEmail(e.target.value)}/></label><label className="block">Password<input className="mt-2 border rounded p-2 w-full" type="password" autoComplete="current-password" value={password} onChange={e=>setPassword(e.target.value)}/></label><button className="bg-black text-white rounded px-4 py-2" disabled={busy}>Sign in</button><div className="flex gap-4 text-sm"><button type="button" disabled={busy||!email} onClick={()=>void act('magic')}>Email a sign-in link</button><button type="button" disabled={busy||!email} onClick={()=>void act('reset')}>Reset password</button></div>{message&&<p role="status">{message}</p>}<p><Link to="/sign-up">Create an account</Link></p></form>
}
