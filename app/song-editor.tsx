'use client';

import {useEffect, useMemo, useRef, useState, type ReactNode} from 'react';
import type {Song} from './dashboard';
import {formatChordQuickPaste} from './chord-quick-format';
import './song-editor.css';

type Kind = 'lyrics' | 'parts';
type Props = {
  song?: Song;
  keys: string[];
  tags: string[];
  formatParts: (text: string) => string;
  preview: (text: string, kind: Kind) => ReactNode;
  close: () => void;
  save: (song: Partial<Song>, file?: File) => Promise<void>;
};

function EditorIcon({attachment=false}:{attachment?:boolean}) {
  return <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{attachment?<path d="m8 13 7-7a3 3 0 0 1 4 4l-9 9a5 5 0 0 1-7-7l9-9a2 2 0 0 1 3 3l-9 9"/>:<><rect x="5" y="5" width="14" height="16" rx="2"/><rect x="9" y="2" width="6" height="5" rx="1"/></>}</svg>;
}

export default function SongEditor({song, keys, tags, preview, close, save}:Props) {
  const [id] = useState(()=>song?.id || crypto.randomUUID());
  const [title,setTitle] = useState(song?.title || '');
  const [key,setKey] = useState(song?.song_key || 'C');
  const [lyrics,setLyrics] = useState(song?.lyrics || '');
  const [parts,setParts] = useState(song?.parts || '');
  const [kind,setKind] = useState<Kind>('lyrics');
  const [pasting,setPasting] = useState(false);
  const [source,setSource] = useState('');
  const [showPreview,setShowPreview] = useState(false);
  const [file,setFile] = useState<File>();
  const [saving,setSaving] = useState(false);
  const [error,setError] = useState('');
  const busy = useRef(false);
  const formRef = useRef<HTMLFormElement>(null);
  const titleRef = useRef<HTMLInputElement>(null);
  const editorRef = useRef<HTMLTextAreaElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const output = useMemo(()=>kind==='parts'?formatChordQuickPaste(source):source,[source,kind]);
  const hasChanges = title!==(song?.title||'') || key!==(song?.song_key||'C') || lyrics!==(song?.lyrics||'') || parts!==(song?.parts||'') || Boolean(file);
  const requestClose = ()=>{if(!busy.current && (!hasChanges || window.confirm('Закрыть редактор без сохранения изменений?')))close()};
  const cancelRef = useRef(requestClose);
  cancelRef.current = requestClose;

  useEffect(()=>{
    const oldFocus = document.activeElement instanceof HTMLElement?document.activeElement:null;
    const oldOverflow = document.body.style.overflow;
    document.body.style.overflow='hidden';
    formRef.current?.focus({preventScroll:true});
    const onKey=(event:KeyboardEvent)=>{
      if(event.key==='Escape'){event.preventDefault();cancelRef.current();return}
      if(event.key!=='Tab')return;
      const items=Array.from(formRef.current?.querySelectorAll<HTMLElement>('button:not(:disabled),input:not(:disabled),select:not(:disabled),textarea:not(:disabled),summary,[tabindex="0"]')||[]).filter(el=>el.getClientRects().length>0);
      const first=items[0],last=items.at(-1);
      if(event.shiftKey && (document.activeElement===first || document.activeElement===formRef.current)){event.preventDefault();last?.focus()}
      else if(!event.shiftKey && document.activeElement===last){event.preventDefault();first?.focus()}
    };
    document.addEventListener('keydown',onKey);
    return()=>{document.body.style.overflow=oldOverflow;document.removeEventListener('keydown',onKey);oldFocus?.focus({preventScroll:true})};
  },[]);

  useEffect(()=>{
    if(!hasChanges && !saving)return;
    const protect=(event:BeforeUnloadEvent)=>{event.preventDefault();event.returnValue=''};
    window.addEventListener('beforeunload',protect);
    return()=>window.removeEventListener('beforeunload',protect);
  },[hasChanges,saving]);

  const switchKind=(next:Kind)=>{setKind(next);setPasting(false);setShowPreview(false);setError('')};
  const startPaste=()=>{setSource('');setPasting(true);setShowPreview(false);setError('')};
  const appendTag=(tag:string)=>{
    setShowPreview(false);
    setParts(value=>`${value}${value&&!value.endsWith('\n')?'\n':''}${tag}: `);
    requestAnimationFrame(()=>{const el=editorRef.current;if(el){el.focus();el.setSelectionRange(el.value.length,el.value.length);el.scrollTop=el.scrollHeight}});
  };

  return <div className="modal song-editor-overlay"><form ref={formRef} className="song-editor" role="dialog" aria-modal="true" aria-labelledby="song-editor-title" tabIndex={-1} onSubmit={async event=>{
    event.preventDefault();
    if(busy.current)return;
    if(!title.trim()){setError('Введите название песни.');titleRef.current?.focus();return}
    if(!lyrics.trim()&&!parts.trim()){setError('Добавьте текст песни или аккорды.');setShowPreview(false);editorRef.current?.focus();return}
    busy.current=true;setSaving(true);setError('');
    try{await save({id,title:title.trim(),song_key:key,lyrics,parts},file)}
    catch(reason){setError(reason instanceof Error?reason.message:'Не удалось сохранить песню. Попробуйте ещё раз.');busy.current=false;setSaving(false)}
  }}>
    <header className="song-editor-header"><button type="button" onClick={requestClose} disabled={saving}>Отмена</button><h2 id="song-editor-title">{song?'Редактировать песню':'Новая песня'}</h2><span aria-hidden="true"/></header>
    <div className="song-editor-scroll">
      <fieldset disabled={saving} className="song-editor-fields">
        <div className="song-editor-metadata"><label className="song-editor-name">Название песни<input ref={titleRef} value={title} onChange={event=>setTitle(event.target.value)} placeholder="Например, Бог живой" autoComplete="off"/></label><label>Тональность<select value={key} onChange={event=>setKey(event.target.value)}>{Array.from(new Set([...keys,key])).map(note=><option key={note}>{note}</option>)}</select></label></div>
        <div className="song-editor-tabs" role="tablist" aria-label="Содержимое песни">{(['lyrics','parts'] as const).map((tab,index)=><button key={tab} id={`editor-tab-${tab}`} type="button" role="tab" aria-selected={kind===tab} aria-controls="song-editor-panel" tabIndex={kind===tab?0:-1} onClick={()=>switchKind(tab)} onKeyDown={event=>{if(['ArrowLeft','ArrowRight','Home','End'].includes(event.key)){event.preventDefault();const next=event.key==='Home'?'lyrics':event.key==='End'?'parts':index===0?'parts':'lyrics';switchKind(next);document.getElementById(`editor-tab-${next}`)?.focus()}}}>{tab==='lyrics'?'Текст песни':'Аккорды'}</button>)}</div>
        <section id="song-editor-panel" role="tabpanel" aria-labelledby={`editor-tab-${kind}`} className="song-editor-panel">
          <div className="song-editor-toolbar"><button className="editor-secondary" type="button" onClick={startPaste}><EditorIcon/>{kind==='lyrics'?'Быстрая вставка':'Быстрая вставка аккордов'}</button>{!pasting?<button type="button" className="editor-text-button" aria-pressed={showPreview} onClick={()=>setShowPreview(!showPreview)}>{showPreview?'Редактировать':'Предпросмотр'}</button>:null}</div>
          {pasting?<div className="editor-paste">
            <label>Вставьте {kind==='parts'?'исходные аккорды':'текст песни'}<textarea value={source} onChange={event=>setSource(event.target.value)} placeholder={kind==='parts'?'Куплет 1: C#m E A\nКуплет 2: C#m E A\nПрипев: A C#m H F#m':'Вставьте сюда скопированный текст'} spellCheck={false}/></label>
            {kind==='parts'?<><label>Готовая структура<textarea value={output} readOnly placeholder="Здесь появится результат" spellCheck={false}/></label><p>Одинаковые части объединяются. Повторы сокращаются, переносы строк сохраняются.</p></>:null}
            <div className="editor-paste-actions"><button type="button" className="editor-secondary" onClick={()=>setPasting(false)}>Отмена</button><button type="button" className="editor-primary" disabled={!output.trim()} onClick={()=>{const existing=kind==='parts'?parts:lyrics;if(existing.trim()&&!window.confirm('Заменить содержимое этой вкладки вставленным текстом?'))return;if(kind==='parts')setParts(output);else setLyrics(output);setPasting(false)}}>Применить</button></div>
          </div>:showPreview?<div className="editor-preview">{(kind==='parts'?parts:lyrics).trim()?preview(kind==='parts'?parts:lyrics,kind):<p>Добавьте {kind==='parts'?'аккорды':'текст'}, чтобы увидеть предпросмотр.</p>}</div>:<label className="song-editor-content-label">{kind==='lyrics'?'Текст и аккорды':'Структура для музыкантов'}<textarea ref={editorRef} className={kind==='parts'?'editor-chord-input':''} value={kind==='parts'?parts:lyrics} onChange={event=>kind==='parts'?setParts(event.target.value):setLyrics(event.target.value)} placeholder={kind==='parts'?'Verse: C#m E A\n\nChorus: A C#m H F#m\n\nBridge:\nA C#m H F#m\nA E H':'Куплет 1:\nТекст первого куплета\n\nПрипев:\nТекст припева'} spellCheck={kind==='lyrics'} autoCapitalize={kind==='parts'?'off':'sentences'} autoCorrect={kind==='parts'?'off':'on'}/></label>}
          {kind==='parts'&&!pasting&&!showPreview?<><div className="editor-tags">{['Verse','Chorus','Bridge'].map(tag=><button type="button" key={tag} onClick={()=>appendTag(tag)}>＋ {tag}</button>)}</div><details className="editor-more-tags"><summary>Другие части песни</summary><div className="editor-tags">{tags.map(tag=><button key={tag} type="button" onClick={()=>appendTag(tag)}>{tag}</button>)}</div></details></>:null}
          {kind==='lyrics'&&!pasting&&!showPreview?<p className="editor-hint">Разделяйте куплеты и припевы пустой строкой.</p>:null}
        </section>
      </fieldset>
      <footer className="song-editor-footer">
        {error?<p className="editor-error" role="alert">{error}</p>:null}
        <div className="editor-audio-row"><button className="editor-attachment" type="button" onClick={()=>fileRef.current?.click()} disabled={saving}><EditorIcon attachment/><span>{file?file.name:song?.audio_name?'Заменить MP3 / WAV':'Добавить MP3 / WAV'}</span></button>{file?<button type="button" className="editor-text-button" onClick={()=>{setFile(undefined);if(fileRef.current)fileRef.current.value=''}} disabled={saving}>Убрать</button>:<span className="editor-hint">{song?.audio_name?'Аудио уже добавлено':'Аудио можно добавить позже'}</span>}<input ref={fileRef} hidden type="file" accept=".mp3,.wav,audio/mpeg,audio/wav" disabled={saving} onChange={event=>{const next=event.target.files?.[0];if(!next)return;if(next.size>100*1024*1024 || !/\.(mp3|wav)$/i.test(next.name)){setError('Выберите MP3 или WAV размером до 100 МБ.');event.target.value='';return}setFile(next);setError('')}}/></div>
        <button className="editor-primary editor-save" type="submit" disabled={saving||pasting} aria-busy={saving}>{saving?(file?'Сохраняем песню и аудио…':'Сохраняем…'):'Сохранить песню'}</button>
      </footer>
    </div>
  </form></div>;
}
