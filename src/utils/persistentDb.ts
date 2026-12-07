import { Capacitor } from '@capacitor/core';
import { Directory, Encoding, Filesystem } from '@capacitor/filesystem';
import { Preferences } from '@capacitor/preferences';
import type { SavedFacialReport, UserProfile } from '../types/face';

export interface PhiFacePersistentSnapshot {
  version: number;
  updatedAt: string;
  reports: SavedFacialReport[];
  profile: UserProfile;
  dailyHabits: Record<string, string[]>;
  activityDays: string[];
  bestStreak: number;
}

const IDB_NAME = 'PhiFaceDB';
const IDB_STORE = 'snapshots';
const IDB_KEY = 'primary';
const ANDROID_DATA_FILE = 'phiface-data.json';
const PREF_META_KEY = 'phiface.snapshotMeta.v1';

function openIdb(): Promise<IDBDatabase | null> {
  if (typeof indexedDB === 'undefined') return Promise.resolve(null);
  return new Promise((resolve) => {
    try {
      const req = indexedDB.open(IDB_NAME, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(IDB_STORE)) {
          db.createObjectStore(IDB_STORE);
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

async function readFromIdb(): Promise<PhiFacePersistentSnapshot | null> {
  const db = await openIdb();
  if (!db) return null;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(IDB_STORE, 'readonly');
      const store = tx.objectStore(IDB_STORE);
      const req = store.get(IDB_KEY);
      req.onsuccess = () => {
        resolve((req.result as PhiFacePersistentSnapshot) ?? null);
      };
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

async function writeToIdb(snapshot: PhiFacePersistentSnapshot): Promise<boolean> {
  const db = await openIdb();
  if (!db) return false;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(IDB_STORE, 'readwrite');
      const store = tx.objectStore(IDB_STORE);
      store.put(snapshot, IDB_KEY);
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => resolve(false);
    } catch {
      resolve(false);
    }
  });
}

export function getStorageBackendLabel(): string {
  if (Capacitor.isNativePlatform()) {
    return 'Android App Vault + IndexedDB';
  }
  return typeof indexedDB !== 'undefined'
    ? 'IndexedDB + Local Device Storage'
    : 'Browser Local Storage';
}

export async function persistAllAppData(
  snapshot: Omit<PhiFacePersistentSnapshot, 'version' | 'updatedAt'>
): Promise<{ ok: boolean; location: string }> {
  const full: PhiFacePersistentSnapshot = {
    version: 1,
    updatedAt: new Date().toISOString(),
    ...snapshot,
  };

  let idbOk = false;
  let nativeOk = false;

  try {
    if (navigator.storage?.persist) {
      void navigator.storage.persist().catch(() => false);
    }
  } catch {
    // Ignore storage persistence API errors
  }

  idbOk = await writeToIdb(full);

  if (Capacitor.isNativePlatform()) {
    try {
      await Filesystem.writeFile({
        path: ANDROID_DATA_FILE,
        data: JSON.stringify(full),
        directory: Directory.Data,
        encoding: Encoding.UTF8,
        recursive: true,
      });
      // Store compact metadata + lightweight reports in SharedPreferences as extra backup
      const compact: PhiFacePersistentSnapshot = {
        ...full,
        reports: full.reports.map((r) => ({ ...r, thumbnailDataUrl: undefined })),
      };
      await Preferences.set({
        key: PREF_META_KEY,
        value: JSON.stringify(compact),
      });
      nativeOk = true;
    } catch {
      nativeOk = false;
    }
  }

  return {
    ok: idbOk || nativeOk,
    location: getStorageBackendLabel(),
  };
}

export async function hydrateAllAppData(): Promise<PhiFacePersistentSnapshot | null> {
  if (Capacitor.isNativePlatform()) {
    try {
      const res = await Filesystem.readFile({
        path: ANDROID_DATA_FILE,
        directory: Directory.Data,
        encoding: Encoding.UTF8,
      });
      if (typeof res.data === 'string' && res.data.trim()) {
        return JSON.parse(res.data) as PhiFacePersistentSnapshot;
      }
    } catch {
      // Fallback to Preferences or IndexedDB
    }

    try {
      const pref = await Preferences.get({ key: PREF_META_KEY });
      if (pref.value) {
        return JSON.parse(pref.value) as PhiFacePersistentSnapshot;
      }
    } catch {
      // Fallback to IndexedDB
    }
  }

  const fromIdb = await readFromIdb();
  if (fromIdb) return fromIdb;

  return null;
}

export async function exportFileToDevice(
  filename: string,
  content: string,
  mimeType: string
): Promise<{ savedPath?: string; method: 'android-documents' | 'browser-download' }> {
  if (Capacitor.isNativePlatform()) {
    try {
      const targetPath = `PhiFace/${filename}`;
      await Filesystem.writeFile({
        path: targetPath,
        data: content,
        directory: Directory.Documents,
        encoding: Encoding.UTF8,
        recursive: true,
      });
      return { savedPath: `Documents/${targetPath}`, method: 'android-documents' };
    } catch {
      // Fallback to internal app Data folder or browser download
      try {
        await Filesystem.writeFile({
          path: filename,
          data: content,
          directory: Directory.Data,
          encoding: Encoding.UTF8,
          recursive: true,
        });
        return { savedPath: `AppStorage/${filename}`, method: 'android-documents' };
      } catch {
        // Fallback below
      }
    }
  }

  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
  return { method: 'browser-download' };
}
