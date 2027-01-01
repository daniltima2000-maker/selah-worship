import { cookies } from 'next/headers';

export const SUPABASE_URL = 'https://krseodesvmylmlpjubrj.supabase.co';
export const SUPABASE_KEY = 'sb_publishable_kFRDvyONw51UFqOPi3AeqA_cQuzAW3Z';
export const ACCESS_COOKIE = 'selah_access_token';
export const REFRESH_COOKIE = 'selah_refresh_token';

export type SelahUser = { userId: string; email: string; displayName: string };
const displayNames: Record<string,string> = {
  'arina@selah.team':'Арина','karina@selah.team':'Карина','anastasiya@selah.team':'Анастасия',
  'ivan@selah.team':'Иван','danil@selah.team':'Данил','pavel@selah.team':'Павел','konstantin@selah.team':'Константин','konstantin-sound@selah.team':'Константин — Звук',
};

export async function getSupabaseUser(): Promise<SelahUser|null> {
  const token=(await cookies()).get(ACCESS_COOKIE)?.value;
  if(!token)return null;
  try {
    const response=await fetch(`${SUPABASE_URL}/auth/v1/user`,{headers:{apikey:SUPABASE_KEY,authorization:`Bearer ${token}`},cache:'no-store'});
    if(!response.ok)return null;
    const user=await response.json() as {id?:string;email?:string};
    if(!user.id||!user.email)return null;
    const email=user.email.toLowerCase();
    return {userId:user.id,email,displayName:displayNames[email]||email.split('@')[0]};
  } catch { return null; }
}
export async function hasRefreshToken(){return Boolean((await cookies()).get(REFRESH_COOKIE)?.value)}
