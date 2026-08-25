import { env } from 'cloudflare:workers';
import { getSupabaseUser } from '../../../supabase-auth';
export async function GET(_request:Request,context:{params:Promise<{id:string}>}) {
  const user=await getSupabaseUser();if(!user)return new Response('Unauthorized',{status:401});
  const {id}=await context.params,row=await env.DB.prepare('SELECT audio_key FROM songs WHERE id=?').bind(id).first<{audio_key:string|null}>();
  if(!row?.audio_key)return new Response('Not found',{status:404});const object=await env.FILES.get(row.audio_key);if(!object)return new Response('Not found',{status:404});
  const headers=new Headers();object.writeHttpMetadata(headers);headers.set('etag',object.httpEtag);headers.set('cache-control','private, max-age=3600');return new Response(object.body,{headers});
}
