import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
  clearPhotos,
  deletePhoto,
  formatBytes,
  formatCapturedAt,
  listPhotos,
  savePhoto,
} from '@/lib/photoStorage';

interface MockRecord {
  id: string;
  [key: string]: unknown;
}

function createMockIndexedDB(): IDBFactory {
  const stores = new Map<string, Map<string, MockRecord>>();

  const getStoreMap = (dbName: string, storeName: string) => {
    const key = `${dbName}:${storeName}`;
    let map = stores.get(key);
    if (!map) {
      map = new Map<string, MockRecord>();
      stores.set(key, map);
    }
    return map;
  };

  return {
    open(dbName: string) {
      const request = {
        result: null as unknown as IDBDatabase,
        error: null,
        onupgradeneeded: null as ((event: Event) => void) | null,
        onsuccess: null as ((event: Event) => void) | null,
        onerror: null as ((event: Event) => void) | null,
      };

      const storeNames = new Set<string>();
      const db = {
        objectStoreNames: {
          contains: (name: string) => storeNames.has(name),
        },
        createObjectStore: (name: string) => {
          storeNames.add(name);
          getStoreMap(dbName, name);
          return {
            createIndex: () => ({}),
          };
        },
        transaction: (storeName: string) => {
          const map = getStoreMap(dbName, storeName);
          const tx = {
            oncomplete: null as (() => void) | null,
            onerror: null as (() => void) | null,
            onabort: null as (() => void) | null,
            error: null,
            objectStore: () => ({
              put: (record: MockRecord) => {
                map.set(record.id, record);
                queueMicrotask(() => tx.oncomplete?.());
                return {};
              },
              getAll: () => {
                const req = {
                  result: [] as MockRecord[],
                  error: null,
                  onsuccess: null as (() => void) | null,
                  onerror: null as (() => void) | null,
                };
                queueMicrotask(() => {
                  req.result = [...map.values()];
                  req.onsuccess?.();
                });
                return req;
              },
              delete: (id: string) => {
                map.delete(id);
                queueMicrotask(() => tx.oncomplete?.());
                return {};
              },
              clear: () => {
                map.clear();
                queueMicrotask(() => tx.oncomplete?.());
                return {};
              },
            }),
          };
          return tx;
        },
        close: () => {},
      } as unknown as IDBDatabase;

      request.result = db;
      queueMicrotask(() => {
        request.onupgradeneeded?.(new Event('upgradeneeded'));
        request.onsuccess?.(new Event('success'));
      });

      return request as unknown as IDBOpenDBRequest;
    },
  } as unknown as IDBFactory;
}

describe('photoStorage', () => {
  const originalIndexedDB = globalThis.indexedDB;

  beforeEach(() => {
    Object.defineProperty(globalThis, 'indexedDB', {
      configurable: true,
      writable: true,
      value: createMockIndexedDB(),
    });
  });

  afterEach(() => {
    Object.defineProperty(globalThis, 'indexedDB', {
      configurable: true,
      writable: true,
      value: originalIndexedDB,
    });
  });

  it('사진을 IndexedDB에 저장하고 최신순으로 조회·삭제·전체 삭제한다', async () => {
    const older = await savePhoto({
      id: 'photo-1',
      blob: new Blob(['first-image'], { type: 'image/jpeg' }),
      mimeType: 'image/jpeg',
      width: 800,
      height: 600,
      source: 'live-camera',
      createdAt: 1_700_000_000_000,
    });

    const newer = await savePhoto({
      id: 'photo-2',
      blob: new Blob(['second-image-longer'], { type: 'image/jpeg' }),
      mimeType: 'image/jpeg',
      width: 1200,
      height: 900,
      source: 'native-input',
      createdAt: 1_700_000_010_000,
    });

    expect(older.sizeBytes).toBeGreaterThan(0);
    expect(newer.source).toBe('native-input');

    const listed = await listPhotos();
    expect(listed.map((item) => item.id)).toEqual(['photo-2', 'photo-1']);

    await deletePhoto('photo-2');
    const afterDelete = await listPhotos();
    expect(afterDelete.map((item) => item.id)).toEqual(['photo-1']);

    await clearPhotos();
    expect(await listPhotos()).toEqual([]);
  });

  it('바이트 크기와 촬영 시각을 사람이 읽기 쉬운 문자열로 포맷한다', () => {
    expect(formatBytes(0)).toBe('0 B');
    expect(formatBytes(512)).toBe('512 B');
    expect(formatBytes(2048)).toBe('2.0 KB');
    expect(formatBytes(1_572_864)).toBe('1.50 MB');
    expect(formatCapturedAt(1_700_000_000_000)).toMatch(/\d{4}/);
  });
});
