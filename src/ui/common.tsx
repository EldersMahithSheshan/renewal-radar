import { useEffect, useRef } from 'react';
import type { ReactNode } from 'react';
import { ArrowDown, BookOpen, Cloud, Film, Gamepad2, Headphones, Layers3, Newspaper, X } from 'lucide-react';
import { categoryKey } from '../core/model';

export function Modal({ title, children, onClose }: { title: string; children: ReactNode; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const element = dialog.current;
    const opener = document.activeElement;
    element?.showModal();
    return () => {
      element?.close();
      requestAnimationFrame(() => {
        if (document.activeElement !== document.body || document.querySelector('dialog[open]')) return;
        if (opener instanceof HTMLElement && opener.isConnected && opener.getClientRects().length) opener.focus();
        else document.getElementById('main-heading')?.focus();
      });
    };
  }, []);
  return <dialog ref={dialog} className="dialog" aria-labelledby="dialog-title" onCancel={event => {
    event.preventDefault();
    onClose();
  }}>
    <header className="dialog-header">
      <h2 id="dialog-title">{title}</h2>
      <button className="icon-button" type="button" onClick={onClose} aria-label="Close dialog"><X size={20} /></button>
    </header>
    {children}
  </dialog>;
}

export function Empty({ icon, title, children }: { icon: ReactNode; title: string; children?: ReactNode }) {
  return <div className="empty"><div className="empty-icon">{icon}</div><h3>{title}</h3>{children}</div>;
}

export function CategoryIcon({ category }: { category: string }) {
  const key = categoryKey(category);
  const entries = {
    entertainment: [Film, 'violet'], music: [Headphones, 'pink'], software: [Layers3, 'mint'],
    storage: [Cloud, 'blue'], gaming: [Gamepad2, 'pink'], news: [Newspaper, 'sand'],
    education: [BookOpen, 'blue'],
  } as const;
  const [Icon, color] = entries[key as keyof typeof entries] ?? [Layers3, 'sand'];
  return <span className={`category-icon ${color}`}><Icon size={19} aria-hidden="true" /></span>;
}

export function DownloadIcon() {
  return <ArrowDown size={17} aria-hidden="true" />;
}

export function download(filename: string, type: string, content: string) {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
