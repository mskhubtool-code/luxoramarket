import { MongoClient } from 'mongodb';

const dbName = process.env.MONGODB_DB || 'luxoramarket';

function getClientPromise() {
  const uri = process.env.MONGODB_URI;
  if (!uri) return null;

  if (!globalThis._luxoraMongoPromise) {
    const client = new MongoClient(uri, {
      maxPoolSize: 10,
      serverSelectionTimeoutMS: 6000
    });
    globalThis._luxoraMongoPromise = client.connect();
  }
  return globalThis._luxoraMongoPromise;
}

export async function getDb() {
  const promise = getClientPromise();
  if (!promise) {
    throw new Error('MONGODB_URI is not configured in environment variables.');
  }
  const client = await promise;
  return client.db(dbName);
}

export async function getOrdersCollection() {
  const db = await getDb();
  return db.collection('orders');
}

export async function getUsersCollection() {
  const db = await getDb();
  return db.collection('users');
}

export function isMongoConfigured() {
  return Boolean(process.env.MONGODB_URI);
}
