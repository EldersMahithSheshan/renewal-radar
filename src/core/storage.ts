import type { ExchangeRates, Subscription } from './model';

export const maxRecords = 2000;
export const dbName = 'renewal-radar';

export interface Settings {
  dismissedOnboarding: boolean;
  dashboardCurrency?: string;
  exchangeRates?: ExchangeRates;
}

export const defaultSettings: Settings = { dismissedOnboarding: false };

function migrate(db: IDBDatabase, oldVersion: number) {
  if (oldVersion < 1) {
    db.createObjectStore('subscriptions', { keyPath: 'id' });
    db.createObjectStore('settings');
  }
}

export function openDatabase(name = dbName): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(name, 1);
    request.onupgradeneeded = event => migrate(request.result, event.oldVersion);
    request.onerror = () => reject(request.error);
    request.onblocked = () => reject(new Error('Close other RenewalRadar tabs and try again.'));
    request.onsuccess = () => {
      request.result.onversionchange = () => request.result.close();
      resolve(request.result);
    };
  });
}

function result<T>(request: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

function complete(tx: IDBTransaction): Promise<void> {
  return new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onabort = () => reject(tx.error ?? new Error('The local database operation was cancelled.'));
  });
}

export async function readDatabase(db: IDBDatabase) {
  const tx = db.transaction(['subscriptions', 'settings']);
  const [items, settings] = await Promise.all([
    result<Subscription[]>(tx.objectStore('subscriptions').getAll()),
    result<Settings | undefined>(tx.objectStore('settings').get('preferences')),
    complete(tx),
  ]);
  return { items, settings: settings ?? { ...defaultSettings } };
}

export function saveItems(db: IDBDatabase, items: Subscription[], insertOnly = false) {
  const tx = db.transaction('subscriptions', 'readwrite');
  const store = tx.objectStore('subscriptions');
  const done = complete(tx);
  const capacity = new Promise<void>((resolve, reject) => {
    const count = store.count();
    count.onsuccess = () => {
      if (count.result + (insertOnly ? items.length : 0) > maxRecords) {
        reject(new Error(`RenewalRadar can store up to ${maxRecords} subscriptions.`));
        tx.abort();
        return;
      }
      if (!insertOnly && count.result === maxRecords) {
        const existing = store.getKey(items[0].id);
        existing.onsuccess = () => {
          if (existing.result === undefined) {
            reject(new Error(`RenewalRadar can store up to ${maxRecords} subscriptions.`));
            tx.abort();
          } else store.put(items[0]);
        };
      } else {
        for (const item of items) {
          if (insertOnly) store.add(item);
          else store.put(item);
        }
      }
      resolve();
    };
    count.onerror = () => reject(count.error);
  });
  return Promise.all([capacity, done]).then(() => undefined);
}

export function deleteItem(db: IDBDatabase, id: string) {
  const tx = db.transaction('subscriptions', 'readwrite');
  tx.objectStore('subscriptions').delete(id);
  return complete(tx);
}

export function saveSettings(db: IDBDatabase, changes: Partial<Settings> | ((current: Settings) => Partial<Settings>)) {
  const tx = db.transaction('settings', 'readwrite');
  const store = tx.objectStore('settings');
  const current = store.get('preferences');
  current.onsuccess = () => {
    const settings: Settings = current.result ?? defaultSettings;
    const patch = typeof changes === 'function' ? changes(settings) : changes;
    store.put({ ...settings, ...patch }, 'preferences');
  };
  return complete(tx);
}

export function replaceDatabase(db: IDBDatabase, items: Subscription[], settings: Settings) {
  if (items.length > maxRecords) return Promise.reject(new Error('The backup contains too many records.'));
  const tx = db.transaction(['subscriptions', 'settings'], 'readwrite');
  const store = tx.objectStore('subscriptions');
  store.clear();
  tx.objectStore('settings').clear();
  for (const item of items) store.add(item);
  tx.objectStore('settings').put(settings, 'preferences');
  return complete(tx);
}
