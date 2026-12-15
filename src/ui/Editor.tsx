import { useState } from 'react';
import type { FormEvent, ReactNode } from 'react';
import { useId } from 'react';
import { cycles } from '../core/dates';
import { blankForm, currencies, statuses, toForm, validateForm } from '../core/model';
import type { FormData, Subscription } from '../core/model';
import { Modal } from './common';

export const templates = [
  { name: 'Netflix', category: 'Entertainment', cycle: 'monthly' },
  { name: 'Spotify', category: 'Music', cycle: 'monthly' },
  { name: 'iCloud+', category: 'Storage', cycle: 'monthly' },
  { name: 'Microsoft 365', category: 'Software', cycle: 'annual' },
] as const;

export const cycleLabels = {
  weekly: 'Weekly', monthly: 'Monthly', quarterly: 'Quarterly', annual: 'Annual', custom: 'Custom days',
};

export function Editor({ item, onClose, onSave, busy, today, error, initialCurrency }: {
  item?: Subscription; onClose: () => void; onSave: (item: Subscription) => Promise<void>; busy: boolean; today: string; error: string; initialCurrency: string;
}) {
  const [form, setForm] = useState(() => {
    if (item) return toForm(item);
    const initial = blankForm(today);
    return initialCurrency ? { ...initial, currency: initialCurrency } : initial;
  });
  const [errors, setErrors] = useState<ReturnType<typeof validateForm>['errors']>({});
  const prefix = useId();
  function change<K extends keyof FormData>(key: K, value: FormData[K]) {
    setForm(previous => ({ ...previous, [key]: value }));
    setErrors(previous => ({ ...previous, [key]: undefined }));
  }
  function submit(event: FormEvent) {
    event.preventDefault();
    const result = validateForm(form);
    setErrors(result.errors);
    if (result.item) void onSave(result.item);
    else requestAnimationFrame(() => document.getElementById(prefix + Object.keys(result.errors)[0])?.focus());
  }
  function field(key: keyof FormData, label: string, render: (props: {
    id: string; 'aria-invalid': boolean; 'aria-describedby': string | undefined;
  }) => ReactNode, wide = false) {
    const id = prefix + key;
    return <div className={'field' + (wide ? ' full' : '')}>
      <label htmlFor={id}>{label}</label>
      {render({ id, 'aria-invalid': Boolean(errors[key]), 'aria-describedby': errors[key] ? id + '-error' : undefined })}
      {errors[key] && <small className="field-error" id={id + '-error'}>{errors[key]}</small>}
    </div>;
  }
  const input = (key: 'name' | 'category' | 'amount' | 'startDate' | 'nextCharge' | 'trialEnd' | 'cancelUrl' | 'lastUsed' | 'bufferDays' | 'customDays', label: string,
    type = 'text', maxLength?: number, wide = false) => field(key, label, props =>
    <input {...props} type={type} maxLength={maxLength} value={form[key]}
      inputMode={key === 'amount' ? 'decimal' : key === 'customDays' || key === 'bufferDays' ? 'numeric' : undefined}
      placeholder={key === 'cancelUrl' ? 'https://' : key === 'amount' ? '0.00' : undefined}
      onChange={event => change(key, event.target.value)} />, wide);
  return <Modal title={item ? 'Edit subscription' : 'Add subscription'} onClose={onClose}>
    <form className="dialog-body" onSubmit={submit} noValidate>
      {error && <p className="notice error" role="alert">{error}</p>}
      {!item && <section className="template-choice" aria-label="Quick-add templates">
        <strong>Quick add</strong>
        <div className="button-row">{templates.map(template => <button className="chip" key={template.name} type="button" onClick={() => {
          setForm(previous => ({ ...previous, ...template }));
          setErrors({});
        }}>{template.name}</button>)}</div>
      </section>}
      <div className="editor-grid">
        {input('name', 'Name', 'text', 100)}
        {input('category', 'Category', 'text', 60)}
        {input('amount', 'Amount')}
        {field('currency', 'Currency', props => <select {...props} value={form.currency} onChange={event => change('currency', event.target.value)}>
          {currencies.map(currency => <option key={currency}>{currency}</option>)}
        </select>)}
        {field('cycle', 'Billing cycle', props => <select {...props} value={form.cycle} onChange={event => change('cycle', event.target.value as FormData['cycle'])}>
          {cycles.map(cycle => <option key={cycle} value={cycle}>{cycleLabels[cycle]}</option>)}
        </select>)}
        {field('status', 'Status', props => <select {...props} value={form.status} onChange={event => change('status', event.target.value as FormData['status'])}>
          {statuses.map(status => <option key={status} value={status}>{status === 'trial' ? 'Free trial' : status[0].toUpperCase() + status.slice(1)}</option>)}
        </select>)}
        {form.cycle === 'custom' && input('customDays', 'Custom interval (days)')}
        {input('startDate', 'Start date', 'date')}
        {input('nextCharge', 'Next charge date', 'date')}
        {form.status === 'trial' && input('trialEnd', 'Trial end date', 'date')}
        {input('bufferDays', 'Cancel-by buffer (days)')}
        {input('lastUsed', 'Last used (optional)', 'date')}
        {form.status !== 'trial' && <label className="check full"><input type="checkbox" checked={form.reminder} onChange={event => change('reminder', event.target.checked)} /> Show renewal cancellation reminders</label>}
        {input('cancelUrl', 'Cancellation link (optional)', 'url', 2048, true)}
        {field('notes', 'Notes (optional)', props => <textarea {...props} maxLength={2000} rows={3} value={form.notes} onChange={event => change('notes', event.target.value)} />, true)}
      </div>
      <div className="dialog-actions"><button className="button secondary" type="button" onClick={onClose}>Cancel</button>
        <button className="button primary" type="submit" disabled={busy}>Save subscription</button></div>
    </form>
  </Modal>;
}
