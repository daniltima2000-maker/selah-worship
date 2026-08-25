import { env } from 'cloudflare:workers';
import { getSupabaseUser } from '../../supabase-auth';

async function initialize() {
  const db = env.DB;
  await db.batch([
    db.prepare("CREATE TABLE IF NOT EXISTS team_members (user_id TEXT PRIMARY KEY, email TEXT NOT NULL, name TEXT NOT NULL, role TEXT NOT NULL DEFAULT 'member', created_at INTEGER NOT NULL)"),
    db.prepare("CREATE TABLE IF NOT EXISTS songs (id TEXT PRIMARY KEY, title TEXT NOT NULL, song_key TEXT NOT NULL, lyrics TEXT NOT NULL, parts TEXT NOT NULL DEFAULT '', audio_name TEXT, audio_key TEXT, created_at INTEGER NOT NULL)"),
    db.prepare("CREATE TABLE IF NOT EXISTS events (id TEXT PRIMARY KEY, title TEXT NOT NULL, event_date TEXT NOT NULL, details TEXT NOT NULL, setlist_json TEXT NOT NULL DEFAULT '[]', vocalists_json TEXT NOT NULL DEFAULT '{}', team_message TEXT NOT NULL DEFAULT '', created_at INTEGER NOT NULL)"),
    db.prepare("CREATE TABLE IF NOT EXISTS song_settings (id TEXT PRIMARY KEY, user_id TEXT NOT NULL, song_id TEXT NOT NULL, display_key TEXT NOT NULL, capo INTEGER NOT NULL DEFAULT 0)"),
    db.prepare("CREATE TABLE IF NOT EXISTS notes (id TEXT PRIMARY KEY, user_id TEXT NOT NULL, title TEXT NOT NULL, body TEXT NOT NULL, created_at INTEGER NOT NULL)"),
    db.prepare("CREATE TABLE IF NOT EXISTS chat_messages (id TEXT PRIMARY KEY, user_id TEXT NOT NULL, author TEXT NOT NULL, body TEXT NOT NULL, created_at INTEGER NOT NULL)"),
    db.prepare("CREATE TABLE IF NOT EXISTS announcements (id TEXT PRIMARY KEY, title TEXT NOT NULL, body TEXT NOT NULL, author TEXT NOT NULL, created_at INTEGER NOT NULL)"),
    db.prepare("CREATE TABLE IF NOT EXISTS song_notes (id TEXT PRIMARY KEY, user_id TEXT NOT NULL, song_id TEXT NOT NULL, body TEXT NOT NULL)"),
    db.prepare('CREATE UNIQUE INDEX IF NOT EXISTS idx_song_settings_user_song ON song_settings(user_id, song_id)'),
    db.prepare('CREATE INDEX IF NOT EXISTS idx_events_date ON events(event_date)'),
  ]);
}
async function memberFor(user: { userId: string; email: string; displayName: string }) {
  let member = await env.DB.prepare('SELECT user_id, email, name, role FROM team_members WHERE user_id = ?').bind(user.userId).first();
  if (!member) {
    const role = user.email==='pavel@selah.team'?'leader':user.email==='danil@selah.team'?'editor':'member';
    await env.DB.prepare('INSERT INTO team_members (user_id,email,name,role,created_at) VALUES (?,?,?,?,?)').bind(user.userId,user.email,user.displayName,role,Date.now()).run();
    member = { user_id: user.userId, email: user.email, name: user.displayName, role };
  }
  return member;
}
const json = (value: unknown, status = 200) => Response.json(value, { status });

export async function GET() {
  const user = await getSupabaseUser(); if (!user) return json({ error: 'Unauthorized' }, 401);
  await initialize(); const member = await memberFor(user);
  const [songRows,eventRows,settingRows,noteRows,chatRows,announcementRows,songNoteRows] = await Promise.all([
    env.DB.prepare('SELECT * FROM songs ORDER BY title COLLATE NOCASE').all(),
    env.DB.prepare('SELECT * FROM events ORDER BY event_date, created_at').all(),
    env.DB.prepare('SELECT song_id, display_key, capo FROM song_settings WHERE user_id = ?').bind(user.userId).all(),
    env.DB.prepare('SELECT * FROM notes WHERE user_id = ? ORDER BY created_at DESC').bind(user.userId).all(),
    env.DB.prepare('SELECT * FROM chat_messages ORDER BY created_at ASC LIMIT 300').all(),
    env.DB.prepare('SELECT * FROM announcements ORDER BY created_at DESC').all(),
    env.DB.prepare('SELECT song_id, body FROM song_notes WHERE user_id = ?').bind(user.userId).all(),
  ]);
  return json({ member, songs:songRows.results, events:eventRows.results, settings:settingRows.results, notes:noteRows.results, chat:chatRows.results, announcements:announcementRows.results, songNotes:songNoteRows.results });
}

export async function POST(request: Request) {
  const user = await getSupabaseUser(); if (!user) return json({ error: 'Unauthorized' }, 401);
  await initialize(); const member = await memberFor(user) as { role: string };
  const body = await request.json() as Record<string, unknown>, action=String(body.action||'');
  if (action==='saveSong') { const song=body.song as Record<string,unknown>,id=String(song.id||crypto.randomUUID()); await env.DB.prepare('INSERT INTO songs (id,title,song_key,lyrics,parts,created_at) VALUES (?,?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET title=excluded.title,song_key=excluded.song_key,lyrics=excluded.lyrics,parts=excluded.parts').bind(id,String(song.title||''),String(song.song_key||'C'),String(song.lyrics||''),String(song.parts||''),Date.now()).run(); return json({ok:true,id}); }
  if (action==='deleteSong') { await env.DB.prepare('DELETE FROM songs WHERE id=?').bind(String(body.id)).run(); return json({ok:true}); }
  if (action==='saveSetting') { const songId=String(body.songId),id=`${user.userId}:${songId}`; await env.DB.prepare('INSERT INTO song_settings (id,user_id,song_id,display_key,capo) VALUES (?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET display_key=excluded.display_key,capo=excluded.capo').bind(id,user.userId,songId,String(body.displayKey||'C'),Number(body.capo||0)).run(); return json({ok:true}); }
  if (action==='saveEvent'||action==='deleteEvent') { if(!['leader','editor'].includes(member.role))return json({error:'Leader or editor only'},403); if(action==='deleteEvent'){await env.DB.prepare('DELETE FROM events WHERE id=?').bind(String(body.id)).run();return json({ok:true});} const event=body.event as Record<string,unknown>,id=String(event.id||crypto.randomUUID()); await env.DB.prepare('INSERT INTO events (id,title,event_date,details,setlist_json,vocalists_json,team_message,created_at) VALUES (?,?,?,?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET title=excluded.title,event_date=excluded.event_date,details=excluded.details,setlist_json=excluded.setlist_json,vocalists_json=excluded.vocalists_json,team_message=excluded.team_message').bind(id,String(event.title||''),String(event.event_date||''),String(event.details||''),JSON.stringify(event.setlist||[]),JSON.stringify(event.vocalists||{}),String(event.team_message||''),Date.now()).run();return json({ok:true,id}); }
  if(action==='saveNote'){const note=body.note as Record<string,unknown>,id=String(note.id||crypto.randomUUID());await env.DB.prepare('INSERT INTO notes (id,user_id,title,body,created_at) VALUES (?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET title=excluded.title,body=excluded.body').bind(id,user.userId,String(note.title||''),String(note.body||''),Date.now()).run();return json({ok:true,id})}
  if(action==='deleteNote'){await env.DB.prepare('DELETE FROM notes WHERE id=? AND user_id=?').bind(String(body.id),user.userId).run();return json({ok:true})}
  if(action==='sendChat'){const text=String(body.text||'').trim();if(!text)return json({error:'Empty message'},400);await env.DB.prepare('INSERT INTO chat_messages (id,user_id,author,body,created_at) VALUES (?,?,?,?,?)').bind(crypto.randomUUID(),user.userId,user.displayName,text.slice(0,4000),Date.now()).run();return json({ok:true})}
  if(action==='saveAnnouncement'||action==='deleteAnnouncement'){if(!['leader','editor'].includes(member.role))return json({error:'Leader or editor only'},403);if(action==='deleteAnnouncement'){await env.DB.prepare('DELETE FROM announcements WHERE id=?').bind(String(body.id)).run();return json({ok:true})}const item=body.item as Record<string,unknown>,id=String(item.id||crypto.randomUUID());await env.DB.prepare('INSERT INTO announcements (id,title,body,author,created_at) VALUES (?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET title=excluded.title,body=excluded.body,author=excluded.author').bind(id,String(item.title||''),String(item.body||''),user.displayName,Date.now()).run();return json({ok:true,id})}
  if(action==='saveSongNote'){const songId=String(body.songId),id=`${user.userId}:${songId}`;await env.DB.prepare('INSERT INTO song_notes (id,user_id,song_id,body) VALUES (?,?,?,?) ON CONFLICT(id) DO UPDATE SET body=excluded.body').bind(id,user.userId,songId,String(body.text||'')).run();return json({ok:true})}
  return json({error:'Unknown action'},400);
}
