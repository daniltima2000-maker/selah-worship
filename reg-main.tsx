import { StrictMode, useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import Dashboard from './app/dashboard';
import PullToRefresh from './app/pull-to-refresh';
import { backend, hasSession, signIn } from './reg-supabase';
import './app/globals.css';
import "./app/refined-interface.css";

const members=[['arina','Арина — Барабаны'],['karina','Карина — Вокал'],['anastasiya','Анастасия — Вокал'],['ivan','Иван — Бас'],['danil','Данил — Клавиши'],['pavel','Павел — Лидер'],['konstantin','Константин — Слайды'],['konstantin-sound','Константин — Звук']];

function Login({onReady}:{onReady:()=>void}){const [login,setLogin]=useState('danil'),[password,setPassword]=useState(''),[error,setError]=useState(''),[busy,setBusy]=useState(false);return <main className="login-page"><section className="login-card"><img src="/selah-logo.png" alt="Selah Worship"/><p>Вход для worship-команды</p><form onSubmit={async e=>{e.preventDefault();setBusy(true);setError('');try{await signIn(login,password);onReady()}catch(error){setError(error instanceof Error?error.message:'Не удалось войти');setBusy(false)}}}><label>Логин<select value={login} onChange={e=>setLogin(e.target.value)}>{members.map(([value,label])=><option value={value} key={value}>{label}</option>)}</select></label><label>Пароль<input type="password" autoComplete="current-password" value={password} onChange={e=>setPassword(e.target.value)} required/></label>{error?<div className="login-error">{error}</div>:null}<button className="gold" disabled={busy}>{busy?'Входим…':'Войти'}</button></form></section></main>}

function App(){const [ready,setReady]=useState(hasSession());useEffect(()=>{const onExpired=()=>setReady(false);window.addEventListener('selah-session-expired',onExpired);return()=>window.removeEventListener('selah-session-expired',onExpired)},[]);return ready?<><PullToRefresh/><Dashboard backend={backend}/></>:<Login onReady={()=>setReady(true)}/>}

createRoot(document.getElementById('root')!).render(<StrictMode><App/></StrictMode>);
