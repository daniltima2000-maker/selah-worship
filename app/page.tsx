import { getSupabaseUser, hasRefreshToken } from './supabase-auth';
import Dashboard from './dashboard';
import PullToRefresh from './pull-to-refresh';
import Login from './login';
import SessionRefresh from './session-refresh';
export const dynamic = 'force-dynamic';
export default async function Home(){const user=await getSupabaseUser();if(user)return <><PullToRefresh/><Dashboard userName={user.displayName} signOutPath="/api/auth/logout"/></>;return await hasRefreshToken()?<SessionRefresh/>:<Login/>}
