import { openDB, DBSchema, IDBPDatabase } from 'idb';
import { MessageData } from './tempmail';

interface TempMailDB extends DBSchema {
  messages: {
    key: string;
    value: MessageData & { visitorId: string };
    indexes: { 'by-visitor': string };
  };
}

let dbPromise: Promise<IDBPDatabase<TempMailDB>> | null = null;

function getDb() {
  if (!dbPromise) {
    dbPromise = openDB<TempMailDB>('tempmail-pro-db', 1, {
      upgrade(db) {
        if (!db.objectStoreNames.contains('messages')) {
          const store = db.createObjectStore('messages', { keyPath: 'id' });
          store.createIndex('by-visitor', 'visitorId');
        }
      },
    });
  }
  return dbPromise;
}

export async function saveMessagesToDB(visitorId: string, messages: MessageData[]) {
  if (!messages || messages.length === 0) return;
  const db = await getDb();
  const tx = db.transaction('messages', 'readwrite');
  await Promise.all([
    ...messages.map((msg) => tx.store.put({ ...msg, visitorId })),
    tx.done,
  ]);
}

export async function getMessagesFromDB(visitorId: string): Promise<MessageData[]> {
  const db = await getDb();
  const messages = await db.getAllFromIndex('messages', 'by-visitor', visitorId);
  return messages.sort((a, b) => b.timestamp - a.timestamp);
}

export async function deleteMessageFromDB(id: string) {
  const db = await getDb();
  await db.delete('messages', id);
}

export async function clearVisitorMessagesFromDB(visitorId: string) {
  const db = await getDb();
  const keys = await db.getAllKeysFromIndex('messages', 'by-visitor', visitorId);
  const tx = db.transaction('messages', 'readwrite');
  await Promise.all([
    ...keys.map((key) => tx.store.delete(key)),
    tx.done,
  ]);
}
