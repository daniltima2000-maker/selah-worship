import type { DashboardBackend, Data, Song } from './app/dashboard';
import {isBridgeController} from './app/service-playback';
import {findSongByReference} from './app/song-matching';

const URL='https://krseodesvmylmlpjubrj.supabase.co';
const KEY='sb_publishable_kFRDvyONw51UFqOPi3AeqA_cQuzAW3Z';
const abletonBroadcastUrl=(event:'ableton_song'|'ableton_stop')=>`${URL}/realtime/v1/api/broadcast/selah-ableton/events/${event}`;
const SESSION_KEY='selah_supabase_session';
const AUDIO_API='/audio-api.php';
const SUPABASE_PROXY='/supabase-proxy.php';
const ABLETON_COMMAND_ID='00000000-0000-0000-0000-000000000001',ABLETON_COMMAND_TITLE='__ableton_next__';
const audioUrlCache=new Map<string,{url:string;expires:number}>();
type Session={access_token:string;refresh_token:string;expires_at:number;user:{id:string;email:string}};
const displayNames:Record<string,string>={'arina@selah.team':'Арина','karina@selah.team':'Карина','anastasiya@selah.team':'Анастасия','ivan@selah.team':'Иван','danil@selah.team':'Данил','pavel@selah.team':'Павел','konstantin@selah.team':'Константин','konstantin-sound@selah.team':'Константин — Звук'};
let session:Session|null=(()=>{try{return JSON.parse(localStorage.getItem(SESSION_KEY)||'null')}catch{return null}})();
const saveSession=(value:Session|null)=>{session=value;if(value)localStorage.setItem(SESSION_KEY,JSON.stringify(value));else localStorage.removeItem(SESSION_KEY)};
export const hasSession=()=>Boolean(session?.refresh_token);
const proxyUrl=(path:string)=>`${SUPABASE_PROXY}?path=${encodeURIComponent(path)}`;
async function tokenRequest(body:Record<string,string>,grant:string){const response=await fetch(proxyUrl(`/auth/v1/token?grant_type=${grant}`),{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body)});const data=await response.json() as Omit<Session,'expires_at'>&{expires_in?:number;error_description?:string;msg?:string};if(!response.ok)throw new Error(data.error_description||data.msg||'Неверный логин или пароль');saveSession({...data,expires_at:Date.now()+Number(data.expires_in||3600)*1000});return session!}
export async function signIn(login:string,password:string){return tokenRequest({email:`${login.toLowerCase()}@selah.team`,password},'password')}
async function validSession(){if(!session)throw new Error('Unauthorized');if(session.expires_at-Date.now()<60000){try{await tokenRequest({refresh_token:session.refresh_token},'refresh_token')}catch{saveSession(null);window.dispatchEvent(new Event('selah-session-expired'));throw new Error('Сессия истекла')}}return session!}
async function api(path:string,init:RequestInit={}){const current=await validSession();const response=await fetch(proxyUrl(path),{...init,headers:{'X-Selah-Authorization':`Bearer ${current.access_token}`,'content-type':'application/json',...(init.headers||{})}});if(response.status===401){saveSession(null);window.dispatchEvent(new Event('selah-session-expired'))}if(!response.ok)throw new Error((await response.text())||`Ошибка ${response.status}`);if(response.status===204)return null;const text=await response.text();return text?JSON.parse(text):null}
const rest=(table:string,query='')=>api(`/rest/v1/${table}?${query}`);
const upsert=(table:string,rows:unknown,onConflict='id')=>api(`/rest/v1/${table}?on_conflict=${onConflict}`,{method:'POST',headers:{Prefer:'resolution=merge-duplicates,return=minimal'},body:JSON.stringify(rows)});
const remove=(table:string,query:string)=>api(`/rest/v1/${table}?${query}`,{method:'DELETE'});
const now=()=>Date.now(),uuid=()=>crypto.randomUUID();

async function ensureMember(){const current=await validSession(),email=current.user.email.toLowerCase();let rows=await rest('team_members',`user_id=eq.${current.user.id}&select=user_id,email,name,role`);if(!rows.length){const role=email==='pavel@selah.team'?'leader':email==='danil@selah.team'?'editor':'member';await upsert('team_members',{user_id:current.user.id,email,name:displayNames[email]||email.split('@')[0],role,created_at:now()},'user_id');rows=await rest('team_members',`user_id=eq.${current.user.id}&select=user_id,email,name,role`)}if(email==='pavel@selah.team')rows[0].role='leader';if(email==='danil@selah.team')rows[0].role='editor';return rows[0]}
async function audioApi(body:Record<string,unknown>){const current=await validSession();const response=await fetch(AUDIO_API,{method:'POST',headers:{'X-Selah-Authorization':`Bearer ${current.access_token}`,'content-type':'application/json'},body:JSON.stringify(body)});const data=await response.json().catch(()=>({}));if(!response.ok)throw new Error(data.error||'Ошибка аудиохранилища');return data}
async function removeAudio(key:string){audioUrlCache.delete(key);if(key.startsWith('yc:')){const result=await audioApi({action:'sign-delete',key:key.slice(3)});await fetch(result.url,{method:'DELETE'}).catch(()=>{});return}await api(`/storage/v1/object/song-audio/${encodeURI(key)}`,{method:'DELETE'}).catch(()=>{})}
async function signedAudio(song:Song){if(!song.audio_key)return song;const cached=audioUrlCache.get(song.audio_key);if(cached&&cached.expires>Date.now())return {...song,audio_url:cached.url};try{let url:string;if(song.audio_key.startsWith('yc:')){const result=await audioApi({action:'sign-download',key:song.audio_key.slice(3)});url=result.url}else{const result=await api(`/storage/v1/object/sign/song-audio/${encodeURI(song.audio_key)}`,{method:'POST',body:JSON.stringify({expiresIn:3600})});url=`${URL}/storage/v1${result.signedURL}`}audioUrlCache.set(song.audio_key,{url,expires:Date.now()+50*60*1000});return {...song,audio_url:url}}catch{return song}}
async function load():Promise<Data>{
  const current=await validSession(),member=await ensureMember();
  const [songRows,events,settings,notes,announcements,songNotes]=await Promise.all([
    rest('songs','select=*&order=title.asc'),
    rest('events','select=*&order=created_at.desc,id.asc'),
    rest('song_settings',`select=song_id,display_key,capo&user_id=eq.${current.user.id}`),
    rest('notes',`select=*&user_id=eq.${current.user.id}&order=created_at.desc`),
    rest('announcements','select=*&order=created_at.desc'),
    rest('song_notes',`select=song_id,body&user_id=eq.${current.user.id}`),
  ]);
  const songs=await Promise.all(songRows.map(signedAudio));
  const resolvedEvents=events.map((event:{setlist_json:string;vocalists_json:string})=>{
    try{
      const setlist=(JSON.parse(event.setlist_json) as string[]).map(reference=>findSongByReference(songs,reference)?.title||reference);
      const vocals=JSON.parse(event.vocalists_json) as Record<string,string>;
      const resolvedVocals=Object.fromEntries(Object.entries(vocals).map(([reference,vocalist])=>[findSongByReference(songs,reference)?.title||reference,vocalist]));
      return {...event,setlist_json:JSON.stringify(setlist),vocalists_json:JSON.stringify(resolvedVocals)};
    }catch{return event}
  });
  return {member,songs,events:resolvedEvents,settings,notes,announcements:announcements.filter((x:{title:string})=>x.title!==ABLETON_COMMAND_TITLE),songNotes};
}
async function post(body:any){const current=await validSession(),action=String(body.action||'');if(action==='abletonSong'||action==='abletonStop'){if(!isBridgeController(current.user.email))throw new Error('Нет доступа к управлению плейбэком');if(action==='abletonSong'&&(!Number.isInteger(body.song)||body.song<1||body.song>9))throw new Error('Номер песни должен быть от 1 до 9');const event=action==='abletonStop'?'ableton_stop':'ableton_song';let response:Response;try{response=await fetch(abletonBroadcastUrl(event),{method:'POST',headers:{apikey:KEY,Authorization:'Bearer '+current.access_token,'content-type':'application/json'},body:JSON.stringify({command:uuid(),sentAt:Date.now(),sender:current.user.email,...(action==='abletonSong'?{song:body.song}:{})}),signal:AbortSignal.timeout(8000)})}catch{throw new Error('Нет подтверждения отправки. Проверьте Live и соединение Bridge перед повтором.')}if(!response.ok)throw new Error('Не удалось отправить команду в Bridge. Проверьте соединение.');return}if(action==='saveSong'){const s=body.song,id=s.id||uuid();return upsert('songs',{id,title:s.title||'',song_key:s.song_key||'C',lyrics:s.lyrics||'',parts:s.parts||'',created_at:now()})}if(action==='deleteSong'){const rows=await rest('songs',`id=eq.${body.id}&select=audio_key`);if(rows[0]?.audio_key)await removeAudio(rows[0].audio_key);await Promise.all([remove('songs',`id=eq.${body.id}`),remove('song_settings',`song_id=eq.${body.id}`),remove('song_notes',`song_id=eq.${body.id}`)]);return}if(action==='saveSetting')return upsert('song_settings',{id:`${current.user.id}:${body.songId}`,user_id:current.user.id,song_id:body.songId,display_key:body.displayKey||'C',capo:Number(body.capo||0)},'id');if(action==='saveEvent'){const e=body.event,id=e.id||uuid();const row={title:String(e.title || '').trim() || 'СЛУЖЕНИЕ',setlist_json:JSON.stringify(e.setlist||[]),vocalists_json:JSON.stringify(e.vocalists||{}),team_message:e.team_message||''};
    if(e.id) return api('/rest/v1/events?id=eq.'+encodeURIComponent(id),{method:'PATCH',headers:{Prefer:'return=minimal'},body:JSON.stringify(row)});
    // The deployed legacy schema requires a PostgreSQL DATE. "infinity" represents an unscheduled event.
    return api('/rest/v1/events',{method:'POST',headers:{Prefer:'return=minimal'},body:JSON.stringify({...row,id,event_date:'infinity',details:'',created_at:now()})});}if(action==='deleteEvent')return remove('events',`id=eq.${body.id}`);if(action==='saveNote'){const n=body.note,id=n.id||uuid();return upsert('notes',{id,user_id:current.user.id,title:n.title||'',body:n.body||'',created_at:now()})}if(action==='deleteNote')return remove('notes',`id=eq.${body.id}&user_id=eq.${current.user.id}`);if(action==='saveAnnouncement'){const item=body.item,id=item.id||uuid();return upsert('announcements',{id,title:item.title||'',body:item.body||'',author:displayNames[current.user.email.toLowerCase()]||current.user.email,created_at:now()})}if(action==='deleteAnnouncement')return remove('announcements',`id=eq.${body.id}`);if(action==='saveSongNote')return upsert('song_notes',{id:`${current.user.id}:${body.songId}`,user_id:current.user.id,song_id:body.songId,body:body.text||''});throw new Error('Неизвестное действие')}
async function uploadAudio(songId:string,file:File){if(file.size>100*1024*1024)throw new Error('Файл больше 100 МБ');if(!/\.(mp3|wav)$/i.test(file.name)&&!['audio/mpeg','audio/mp3','audio/wav','audio/x-wav'].includes(file.type))throw new Error('Поддерживаются только MP3 и WAV');const old=await rest('songs',`id=eq.${songId}&select=audio_key`);const signed=await audioApi({action:'sign-upload',songId,filename:file.name,contentType:file.type||'application/octet-stream'});const response=await fetch(signed.url,{method:'PUT',headers:{'content-type':file.type||'application/octet-stream'},body:file});if(!response.ok)throw new Error('Не удалось загрузить аудиофайл');await api(`/rest/v1/songs?id=eq.${songId}`,{method:'PATCH',headers:{Prefer:'return=minimal'},body:JSON.stringify({audio_name:file.name,audio_key:`yc:${signed.key}`})});if(old[0]?.audio_key)await removeAudio(old[0].audio_key)}
async function signOut(){saveSession(null);window.dispatchEvent(new Event('selah-session-expired'))}
export const backend:DashboardBackend={load,post,uploadAudio,signOut};
