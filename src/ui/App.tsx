import { useEffect, useRef, useState } from 'react';
import { Bell, CalendarDays, ChartNoAxesColumnIncreasing, Database, DatabaseZap, Layers3, LockKeyhole, Plus, Radar, ShieldCheck } from 'lucide-react';
import { formatDate, todayISO } from '../core/dates';
import { defaultSettings, deleteItem, openDatabase, readDatabase, replaceDatabase, saveItems, saveSettings } from '../core/storage';
import type { Settings } from '../core/storage';
import { cancellationDate } from '../core/model';
import type { ExchangeRates, Subscription } from '../core/model';
import { calendarText } from '../core/transfer';
import { Dashboard } from './Dashboard';
import { Editor } from './Editor';
import { Alerts, Details, Subscriptions } from './Subscriptions';
import { DataTools } from './DataTools';
import { DownloadIcon, download, Modal } from './common';

const nav = {
  dashboard: { label: 'Dashboard', icon: ChartNoAxesColumnIncreasing, description: 'See what’s due, what’s active, and what needs a decision.' },
  subscriptions: { label: 'Subscriptions', icon: Layers3, description: 'Manage your recurring payments and free trials.' },
  alerts: { label: 'Alerts', icon: Bell, description: 'Keep track of trial endings and cancellation deadlines.' },
  data: { label: 'Data', icon: Database, description: 'Import, export, or clear the data stored in this browser.' },
} as const;

type Page = keyof typeof nav;
type View = { kind: 'editor'; item?: Subscription } | { kind: 'details' | 'delete'; item: Subscription } | { kind: 'calendar'; items: Subscription[] };

function pageFromHash(): Page {
  const page = window.location.hash.slice(1);
  return Object.hasOwn(nav, page) ? page as Page : 'dashboard';
}

function message(reason: unknown) {
  return reason instanceof Error ? reason.message : 'The local database operation failed.';
}

export function App() {
  const [page, setPage] = useState(pageFromHash);
  const [today, setToday] = useState(todayISO);
  const [data, setData] = useState<{ items: Subscription[]; settings: Settings } | null>(null);
  const [openError, setOpenError] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [view, setView] = useState<View | null>(null);
  const [busy, setBusy] = useState(false);
  const [offlineError, setOfflineError] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const db = useRef<IDBDatabase | null>(null);
  const channel = useRef<BroadcastChannel | null>(null);
  const writing = useRef(false);

  useEffect(() => {
    let active = true;
    let connection: IDBDatabase | undefined;
    async function connect() {
      try {
        connection = await openDatabase();
        if (!active) {
          connection.close();
          return;
        }
        db.current = connection;
        channel.current = typeof BroadcastChannel === 'undefined' ? null : new BroadcastChannel('renewal-radar-updates');
        if (channel.current) channel.current.onmessage = () => {
          if (connection) void readDatabase(connection).then(data => {
            if (active) setData(data);
          }).catch(reason => { if (active) setError(message(reason)); });
        };
        const snapshot = await readDatabase(connection);
        if (active) setData(snapshot);
      } catch (reason) {
        if (active) setOpenError(message(reason));
      }
    }
    void connect();
    return () => {
      active = false;
      channel.current?.close();
      channel.current = null;
      connection?.close();
      if (db.current === connection) db.current = null;
    };
  }, [attempt]);

  useEffect(() => {
    const onHash = () => {
      setPage(pageFromHash());
      setView(null);
      setError('');
      requestAnimationFrame(() => document.getElementById('main-heading')?.focus());
    };
    const refreshDate = () => setToday(todayISO());
    const onWorkerError = () => setOfflineError(true);
    window.addEventListener('hashchange', onHash);
    window.addEventListener('focus', refreshDate);
    window.addEventListener('offline-setup-failed', onWorkerError);
    const timer = window.setInterval(refreshDate, 30_000);
    return () => {
      window.removeEventListener('hashchange', onHash);
      window.removeEventListener('focus', refreshDate);
      window.removeEventListener('offline-setup-failed', onWorkerError);
      window.clearInterval(timer);
    };
  }, []);

  function go(target: Page) {
    if (target !== page) window.location.hash = target;
  }

  function show(next: View | null) {
    setError('');
    setView(next);
  }

  async function update(operation: (connection: IDBDatabase) => Promise<void>, success: string) {
    if (!db.current || writing.current) return false;
    writing.current = true;
    setBusy(true);
    setError('');
    setNotice('');
    try {
      await operation(db.current);
      setData(await readDatabase(db.current));
      channel.current?.postMessage('updated');
      setNotice(success);
      return true;
    } catch (reason) {
      setError(message(reason));
      return false;
    } finally {
      setBusy(false);
      writing.current = false;
    }
  }

  const add = () => show({ kind: 'editor' });
  async function dismissOnboarding() {
    const dismissed = await update(connection => saveSettings(connection, { dismissedOnboarding: true }), 'Introduction dismissed.');
    if (dismissed && document.activeElement === document.body) {
      requestAnimationFrame(() => document.getElementById('main-heading')?.focus());
    }
  }
  const details = (item: Subscription) => show({ kind: 'details', item });
  const items = data?.items ?? [];
  const dashboardCurrency = data?.settings.dashboardCurrency ?? '';
  function saveExchangeRates(changes: ExchangeRates) {
    return update(connection => saveSettings(connection, settings => {
      const exchangeRates = { ...settings.exchangeRates };
      for (const [pair, rate] of Object.entries(changes)) {
        if (rate) exchangeRates[pair] = rate;
        else delete exchangeRates[pair];
      }
      return { exchangeRates };
    }), 'Exchange rates saved.');
  }
  const hasReminders = items.some(item => cancellationDate(item, today));
  const currentItem = view && 'item' in view ? items.find(item => item.id === view.item?.id) ?? view.item : undefined;

  return <div className="shell">
    <a className="skip-link" href="#main-heading" onClick={event => {
      event.preventDefault();
      document.getElementById('main-heading')?.focus();
    }}>Skip to content</a>
    <aside className="sidebar">
      <a className="brand" href="#dashboard"><span className="brand-mark"><Radar size={25} strokeWidth={1.9} aria-hidden="true" /></span><span>Renewal<span>Radar</span></span></a>
      <nav aria-label="Main navigation">
        {Object.entries(nav).map(([key, item]) => <a className={'nav-link ' + (page === key ? 'selected' : '')} key={key} href={'#' + key}
          aria-current={page === key ? 'page' : undefined}><item.icon size={21} aria-hidden="true" /><span>{item.label}</span></a>)}
      </nav>
      <div className="sidebar-note"><LockKeyhole size={17} aria-hidden="true" /><span>Stored on this device</span></div>
    </aside>
    <main className="main">
      <div className="workspace-header">
        <span><CalendarDays size={17} aria-hidden="true" /> {formatDate(today)}</span>
        <span className="privacy-label"><ShieldCheck size={17} aria-hidden="true" /> Local storage</span>
      </div>
      <header className="page-heading">
        <div><h1 id="main-heading" tabIndex={-1}>{nav[page].label}</h1><p>{nav[page].description}</p></div>
        {page !== 'data' && <div className="button-row heading-actions">
          {page === 'dashboard' && hasReminders && <button className="button secondary" onClick={() => show({ kind: 'calendar', items })}><DownloadIcon /> Export reminders</button>}
          <button className="button primary" onClick={add} disabled={!data}><Plus size={18} aria-hidden="true" /> Add subscription</button>
        </div>}
      </header>
      <div className="announcements" aria-live="polite" aria-atomic="true">{notice && <p className="notice success">{notice}</p>}</div>
      {error && !view && page !== 'data' && <p className="notice error" role="alert">{error}</p>}
      {offlineError && <p className="notice error" role="alert">Offline files could not be prepared. Reload while online to try again.</p>}
      {openError ? <section className="panel data-card storage-error" aria-labelledby="storage-error-heading">
        <span className="metric-icon rose"><DatabaseZap size={19} aria-hidden="true" /></span>
        <h2 id="storage-error-heading">Couldn’t open local storage</h2>
        <p role="alert">{openError} Check that this browser allows site storage, then try again.</p>
        <button className="button secondary" onClick={() => { setOpenError(''); setAttempt(attempt + 1); }}>Retry storage</button>
      </section> : !data ? <div className="panel loading" role="status">Loading local subscriptions…</div> : <>
        {page === 'dashboard' && <Dashboard items={items} today={today} onboarding={!data.settings.dismissedOnboarding} onAdd={add}
          currency={dashboardCurrency} rates={data.settings.exchangeRates ?? {}} busy={busy} onSaveRates={saveExchangeRates} onCurrencyChange={currency => void update(connection => saveSettings(connection, { dashboardCurrency: currency }), 'Dashboard currency updated.')}
          onDismiss={() => void dismissOnboarding()}
          onView={details} onData={() => go('data')} onAlerts={() => go('alerts')} />}
        {page === 'subscriptions' && <Subscriptions items={items} today={today} onView={details} onAdd={add} />}
        {page === 'alerts' && <Alerts items={items} today={today} onView={details} onCalendar={() => show({ kind: 'calendar', items })} />}
        {page === 'data' && <DataTools items={items} settings={data.settings} busy={busy} error={error}
          onImport={(records, skipped) => update(connection => saveItems(connection, records, true), `${records.length} imported · ${skipped} skipped.`)}
          onRestore={(records, settings) => update(connection => replaceDatabase(connection, records, settings), `${records.length} records restored.`)}
          onReset={() => update(connection => replaceDatabase(connection, [], defaultSettings), 'Local data deleted.')} />}
      </>}
    </main>
    {view?.kind === 'editor' && <Editor item={view.item} today={today} busy={busy} error={error} initialCurrency={page === 'dashboard' ? dashboardCurrency : ''} onClose={() => show(null)}
      onSave={async item => {
        if (await update(connection => saveItems(connection, [item]), `${item.name} saved.`)) show(null);
      }} />}
    {view?.kind === 'details' && currentItem && <Details item={currentItem} today={today} busy={busy} error={error}
      onClose={() => show(null)} onEdit={() => show({ kind: 'editor', item: currentItem })}
      onChange={item => void update(connection => saveItems(connection, [item]), `${item.name} updated.`)}
      onDelete={() => show({ kind: 'delete', item: currentItem })}
      onCalendar={() => show({ kind: 'calendar', items: [currentItem] })} />}
    {view?.kind === 'delete' && currentItem && <Modal title="Delete subscription?" onClose={() => details(currentItem)}>
      <div className="dialog-body">
        {error && <p className="notice error" role="alert">{error}</p>}
        <p>{currentItem.name} will be removed from this browser.</p>
        <div className="dialog-actions">
          <button className="button secondary" onClick={() => details(currentItem)}>Keep subscription</button>
          <button className="button danger" disabled={busy} onClick={async () => {
            if (await update(connection => deleteItem(connection, currentItem.id), `${currentItem.name} deleted.`)) show(null);
          }}>Delete subscription</button>
        </div>
      </div>
    </Modal>}
    {view?.kind === 'calendar' && <Modal title="Export calendar reminders" onClose={() => show(null)}>
      <div className="dialog-body"><p>The calendar file includes subscription names and cancel-by dates. Importing it into a synced calendar may share them with your calendar provider.</p>
        <div className="dialog-actions"><button className="button secondary" onClick={() => show(null)}>Cancel</button>
          <button className="button primary" onClick={() => {
            download('renewal-radar-reminders.ics', 'text/calendar;charset=utf-8', calendarText(view.items, today));
            show(null);
          }}><DownloadIcon /> Download ICS</button></div>
      </div>
    </Modal>}
  </div>;
}
