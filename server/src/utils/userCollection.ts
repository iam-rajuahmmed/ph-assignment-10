import mongoose from 'mongoose';
import { UserRole } from '../middleware/auth';
import { importEsm } from './esmImport';

// Preserves static reference for serverless dependency tracers without executing require() at runtime
export const __traceUserDeps = () => require('better-auth/crypto');

export interface DbUser {
  id: string;
  name: string;
  email: string;
  phone: string;
  image: string;
  role: UserRole;
  isActive: boolean;
  emailVerified: boolean;
  createdAt: Date;
  updatedAt: Date;
}

function mapUserDoc(doc: Record<string, unknown>): DbUser {
  return {
    id: (doc.id as string) || String(doc._id),
    name: (doc.name as string) || '',
    email: (doc.email as string) || '',
    phone: (doc.phone as string) || '',
    image: (doc.image as string) || '',
    role: ((doc.role as string) || 'customer') as UserRole,
    isActive: doc.isActive !== false,
    emailVerified: Boolean(doc.emailVerified),
    createdAt: (doc.createdAt as Date) || new Date(),
    updatedAt: (doc.updatedAt as Date) || new Date(),
  };
}

export async function findUserByEmail(email: string): Promise<DbUser | null> {
  const db = mongoose.connection.db;
  if (!db) throw new Error('Database not connected');

  const doc = await db.collection('user').findOne({
    email: email.trim().toLowerCase(),
  });
  return doc ? mapUserDoc(doc) : null;
}

export async function findUserById(userId: string): Promise<DbUser | null> {
  const db = mongoose.connection.db;
  if (!db) throw new Error('Database not connected');

  const queries: Record<string, unknown>[] = [{ id: userId }];
  if (mongoose.Types.ObjectId.isValid(userId)) {
    queries.push({ _id: new mongoose.Types.ObjectId(userId) });
  }
  queries.push({ _id: userId });

  const doc = await db.collection('user').findOne({ $or: queries });
  return doc ? mapUserDoc(doc) : null;
}

export async function createCredentialUser(input: {
  name: string;
  email: string;
  phone: string;
  password: string;
  role: UserRole;
  image?: string;
  isActive?: boolean;
}): Promise<DbUser> {
  const db = mongoose.connection.db;
  if (!db) throw new Error('Database not connected');

  const normalizedEmail = input.email.trim().toLowerCase();
  const existing = await db.collection('user').findOne({ email: normalizedEmail });
  if (existing) {
    throw new Error('EMAIL_EXISTS');
  }

  const { hashPassword } = await importEsm<typeof import('better-auth/crypto')>(
    'better-auth/crypto'
  );
  const hashedPassword = await hashPassword(input.password);
  const now = new Date();
  const userObjectId = new mongoose.Types.ObjectId();
  const userIdStr = userObjectId.toString();

  await db.collection('user').insertOne({
    _id: userObjectId,
    name: input.name.trim(),
    email: normalizedEmail,
    emailVerified: true,
    image: input.image || '',
    phone: input.phone.trim(),
    role: input.role,
    isActive: input.isActive !== false,
    createdAt: now,
    updatedAt: now,
  });

  await db.collection('account').insertOne({
    _id: new mongoose.Types.ObjectId(),
    accountId: userIdStr,
    providerId: 'credential',
    userId: userObjectId,
    password: hashedPassword,
    createdAt: now,
    updatedAt: now,
  });

  return {
    id: userIdStr,
    name: input.name.trim(),
    email: normalizedEmail,
    phone: input.phone.trim(),
    image: input.image || '',
    role: input.role,
    isActive: input.isActive !== false,
    emailVerified: true,
    createdAt: now,
    updatedAt: now,
  };
}

export async function updateUserProfile(
  userId: string,
  updates: Partial<{
    name: string;
    phone: string;
    image: string;
    isActive: boolean;
  }>
): Promise<DbUser | null> {
  const db = mongoose.connection.db;
  if (!db) throw new Error('Database not connected');

  const queries: Record<string, unknown>[] = [{ id: userId }];
  if (mongoose.Types.ObjectId.isValid(userId)) {
    queries.push({ _id: new mongoose.Types.ObjectId(userId) });
  }
  queries.push({ _id: userId });

  const setFields: Record<string, unknown> = { updatedAt: new Date() };
  if (updates.name !== undefined) setFields.name = updates.name.trim();
  if (updates.phone !== undefined) setFields.phone = updates.phone.trim();
  if (updates.image !== undefined) setFields.image = updates.image;
  if (updates.isActive !== undefined) setFields.isActive = updates.isActive;

  await db.collection('user').updateOne({ $or: queries }, { $set: setFields });
  return findUserById(userId);
}

export async function deleteUserAccount(userId: string): Promise<boolean> {
  const db = mongoose.connection.db;
  if (!db) throw new Error('Database not connected');

  const userQueries: Record<string, unknown>[] = [{ id: userId }];
  const accountQueries: Record<string, unknown>[] = [{ userId }];
  if (mongoose.Types.ObjectId.isValid(userId)) {
    userQueries.push({ _id: new mongoose.Types.ObjectId(userId) });
    accountQueries.push({ userId: new mongoose.Types.ObjectId(userId) });
  }

  await db.collection('session').deleteMany({ $or: accountQueries });
  await db.collection('account').deleteMany({ $or: accountQueries });
  const result = await db.collection('user').deleteOne({ $or: userQueries });
  return result.deletedCount > 0;
}

export async function listUsersByRole(
  role: UserRole,
  options?: { search?: string; isActive?: boolean }
): Promise<DbUser[]> {
  const db = mongoose.connection.db;
  if (!db) throw new Error('Database not connected');

  const filter: Record<string, unknown> = { role };
  if (options?.isActive !== undefined) {
    filter.isActive = options.isActive;
  }
  if (options?.search) {
    const regex = new RegExp(options.search.trim(), 'i');
    filter.$or = [{ name: regex }, { email: regex }, { phone: regex }];
  }

  const docs = await db
    .collection('user')
    .find(filter)
    .sort({ createdAt: -1 })
    .toArray();
  return docs.map(mapUserDoc);
}

export async function countUsersByRole(role: UserRole): Promise<number> {
  const db = mongoose.connection.db;
  if (!db) throw new Error('Database not connected');
  return db.collection('user').countDocuments({ role });
}
