import { useState } from 'react';
import { ArrowUpRight, CalendarDays, CircleAlert, ListFilter, Search, Wallet } from 'lucide-react';
import { formatDate } from '../core/dates';
import { alertsFor, annualRate, cancellationDate, categoryKey, chargeDate, duplicateCategories, isUnused, money, safeCancelUrl, statuses } from '../core/model';
import type { Subscription } from '../core/model';
import { CategoryIcon, DownloadIcon, Empty, Modal } from './common';
import { deadlineLabel } from './Dashboard';
import { cycleLabels } from './Editor';

function statusLabel(item: Subscription) {
  return item.archived ? 'Archived' : item.status === 'trial' ? 'Free trial' : item.status[0].toUpperCase() + item.status.slice(1);
}

export function Subscriptions({ items, today, onView, onAdd }: {
  items: Subscription[]; today: string; onView: (item: Subscription) => void; onAdd: () => void;
}) {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('');
  const [status, setStatus] = useState('');
  const [sort, setSort] = useState('charge');
  const categories = [...new Set(items.map(item => item.category))].sort();
  const duplicates = duplicateCategories(items);
  const rows = items.filter(item =>
    item.name.toLowerCase().includes(query.trim().toLowerCase()) &&
    (!category || item.category === category) &&
    (status === 'archived' ? item.archived : !item.archived && (!status || item.status === status)),
  ).map(item => ({ item, charge: chargeDate(item, today), deadline: cancellationDate(item, today) }));
  rows.sort((a, b) => {
    if (sort === 'annual') {
      return a.item.currency.localeCompare(b.item.currency) || annualRate(b.item) - annualRate(a.item);
    }
    const key = sort === 'charge' ? 'charge' : 'deadline';
    return (a[key] ?? '9999').localeCompare(b[key] ?? '9999') || a.item.name.localeCompare(b.item.name);
  });
  return <section className="panel">
    <div className="filters">
      <label className="search-control"><Search size={18} aria-hidden="true" /><span className="sr-only">Search by name</span>
        <input type="search" placeholder="Search by name" value={query} onChange={event => setQuery(event.target.value)} /></label>
      <div className="filter-field"><label htmlFor="filter-category">Category</label><select id="filter-category" value={category} onChange={event => setCategory(event.target.value)}>
        <option value="">All categories</option>{categories.map(value => <option key={value}>{value}</option>)}</select></div>
      <div className="filter-field"><label htmlFor="filter-status">Status</label><select id="filter-status" value={status} onChange={event => setStatus(event.target.value)}>
        <option value="">Current items</option>{[...statuses, 'archived'].map(value => <option key={value} value={value}>{value[0].toUpperCase() + value.slice(1)}</option>)}
      </select></div>
      <div className="filter-field"><label htmlFor="filter-sort">Sort by</label><select id="filter-sort" value={sort} onChange={event => setSort(event.target.value)}>
        <option value="charge">Next charge</option><option value="deadline">Cancel by</option><option value="annual">Annual cost by currency</option>
      </select></div>
    </div>
    {rows.length === 0 ? <Empty icon={<ListFilter size={23} />} title={items.length ? 'No matching subscriptions' : 'No subscriptions yet'}>
      {items.length ? <p>Try a different search or filter.</p> : <button className="button primary" onClick={onAdd}>Add a subscription</button>}
    </Empty> : <table className="subscriptions-table">
      <caption className="sr-only">Subscriptions and trials</caption>
      <thead><tr><th scope="col">Subscription</th><th scope="col">Status</th><th scope="col">Next charge</th><th scope="col">Cancel by</th><th scope="col">Amount</th></tr></thead>
      <tbody>{rows.map(({ item, charge, deadline }) => <tr key={item.id}>
        <td><button className="item-button" onClick={() => onView(item)}><CategoryIcon category={item.category} />
          <span className="stack"><strong>{item.name}</strong><small>{item.category}</small>
            {isUnused(item, today) && <small className="muted-warning">Unused 60+ days</small>}
            {item.status === 'active' && !item.archived && duplicates.has(categoryKey(item.category)) && <small className="muted-warning">Shared category</small>}
          </span></button></td>
        <td data-label="Status"><span className={'tag ' + (item.status === 'trial' && !item.archived ? 'warning-tag' : '')}>{statusLabel(item)}</span></td>
        <td data-label="Next charge">{formatDate(charge)}</td><td data-label="Cancel by">{formatDate(deadline)}</td>
        <td data-label="Amount"><strong>{money(item.amountMinor, item.currency)}</strong><small className="block">{cycleLabels[item.cycle]}</small></td>
      </tr>)}</tbody>
    </table>}
  </section>;
}

export function Alerts({ items, today, onView, onCalendar }: {
  items: Subscription[]; today: string; onView: (item: Subscription) => void; onCalendar: () => void;
}) {
  const alerts = alertsFor(items, today);
  return <section className="panel content-panel">
    <header className="panel-heading"><div><h2>Deadlines and trials</h2><p>Overdue or due within 7 days</p></div>
      <button className="button secondary" onClick={onCalendar} disabled={!items.some(item => cancellationDate(item, today))}><DownloadIcon /> Export calendar</button>
    </header>
    {alerts.length ? <ul className="plain-list compact-list">{alerts.map(({ item, deadline, trial, date }) => <li key={item.id}>
      <button className="item-button" onClick={() => onView(item)}><CategoryIcon category={item.category} />
        <span className="stack"><strong>{item.name}</strong>
          {deadline && <small>Cancel by {formatDate(deadline)}</small>}
          {trial && <small>Trial {trial < today ? 'ended' : 'ends'} {formatDate(trial)}</small>}
        </span><span className={'tag ' + (date < today ? 'danger-tag' : 'warning-tag')}>{deadlineLabel(date, today)}</span>
      </button>
    </li>)}</ul> : <Empty icon={<CircleAlert size={22} />} title="No urgent alerts"><p>Upcoming deadlines and trial endings will appear here.</p></Empty>}
  </section>;
}

export function Details({ item, today, busy, error, onClose, onEdit, onChange, onDelete, onCalendar }: {
  item: Subscription; today: string; busy: boolean; error: string; onClose: () => void; onEdit: () => void;
  onChange: (item: Subscription) => void; onDelete: () => void; onCalendar: () => void;
}) {
  const url = safeCancelUrl(item.cancelUrl);
  const deadline = cancellationDate(item, today);
  return <Modal title={item.name} onClose={onClose}>
    <div className="dialog-body">
      {error && <p className="notice error" role="alert">{error}</p>}
      <div className="detail-intro"><CategoryIcon category={item.category} /><span>{item.category}</span><span className="tag">{statusLabel(item)}</span></div>
      <dl className="detail-grid">
        <div><dt><Wallet size={17} aria-hidden="true" /> Amount</dt><dd>{money(item.amountMinor, item.currency)} · {item.cycle === 'custom' ? `Every ${item.customDays} days` : cycleLabels[item.cycle]}</dd></div>
        <div><dt><CalendarDays size={17} aria-hidden="true" /> Next charge</dt><dd>{formatDate(chargeDate(item, today))}</dd></div>
        <div><dt>Monthly equivalent</dt><dd>{money(Math.round(annualRate(item) / 12), item.currency)}</dd></div>
        <div><dt>Annualized cost</dt><dd>{money(Math.round(annualRate(item)), item.currency)}</dd></div>
        <div><dt>Cancel by</dt><dd>{formatDate(deadline)}</dd></div>
        {item.trialEnd && <div><dt>Trial ends</dt><dd>{formatDate(item.trialEnd)}</dd></div>}
        <div><dt>Start date</dt><dd>{formatDate(item.startDate)}</dd></div>
        <div><dt>Last used</dt><dd>{formatDate(item.lastUsed)}</dd></div>
      </dl>
      {item.notes && <p className="record-notes">{item.notes}</p>}
      <div className="button-row">
        {url && <a className="button secondary" href={url} target="_blank" rel="noopener noreferrer">Open cancellation site <ArrowUpRight size={17} aria-hidden="true" /></a>}
        {deadline && <button className="button secondary" onClick={onCalendar}><DownloadIcon /> Export reminder</button>}
      </div>
      <div className="detail-actions button-row">
        <button className="button primary" onClick={onEdit} disabled={busy}>Edit subscription</button>
        {item.status !== 'cancelled' && !item.archived && <button className="button secondary" disabled={busy} onClick={() => onChange({ ...item, status: 'cancelled' })}>Mark cancelled</button>}
        <button className="button secondary" disabled={busy} onClick={() => onChange({ ...item, archived: !item.archived })}>{item.archived ? 'Unarchive' : 'Archive'}</button>
        <button className="button danger-outline" onClick={onDelete} disabled={busy}>Delete</button>
      </div>
    </div>
  </Modal>;
}
