import { openDB, IDBPDatabase } from 'idb';
import { Trip } from '../types';

const DB_NAME = 'archival-travel-db';
const DB_VERSION = 1;
const STORE_TRIPS = 'trips';

let dbPromise: Promise<IDBPDatabase> | null = null;

const getDB = () => {
  if (!dbPromise) {
    dbPromise = openDB(DB_NAME, DB_VERSION, {
      upgrade(db) {
        if (!db.objectStoreNames.contains(STORE_TRIPS)) {
          db.createObjectStore(STORE_TRIPS, { keyPath: 'id' });
        }
      },
    });
  }
  return dbPromise;
};

export const getAllTripsLocal = async (): Promise<Trip[]> => {
  const db = await getDB();
  return db.getAll(STORE_TRIPS);
};

export const saveTripLocal = async (trip: Trip): Promise<void> => {
  const db = await getDB();
  await db.put(STORE_TRIPS, trip);
};

export const saveTripsBulkLocal = async (trips: Trip[]): Promise<void> => {
  const db = await getDB();
  const tx = db.transaction(STORE_TRIPS, 'readwrite');
  for (const trip of trips) {
    await tx.store.put(trip);
  }
  await tx.done;
};

export const deleteTripLocal = async (id: string): Promise<void> => {
  const db = await getDB();
  await db.delete(STORE_TRIPS, id);
};
