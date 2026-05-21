import * as dns from 'dns';
 
import mongoose from 'mongoose';
 
/**
 
* Windows fix:
 
* Some Windows systems resolve normal DNS correctly via nslookup,
 
* but Node.js fails on MongoDB Atlas SRV lookup because Node sees DNS as 127.0.0.1.
 
*
 
* MongoDB Atlas mongodb+srv:// requires SRV DNS resolution.
 
* So on Windows, force Node/Mongoose to use stable public DNS servers.
 
*/
 
function configureMongoDns() {
 
  try {
 
    if (process.platform === 'win32') {
 
      dns.setServers(['8.8.8.8', '1.1.1.1']);
 
      dns.setDefaultResultOrder?.('ipv4first');
 
      console.log('[MongoDB] Windows DNS override active:', dns.getServers());
 
    }
 
  } catch (error) {
 
    console.warn('[MongoDB] DNS override skipped:', error);
 
  }
 
}
 
configureMongoDns();
 
const MONGODB_URI = process.env.MONGODB_URI;
 
if (!MONGODB_URI) {
 
  throw new Error('Please define MONGODB_URI in .env.local');
 
}
 
interface MongooseCache {
 
  conn: typeof mongoose | null;
 
  promise: Promise<typeof mongoose> | null;
 
}
 
declare global {
 
  // eslint-disable-next-line no-var
 
  var mongooseCache: MongooseCache | undefined;
 
}
 
const cached: MongooseCache = global.mongooseCache || {
 
  conn: null,
 
  promise: null,
 
};
 
if (!global.mongooseCache) {
 
  global.mongooseCache = cached;
 
}
 
export async function connectDB() {
 
  if (cached.conn) {
 
    return cached.conn;
 
  }
 
  if (!cached.promise) {
 
    console.log('[MongoDB] Connecting...');
 
    cached.promise = mongoose.connect(MONGODB_URI, {
 
      bufferCommands: false,
 
      serverSelectionTimeoutMS: 15000,
 
      connectTimeoutMS: 15000,
 
      socketTimeoutMS: 30000,
 
      maxPoolSize: 10,
 
    });
 
  }
 
  try {
 
    cached.conn = await cached.promise;
 
    console.log('[MongoDB] Connected:', cached.conn.connection.host, cached.conn.connection.name);
 
  } catch (error) {
 
    cached.promise = null;
 
    console.error('[MongoDB] Connection failed:', error);
 
    throw error;
 
  }
 
  return cached.conn;
 
}
 
export default connectDB;