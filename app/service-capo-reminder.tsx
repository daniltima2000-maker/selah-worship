'use client';

import {useEffect, useState} from 'react';

// A separate line in the existing private song note, never a transpose setting.
const capoLine = /^CAPO\s*\+([1-9]|1[0-2])\s*$/i;
const readCapo = (note: string) => note.split(/\r?\n/).map(line => line.trim().match(capoLine)?.[1]).find(Boolean) || '';

export default function ServiceCapoReminder({title, note, save}: {
  title: string;
  note: string;
  save: (note: string) => Promise<void>;
}) {
  const value = readCapo(note);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(value);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  useEffect(() => { if (!editing) setDraft(value); }, [value, editing]);

  const commit = async (selected: string) => {
    setDraft(selected);
    setBusy(true);
    setError('');
    const lines = note.split(/\r?\n/).filter(line => !capoLine.test(line.trim()));
    const body = lines.join('\n');
    const next = selected ? `${body}${body && !body.endsWith('\n') ? '\n' : ''}CAPO +${selected}` : body;
    try {
      await save(next);
      setEditing(false);
    } catch {
      setDraft(value);
      setError('Не удалось сохранить. Попробуйте ещё раз.');
    } finally {
      setBusy(false);
    }
  };

  return <div className="service-capo-reminder">
    <div className="service-title-line">
      <h1>{title}</h1>
      {value ? <span className="service-capo-badge" title="Личное напоминание о каподастре">CAPO +{value}</span> : null}
    </div>
    <div className="service-capo-edit">
      {editing ? <div className="service-capo-form">
        <label>Моё напоминание
          <select aria-label="Лад каподастра для напоминания" value={draft} disabled={busy} onChange={e => {void commit(e.target.value);}}>
            <option value="">Без напоминания</option>
            {Array.from({length: 12}, (_, i) => <option key={i + 1} value={String(i + 1)}>CAPO +{i + 1}</option>)}
          </select>
        </label>
        <div className="service-capo-actions">
          {busy ? <span role="status">Сохраняем…</span> : <button type="button" onClick={() => {setEditing(false); setError('');}}>Закрыть</button>}
        </div>
        <p>Видно только вам. Тональность и аккорды не меняются.</p>
      </div> : <button type="button" className="service-capo-add" onClick={() => {setDraft(value); setEditing(true);}}>{value ? 'Изменить напоминание' : '+ Напоминание CAPO'}</button>}
      {error ? <p role="alert">{error}</p> : null}
    </div>
  </div>;
}
