import { NextResponse } from 'next/server';
import { ACCESS_COOKIE,REFRESH_COOKIE } from '../../../supabase-auth';
export async function GET(request:Request){const response=NextResponse.redirect(new URL('/',request.url));response.cookies.delete(ACCESS_COOKIE);response.cookies.delete(REFRESH_COOKIE);return response}
