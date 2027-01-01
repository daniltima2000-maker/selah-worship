import { useEffect, useRef } from 'react';

const tabs = [
  { id: 'home', label: 'Главная' },
  { id: 'songs', label: 'Песни' },
  { id: 'schedule', label: 'Служения' },
  { id: 'notes', label: 'Заметки' },
] as const;

type TabId = typeof tabs[number]['id'];

export function NavIcon({ name, selected = false }: { name: TabId | 'soundtrainer'; selected?: boolean }) {
  const fill = selected ? 'currentColor' : 'none';
  const detail = selected ? 'var(--tab-engraving, #17171b)' : 'currentColor';
  return (
    <svg className="nav-icon tab-glyph" viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
      {name === 'home' && <path fill={fill} d="m3 10 8-6.6a1.55 1.55 0 0 1 2 0l8 6.6v9.2a1.8 1.8 0 0 1-1.8 1.8H15v-6.2H9V21H4.8A1.8 1.8 0 0 1 3 19.2Z"/>}
      {name === 'songs' && <>
        <path fill={fill} d="M9 6.1 20 3.7v3.6L9 9.7z"/>
        <path d="M9 9.7v7.6m11-10v7.6"/>
        <ellipse cx="6.2" cy="18.2" rx="2.9" ry="2.15" transform="rotate(-15 6.2 18.2)" fill={fill}/>
        <ellipse cx="17.2" cy="15.8" rx="2.9" ry="2.15" transform="rotate(-15 17.2 15.8)" fill={fill}/>
      </>}
      {name === 'schedule' && <>
        <rect x="2.8" y="2.8" width="18.4" height="18.4" rx="3.4" fill={fill}/>
        <g stroke={detail}>
          <path d="m6.5 7.6 1.4-.9v3.6m-1.3 4.1c.6-1.6 3.2-1.3 2.6.5-.3.8-1.6 1.7-2.5 2.5h2.7" strokeWidth="1.3"/>
          <path d="M12 8.5h5.3M12 15.6h5.3"/>
        </g>
      </>}
      {name === 'soundtrainer' && <>
        <path d="M5 3v4m0 4v10M12 3v10m0 4v4M19 3v6m0 4v8"/>
        <rect x="2.5" y="7" width="5" height="4" rx="1"/>
        <rect x="9.5" y="13" width="5" height="4" rx="1"/>
        <rect x="16.5" y="9" width="5" height="4" rx="1"/>
      </>}
      {name === 'notes' && <>
        <path fill={fill} d="M6 2.8h8.2l5.6 5.6v10.8a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V4.8a2 2 0 0 1 2-2Z"/>
        <path stroke={detail} d="M14 3.6v5h5M8 12.6h7.8M8 16.4h5.4"/>
      </>}
    </svg>
  );
}

export function TeamNavigation({ tab, onNavigate }: { tab: string; onNavigate: (id: TabId) => void }) {
  const current = tab === 'song' ? 'songs' : tab;
  return (
    <div className="team-tab-bar">
      <nav className="main-nav" aria-label="Основная навигация">
        {tabs.map(({ id, label }) => {
          const selected = id === current;
          return (
            <button key={id} type="button" className={selected ? 'active' : undefined}
              aria-current={selected ? 'page' : undefined} onClick={() => onNavigate(id)}>
              <NavIcon name={id} selected={selected}/>
              <span className="nav-label">{label}</span>
            </button>
          );
        })}
        <a className="trainer-tab" href="/soundtrainer/" target="_blank" rel="noopener noreferrer" title="Открыть SoundTrainer в новой вкладке">
          <NavIcon name="soundtrainer"/>
          <span className="nav-label">SoundTrainer</span>
        </a>
      </nav>
    </div>
  );
}

export function AccountMenu({ name, signOut, signOutPath }: {
  name: string; signOut?: () => Promise<void>; signOutPath: string;
}) {
  const menu = useRef<HTMLDetailsElement>(null);
  useEffect(() => {
    const dismiss = (event: PointerEvent) => {
      if (menu.current?.open && event.target instanceof Node && !menu.current.contains(event.target)) {
        menu.current.open = false;
      }
    };
    document.addEventListener('pointerdown', dismiss);
    return () => document.removeEventListener('pointerdown', dismiss);
  }, []);
  return (
    <details ref={menu} className="account-menu" onKeyDown={event => {
      if (event.key === 'Escape' && menu.current?.open) {
        menu.current.open = false;
        menu.current.querySelector('summary')?.focus();
      }
    }}>
      <summary aria-label="Аккаунт" title="Аккаунт">
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor"
          strokeWidth="1.65" strokeLinecap="round" aria-hidden="true">
          <circle cx="12" cy="8" r="3.2"/><path d="M4.8 20c.4-3.7 3.1-6 7.2-6s6.8 2.3 7.2 6"/>
        </svg>
      </summary>
      <div className="account-actions">
        <strong>{name}</strong>
        {signOut ? <button type="button" onClick={signOut}>Выйти</button> : <a href={signOutPath}>Выйти</a>}
      </div>
    </details>
  );
}

export function TransportIcon({ action }: { action: 'previous' | 'next' | 'play' | 'pause' }) {
  return (
    <svg className="transport-icon" viewBox="0 0 20 20" width="18" height="18" aria-hidden="true" focusable="false">
      {action === 'play' && <path fill="currentColor" d="M5 3.7a1.1 1.1 0 0 1 1.7-.9l9.3 6.3a1.1 1.1 0 0 1 0 1.8l-9.3 6.3a1.1 1.1 0 0 1-1.7-.9Z"/>}
      {action === 'pause' && <g fill="currentColor"><rect x="4" y="3" width="4.4" height="14" rx="1.2"/><rect x="11.6" y="3" width="4.4" height="14" rx="1.2"/></g>}
      {(action === 'previous' || action === 'next') &&
        <path d={action === 'previous' ? 'm12.6 4.5-5.5 5.5 5.5 5.5' : 'm7.4 4.5 5.5 5.5-5.5 5.5'}
          fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/>}
    </svg>
  );
}
