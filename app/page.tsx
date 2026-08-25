import { getSupabaseUser } from './supabase-auth';
import Dashboard from './dashboard';
import Login from './login';
export const dynamic = 'force-dynamic';
export default async function Home(){const user=await getSupabaseUser();return user?<Dashboard userName={user.displayName} signOutPath="/api/auth/logout"/>:<Login/>}
