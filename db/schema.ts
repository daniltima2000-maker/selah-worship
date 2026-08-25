import { sqliteTable, text, integer, index, uniqueIndex } from 'drizzle-orm/sqlite-core';

export const teamMembers = sqliteTable('team_members', {
  userId: text('user_id').primaryKey(), email: text('email').notNull(), name: text('name').notNull(),
  role: text('role').notNull().default('member'), createdAt: integer('created_at').notNull(),
});
export const songs = sqliteTable('songs', {
  id: text('id').primaryKey(), title: text('title').notNull(), songKey: text('song_key').notNull(),
  lyrics: text('lyrics').notNull(), parts: text('parts').notNull().default(''), audioName: text('audio_name'),
  audioKey: text('audio_key'), createdAt: integer('created_at').notNull(),
});
export const events = sqliteTable('events', {
  id: text('id').primaryKey(), title: text('title').notNull(), eventDate: text('event_date').notNull(),
  details: text('details').notNull(), setlistJson: text('setlist_json').notNull().default('[]'),
  vocalistsJson: text('vocalists_json').notNull().default('{}'), teamMessage: text('team_message').notNull().default(''),
  createdAt: integer('created_at').notNull(),
}, table => [index('idx_events_date').on(table.eventDate)]);
export const songSettings = sqliteTable('song_settings', {
  id: text('id').primaryKey(), userId: text('user_id').notNull(), songId: text('song_id').notNull(),
  displayKey: text('display_key').notNull(), capo: integer('capo').notNull().default(0),
}, table => [uniqueIndex('idx_song_settings_user_song').on(table.userId,table.songId)]);
export const notes = sqliteTable('notes',{id:text('id').primaryKey(),userId:text('user_id').notNull(),title:text('title').notNull(),body:text('body').notNull(),createdAt:integer('created_at').notNull()});
export const chatMessages = sqliteTable('chat_messages',{id:text('id').primaryKey(),userId:text('user_id').notNull(),author:text('author').notNull(),body:text('body').notNull(),createdAt:integer('created_at').notNull()});
export const announcements = sqliteTable('announcements',{id:text('id').primaryKey(),title:text('title').notNull(),body:text('body').notNull(),author:text('author').notNull(),createdAt:integer('created_at').notNull()});
export const songNotes = sqliteTable('song_notes',{id:text('id').primaryKey(),userId:text('user_id').notNull(),songId:text('song_id').notNull(),body:text('body').notNull()});
