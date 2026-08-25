'use client';
import { useEffect } from 'react';
export default function SessionRefresh(){useEffect(()=>{fetch('/api/auth/refresh',{method:'POST'}).then(r=>r.ok?location.reload():location.replace('/api/auth/logout'))},[]);return <div className="loading"><img src="/selah-logo.png" alt="Selah Worship"/><p>Восстанавливаем вход…</p></div>}
