import { useMemo, useState } from 'react';
import { Database, FileUp, ShieldCheck, Trash2 } from 'lucide-react';
import { autoMap, backupText, columns, csvText, maxFileLabel, parseBackup, parseCsv, readImportFile, requiredColumns, validateCsv } from '../core/transfer';
import type { Column, Mapping } from '../core/transfer';
import type { Settings } from '../core/storage';
import type { Subscription } from '../core/model';
import { DownloadIcon, download, Modal } from './common';

const labels: Record<Column, string> = {
  id: 'Record ID', name: 'Name', category: 'Category', amount: 'Amount', currency: 'Currency', cycle: 'Billing cycle',
  customDays: 'Custom interval', startDate: 'Start date', nextCharge: 'Next charge date', trialEnd: 'Trial end date',
  bufferDays: 'Cancel-by buffer', reminder: 'Renewal reminder', notes: 'Notes', cancelUrl: 'Cancellation URL',
  status: 'Status', lastUsed: 'Last used', archived: 'Archived',
};

export function DataTools({ items, settings, busy, error, onImport, onRestore, onReset }: {
  items: Subscription[]; settings: Settings; busy: boolean; error: string;
  onImport: (items: Subscription[], errors: number) => Promise<boolean>;
  onRestore: (items: Subscription[], settings: Settings) => Promise<boolean>; onReset: () => Promise<boolean>;
}) {
  const [csv, setCsv] = useState<ReturnType<typeof parseCsv> | null>(null);
  const [map, setMap] = useState<Mapping>({});
  const [backup, setBackup] = useState<ReturnType<typeof parseBackup> | null>(null);
  const [reset, setReset] = useState(false);
  const [reading, setReading] = useState(false);
  const [fileError, setFileError] = useState('');
  const preview = useMemo(() => csv ? validateCsv(csv, map, items) : null, [csv, map, items]);

  async function prepare(file: File | undefined, format: 'csv' | 'json') {
    if (!file) return;
    setReading(true);
    setFileError('');
    try {
      const text = await readImportFile(file);
      if (format === 'csv') {
        const parsed = parseCsv(text);
        setMap(autoMap(parsed.headers));
        setCsv(parsed);
      } else setBackup(parseBackup(text));
    } catch (reason) {
      setFileError(reason instanceof Error ? reason.message : 'Could not read the file.');
    } finally {
      setReading(false);
    }
  }
  return <>
    <div className="notice privacy-note"><ShieldCheck size={21} aria-hidden="true" /><div><strong>Data stays in this browser</strong>
      <p>Export files can contain amounts, renewal dates, notes, or links. Store them somewhere private.</p></div></div>
    {reading && <p role="status">Reading file…</p>}
    {fileError && <p className="notice error" role="alert">{fileError}</p>}
    <div className="data-grid">
      <section className="panel data-card">
        <span className="metric-icon mint"><FileUp size={20} /></span><h2>Import subscriptions</h2>
        <p>Map your CSV columns and review row errors before importing. Files up to {maxFileLabel}.</p>
        <label className="button secondary file-control">Choose CSV file
          <input className="sr-only" type="file" accept=".csv,text/csv" disabled={busy || reading} onChange={event => {
            void prepare(event.target.files?.[0], 'csv');
            event.target.value = '';
          }} /></label>
        <details><summary>CSV format</summary><p>Include headers for name, category, amount, currency, cycle, start date and next charge. Use YYYY-MM-DD dates and ISO currency codes. Cycles are weekly, monthly, quarterly, annual or custom.</p></details>
      </section>
      <section className="panel data-card">
        <span className="metric-icon blue"><Database size={20} /></span><h2>Export or restore</h2>
        <p>CSV includes all subscription records. A JSON backup also includes settings and can replace this browser’s data.</p>
        <div className="button-row">
          <button className="button secondary" onClick={() => download('renewal-radar.csv', 'text/csv;charset=utf-8', csvText(items))}><DownloadIcon /> Export CSV</button>
          <button className="button secondary" onClick={() => download('renewal-radar-backup.json', 'application/json', backupText(items, settings))}><DownloadIcon /> Export JSON</button>
          <label className="button secondary file-control">Restore JSON<input className="sr-only" type="file" accept=".json,application/json" disabled={busy || reading} onChange={event => {
            void prepare(event.target.files?.[0], 'json');
            event.target.value = '';
          }} /></label>
        </div>
      </section>
      <section className="panel data-card reset-card">
        <span className="metric-icon rose"><Trash2 size={20} /></span><h2>Delete local data</h2>
        <p>Erase all subscriptions and settings in this browser. Files you already exported are managed separately.</p>
        <button className="button danger-outline" onClick={() => setReset(true)}>Reset local data</button>
      </section>
    </div>
    {csv && preview && <Modal title="Review CSV import" onClose={() => setCsv(null)}>
      <div className="dialog-body">
        {error && <p className="notice error" role="alert">{error}</p>}
        <p>Map column headers to subscription fields. Required fields are marked with an asterisk.</p>
        <div className="editor-grid">{columns.map(column => <label className="field" key={column}>
          <span>{labels[column]}{requiredColumns.includes(column) ? ' *' : ''}</span>
          <select value={map[column] ?? ''} onChange={event => {
            const value = event.target.value;
            setMap(previous => {
              const next = { ...previous };
              if (value === '') delete next[column];
              else next[column] = Number(value);
              return next;
            });
          }}><option value="">Skip</option>{csv.headers.map((header, index) => <option key={index} value={index}>{index + 1}. {header || '(blank header)'}</option>)}</select>
        </label>)}</div>
        {preview.mappingError ? <p className="notice error" role="status">{preview.mappingError}</p> :
          <p className="notice" role="status">{preview.items.length} valid · {preview.errors.length} invalid</p>}
        {preview.items.length > 0 && <p className="csv-preview">Preview: {preview.items.slice(0, 3).map(item => item.name).join(', ')}</p>}
        {preview.errors.length > 0 && <ul className="row-errors" aria-label="CSV row errors">{preview.errors.map(({ row, reason }) =>
          <li key={row}><strong>Row {row}</strong> · {reason}</li>)}</ul>}
        <div className="dialog-actions"><button className="button secondary" onClick={() => setCsv(null)}>Cancel</button>
          <button className="button primary" disabled={busy || !preview.items.length} onClick={async () => {
            if (await onImport(preview.items, preview.errors.length)) setCsv(null);
          }}>Import valid rows</button></div>
      </div>
    </Modal>}
    {backup && <Modal title="Replace data from backup?" onClose={() => setBackup(null)}>
      <div className="dialog-body">
        {error && <p className="notice error" role="alert">{error}</p>}
        <p>This restores {backup.items.length} records and replaces the subscriptions and settings on this device.</p>
        <div className="dialog-actions"><button className="button secondary" onClick={() => setBackup(null)}>Cancel</button>
          <button className="button primary" disabled={busy} onClick={async () => {
            if (await onRestore(backup.items, backup.settings)) setBackup(null);
          }}>Replace and restore</button></div>
      </div>
    </Modal>}
    {reset && <Modal title="Reset local data?" onClose={() => setReset(false)}>
      <div className="dialog-body">
        {error && <p className="notice error" role="alert">{error}</p>}
        <p>All subscriptions and preferences in this browser will be deleted. This cannot be undone without a backup.</p>
        <div className="dialog-actions"><button className="button secondary" onClick={() => setReset(false)}>Keep data</button>
          <button className="button danger" disabled={busy} onClick={async () => { if (await onReset()) setReset(false); }}>Delete all local data</button></div>
      </div>
    </Modal>}
  </>;
}
