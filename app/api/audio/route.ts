import { env } from 'cloudflare:workers';
import { getSupabaseUser } from '../../supabase-auth';
export async function POST(request: Request) {
  const user=await getSupabaseUser(); if(!user)return Response.json({error:'Unauthorized'},{status:401});
  const form=await request.formData(),songId=String(form.get('songId')||''),file=form.get('file');
  if(!songId||!(file instanceof File))return Response.json({error:'Invalid upload'},{status:400});
  if(!['audio/mpeg','audio/mp3','audio/wav','audio/x-wav'].includes(file.type)&&! /\.(mp3|wav)$/i.test(file.name))return Response.json({error:'Only MP3 or WAV'},{status:415});
  if(file.size>100*1024*1024)return Response.json({error:'File is larger than 100 MB'},{status:413});
  const key=`songs/${songId}/${crypto.randomUUID()}-${file.name.replace(/[^a-zA-Z0-9._-]/g,'_')}`;
  const previous=await env.DB.prepare('SELECT audio_key FROM songs WHERE id=?').bind(songId).first<{audio_key:string|null}>();
  await env.FILES.put(key,file.stream(),{httpMetadata:{contentType:file.type||'application/octet-stream'}});
  await env.DB.prepare('UPDATE songs SET audio_name=?,audio_key=? WHERE id=?').bind(file.name,key,songId).run();
  if(previous?.audio_key&&previous.audio_key!==key)await env.FILES.delete(previous.audio_key);
  return Response.json({ok:true});
}
