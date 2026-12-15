import { useState } from 'react';
import type { FormEvent } from 'react';
import { ArrowRight, CalendarDays, CircleAlert, Clock3, CreditCard, Layers3, Radar, ShieldCheck, Wallet } from 'lucide-react';
import { daysBetween, formatDate } from '../core/dates';
import { alertsFor, categoryKey, convertedCharge, convertedTotals, currencyTotals, duplicateCategories, formatAmount, isUnused, money, parseExchangeRate, rateKey, upcomingCharges } from '../core/model';
import type { ExchangeRates, Subscription } from '../core/model';
import { CategoryIcon, Empty } from './common';

export function deadlineLabel(date: string, today: string) {
  const days = daysBetween(today, date);
  if (days < 0) return `${Math.abs(days)} day${days === -1 ? '' : 's'} overdue`;
  if (days === 0) return 'Today';
  if (days === 1) return 'Tomorrow';
  return `In ${days} days`;
}

function RateForm({ sources, currency, rates, busy, onSave }: {
  sources: string[]; currency: string; rates: ExchangeRates; busy: boolean;
  onSave: (changes: ExchangeRates) => Promise<boolean>;
}) {
  const [invalid, setInvalid] = useState('');
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const changes: ExchangeRates = {};
    for (const source of sources) {
      const pair = rateKey(source, currency);
      const value = String(form.get(pair) ?? '').trim();
      if (value && !parseExchangeRate(value)) {
        setInvalid(pair);
        document.getElementById(pair)?.focus();
        return;
      }
      changes[pair] = value;
    }
    setInvalid('');
    await onSave(changes);
  }

  return <form className="panel exchange-rates" aria-labelledby="exchange-rates-heading" onSubmit={submit}>
    <h2 id="exchange-rates-heading">Exchange rates</h2>
    <p>Enter the rate your bank or card uses. Your rates are saved on this device.</p>
    <div className="exchange-rate-fields">
      {sources.map(source => {
        const pair = rateKey(source, currency);
        return <div className="field" key={pair}>
          <label htmlFor={pair}>1 {source} in {currency}</label>
          <input type="text" inputMode="decimal" name={pair} id={pair} defaultValue={rates[pair] ?? ''}
            maxLength={17} aria-invalid={invalid === pair} aria-describedby={invalid === pair ? 'exchange-rate-error' : undefined}
            onChange={() => { if (invalid === pair) setInvalid(''); }} />
          {invalid === pair && <small className="field-error" id="exchange-rate-error" role="alert">
            Enter a positive number with up to 8 whole and 8 decimal digits.
          </small>}
        </div>;
      })}
      <button className="button secondary" type="submit" disabled={busy}>Save rates</button>
    </div>
  </form>;
}

export function Dashboard({ items, today, currency, rates, busy, onSaveRates, onCurrencyChange, onboarding, onDismiss, onAdd, onData, onView, onAlerts }: {
  items: Subscription[]; today: string; currency: string; rates: ExchangeRates; busy: boolean;
  onSaveRates: (changes: ExchangeRates) => Promise<boolean>; onCurrencyChange: (currency: string) => void;
  onboarding: boolean; onDismiss: () => void;
  onAdd: () => void; onData: () => void; onView: (item: Subscription) => void; onAlerts: () => void;
}) {
  const currencyOptions = new Set(['USD', ...items.map(item => item.currency)]);
  if (currency) currencyOptions.add(currency);
  currencyOptions.delete('LKR');
  const upcoming = upcomingCharges(items, today);
  const alerts = alertsFor(items, today);
  const { totals, missing } = currency ? convertedTotals(items, currency, rates) : { totals: currencyTotals(items), missing: [] };
  const sources = [...new Set([
    ...items.filter(item => !item.archived && item.status === 'active' && item.amountMinor > 0).map(item => item.currency),
    ...upcoming.filter(({ item }) => item.amountMinor > 0).map(({ item }) => item.currency),
  ])].filter(code => code !== currency).sort();
  const emptyCost = missing.length ? 'Enter exchange rates to see costs' : 'No active costs yet';
  const pending = missing.length ? ` · excludes ${missing.join(', ')}` : '';
  const duplicates = duplicateCategories(items);
  const unused = items.filter(item => isUnused(item, today));
  return <>
    {onboarding && items.length === 0 && <section className="welcome">
      <div><div className="welcome-kicker"><ShieldCheck size={16} aria-hidden="true" /> Stored on this device</div>
        <h2>Know what’s renewing.</h2><p>Add a subscription or free trial to see what’s due and the date to cancel by.</p>
        <div className="button-row"><button className="button highlight" onClick={onAdd}>Add your first subscription</button>
          <button className="button ghost" onClick={onData}>Import CSV <ArrowRight size={16} aria-hidden="true" /></button></div>
        <button className="welcome-dismiss" onClick={onDismiss}>Dismiss introduction</button>
      </div>
      <Radar className="welcome-radar" size={198} strokeWidth={0.85} aria-hidden="true" />
    </section>}
    <div className="currency-view">
      <label htmlFor="dashboard-currency">Spending currency</label>
      <select id="dashboard-currency" value={currency} aria-describedby="dashboard-currency-help"
        onChange={event => onCurrencyChange(event.target.value)}>
        <option value="">Original currencies</option>
        <option value="LKR">LKR · Sri Lankan rupee</option>
        {[...currencyOptions].sort().map(code => <option key={code} value={code}>{code}</option>)}
      </select>
      <p id="dashboard-currency-help">Shows estimated costs and payments in the selected currency.</p>
    </div>
    {currency && sources.length > 0 && <RateForm key={currency} sources={sources} currency={currency}
      rates={rates} busy={busy} onSave={onSaveRates} />}
    <section className="summary-grid" aria-label="Overview">
      <article className="panel summary">
        <div className="summary-label"><span className="metric-icon mint"><Wallet size={19} aria-hidden="true" /></span> Monthly cost</div>
        {totals.length ? <dl className="totals">{totals.map(total => <div key={total.currency}><dt>{total.currency}</dt><dd>{formatAmount(total.monthly, total.currency)}</dd></div>)}</dl> : <p className="metric-empty">{emptyCost}</p>}
        {totals.length > 0 && <p>Estimated per month · active subscriptions{pending}</p>}
      </article>
      <article className="panel summary">
        <div className="summary-label"><span className="metric-icon blue"><CreditCard size={19} aria-hidden="true" /></span> Annualized cost</div>
        {totals.length ? <dl className="totals">{totals.map(total => <div key={total.currency}><dt>{total.currency}</dt><dd>{formatAmount(total.annual, total.currency)}</dd></div>)}</dl> : <p className="metric-empty">{emptyCost}</p>}
        {totals.length > 0 && <p>Estimated per year · active subscriptions{pending}</p>}
      </article>
      <article className="panel summary">
        <div className="summary-label"><span className="metric-icon sand"><CalendarDays size={19} aria-hidden="true" /></span> Upcoming payments</div>
        <div className="metric">{upcoming.length}</div><p>Over the next 30 days</p>
        {alerts.length > 0 && <button className="text-button summary-alerts" onClick={onAlerts}>
          {alerts.length} {alerts.length === 1 ? 'alert' : 'alerts'} to review <ArrowRight size={16} aria-hidden="true" />
        </button>}
      </article>
    </section>
    <div className="dashboard-grid">
      <section className="panel content-panel">
        <header className="panel-heading"><div><h2>Upcoming payments</h2><p>Scheduled in the next 30 days</p></div><CalendarDays size={20} aria-hidden="true" /></header>
        {upcoming.length ? <ul className="plain-list payment-list">
          {upcoming.map(({ item, date }) => {
            const original = money(item.amountMinor, item.currency);
            const showConversion = currency && currency !== item.currency;
            const converted = showConversion ? convertedCharge(item, currency, rates) : null;
            return <li key={item.id + date}>
              <button className="item-button" onClick={() => onView(item)}>
                <CategoryIcon category={item.category} />
                <span className="stack"><strong>{item.name}</strong><small>{formatDate(date)}{item.status === 'trial' ? ' · Trial conversion' : ''}</small></span>
                <span className="payment-amount">
                  {converted === null ? original : `≈ ${currency} ${formatAmount(converted, currency)}`}
                  {showConversion && <small className="block">{converted === null ? 'Exchange rate needed' : original}</small>}
                </span>
              </button>
            </li>;
          })}
        </ul> : <Empty icon={<CalendarDays size={22} />} title="No upcoming payments"><p>Scheduled charges will appear here.</p></Empty>}
      </section>
      <section className="panel content-panel">
        <header className="panel-heading"><div><h2>Needs attention</h2><p>Trial endings and cancel-by deadlines</p></div><CircleAlert size={20} aria-hidden="true" /></header>
        {alerts.length ? <>
          <ul className="plain-list compact-list">{alerts.slice(0, 4).map(({ item, deadline, trial, date }) =>
            <li key={item.id}><button className="item-button" onClick={() => onView(item)}>
              <span className={'metric-icon ' + (date < today ? 'rose' : 'sand')}><Clock3 size={17} /></span>
              <span className="stack"><strong>{item.name}</strong>
                {deadline && <small>Cancel by {formatDate(deadline)}</small>}
                {trial && <small>Trial {trial < today ? 'ended' : 'ends'} {formatDate(trial)}</small>}
              </span>
              <span className={'tag ' + (date < today ? 'danger-tag' : 'warning-tag')}>{deadlineLabel(date, today)}</span>
            </button></li>)}</ul>
          <button className="text-button panel-link" onClick={onAlerts}>View all alerts <ArrowRight size={16} aria-hidden="true" /></button>
        </> : <Empty icon={<ShieldCheck size={22} />} title="You’re all caught up"><p>Urgent deadlines will appear here.</p></Empty>}
      </section>
    </div>
    {(unused.length > 0 || duplicates.size > 0) && <section className="panel content-panel review">
      <header className="panel-heading"><div><h2>Review subscriptions</h2><p>Items you may want to look at again</p></div><Layers3 size={20} aria-hidden="true" /></header>
      <ul className="plain-list compact-list">{items.filter(item => unused.includes(item) || (
        item.status === 'active' && !item.archived && duplicates.has(categoryKey(item.category))
      )).map(item => <li key={item.id}><button className="item-button" onClick={() => onView(item)}>
        <CategoryIcon category={item.category} /><span className="stack"><strong>{item.name}</strong><small>{item.category}</small></span>
        <span className="review-tags">{unused.includes(item) && <span className="tag warning-tag">Unused 60+ days</span>}
          {duplicates.has(categoryKey(item.category)) && <span className="tag">Shared category</span>}</span>
      </button></li>)}</ul>
    </section>}
  </>;
}
