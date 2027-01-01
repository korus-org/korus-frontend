export type CaptureSource = 'live-camera' | 'native-input';

export interface StoredPhoto {
  id: string;
  blob: Blob;
  mimeType: string;
  width: number;
  height: number;
  sizeBytes: number;
  createdAt: number;
  source: CaptureSource;
  fileName: string;
}

export interface SavePhotoInput {
  blob: Blob;
  mimeType: string;
  width: number;
  height: number;
  source: CaptureSource;
  fileName?: string;
  id?: string;
  createdAt?: number;
}

interface StoredPhotoRecord {
  id: string;
  buffer: ArrayBuffer;
  mimeType: string;
  width: number;
  height: number;
  sizeBytes: number;
  createdAt: number;
  source: CaptureSource;
  fileName: string;
}

export interface StorageEstimateInfo {
  usageBytes?: number;
  quotaBytes?: number;
}

export const PHOTO_DB_NAME = 'korus-camera-test-db';
export const PHOTO_DB_VERSION = 1;
export const PHOTO_STORE_NAME = 'photos';

export function isIndexedDbSupported(): boolean {
  return typeof indexedDB !== 'undefined';
}

function generatePhotoId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `photo-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

function openPhotoDatabase(dbName = PHOTO_DB_NAME): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (!isIndexedDbSupported()) {
      reject(new Error('이 브라우저에서는 IndexedDB를 지원하지 않습니다.'));
      return;
    }

    const request = indexedDB.open(dbName, PHOTO_DB_VERSION);

    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(PHOTO_STORE_NAME)) {
        const store = db.createObjectStore(PHOTO_STORE_NAME, { keyPath: 'id' });
        store.createIndex('createdAt', 'createdAt', { unique: false });
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () =>
      reject(request.error ?? new Error('브라우저 저장소(IndexedDB)를 열지 못했습니다.'));
  });
}

function readBlobAsArrayBuffer(blob: Blob): Promise<ArrayBuffer> {
  if (typeof blob.arrayBuffer === 'function') {
    return blob.arrayBuffer();
  }
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (reader.result instanceof ArrayBuffer) {
        resolve(reader.result);
      } else {
        reject(new Error('이미지 데이터를 변환하지 못했습니다.'));
      }
    };
    reader.onerror = () => reject(reader.error ?? new Error('이미지 데이터를 읽지 못했습니다.'));
    reader.readAsArrayBuffer(blob);
  });
}

function recordToPhoto(record: StoredPhotoRecord): StoredPhoto {
  const blob = new Blob([record.buffer], { type: record.mimeType || 'image/jpeg' });
  return {
    id: record.id,
    blob,
    mimeType: record.mimeType || 'image/jpeg',
    width: record.width,
    height: record.height,
    sizeBytes: record.sizeBytes,
    createdAt: record.createdAt,
    source: record.source,
    fileName: record.fileName,
  };
}

export async function savePhoto(
  input: SavePhotoInput,
  dbName = PHOTO_DB_NAME,
): Promise<StoredPhoto> {
  const createdAt = input.createdAt ?? Date.now();
  const id = input.id ?? generatePhotoId();
  const mimeType = input.mimeType || input.blob.type || 'image/jpeg';
  const buffer = await readBlobAsArrayBuffer(input.blob);
  const ext = mimeType.includes('png') ? 'png' : mimeType.includes('webp') ? 'webp' : 'jpg';
  const record: StoredPhotoRecord = {
    id,
    buffer,
    mimeType,
    width: input.width,
    height: input.height,
    sizeBytes: buffer.byteLength,
    createdAt,
    source: input.source,
    fileName: input.fileName ?? `korus-capture-${createdAt}.${ext}`,
  };

  const db = await openPhotoDatabase(dbName);
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(PHOTO_STORE_NAME, 'readwrite');
      const store = tx.objectStore(PHOTO_STORE_NAME);
      store.put(record);
      tx.oncomplete = () => resolve();
      tx.onerror = () =>
        reject(tx.error ?? new Error('사진을 브라우저 저장소에 기록하지 못했습니다.'));
      tx.onabort = () =>
        reject(tx.error ?? new Error('브라우저 저장소 쓰기 작업이 중단되었습니다.'));
    });
  } finally {
    db.close();
  }

  return recordToPhoto(record);
}

export async function listPhotos(dbName = PHOTO_DB_NAME): Promise<StoredPhoto[]> {
  if (!isIndexedDbSupported()) {
    return [];
  }

  const db = await openPhotoDatabase(dbName);
  try {
    const records = await new Promise<StoredPhotoRecord[]>((resolve, reject) => {
      const tx = db.transaction(PHOTO_STORE_NAME, 'readonly');
      const store = tx.objectStore(PHOTO_STORE_NAME);
      const req = store.getAll();
      req.onsuccess = () => resolve((req.result as StoredPhotoRecord[]) ?? []);
      req.onerror = () => reject(req.error ?? new Error('저장된 사진 목록을 불러오지 못했습니다.'));
    });

    return records.sort((a, b) => b.createdAt - a.createdAt).map(recordToPhoto);
  } finally {
    db.close();
  }
}

export async function deletePhoto(id: string, dbName = PHOTO_DB_NAME): Promise<void> {
  const db = await openPhotoDatabase(dbName);
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(PHOTO_STORE_NAME, 'readwrite');
      tx.objectStore(PHOTO_STORE_NAME).delete(id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error ?? new Error('사진을 삭제하지 못했습니다.'));
      tx.onabort = () => reject(tx.error ?? new Error('사진 삭제 작업이 중단되었습니다.'));
    });
  } finally {
    db.close();
  }
}

export async function clearPhotos(dbName = PHOTO_DB_NAME): Promise<void> {
  const db = await openPhotoDatabase(dbName);
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(PHOTO_STORE_NAME, 'readwrite');
      tx.objectStore(PHOTO_STORE_NAME).clear();
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error ?? new Error('저장된 사진을 모두 삭제하지 못했습니다.'));
      tx.onabort = () => reject(tx.error ?? new Error('전체 삭제 작업이 중단되었습니다.'));
    });
  } finally {
    db.close();
  }
}

export async function estimateStorage(): Promise<StorageEstimateInfo | null> {
  if (typeof navigator === 'undefined' || !navigator.storage?.estimate) {
    return null;
  }
  try {
    const estimate = await navigator.storage.estimate();
    return {
      usageBytes: estimate.usage,
      quotaBytes: estimate.quota,
    };
  } catch {
    return null;
  }
}

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function formatCapturedAt(timestamp: number): string {
  try {
    return new Intl.DateTimeFormat('ko-KR', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false,
    }).format(new Date(timestamp));
  } catch {
    return new Date(timestamp).toLocaleString();
  }
}
