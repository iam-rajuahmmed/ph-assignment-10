import { Request, Response, NextFunction } from 'express';
import type { JWK } from 'jose';
import mongoose from 'mongoose';
import { importEsm } from '../utils/esmImport';

type JoseModule = typeof import('jose');
let josePromise: Promise<JoseModule> | null = null;

function getJose(): Promise<JoseModule> {
  if (!josePromise) {
    josePromise = importEsm<JoseModule>('jose');
  }
  return josePromise;
}

// Preserves static reference for serverless dependency tracers without executing require() at runtime
export const __traceAuthDeps = () => require('jose');

export type UserRole = 'admin' | 'operator' | 'customer';

export interface AuthUser {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  phone?: string;
  image?: string;
  isActive: boolean;
}

declare global {
  namespace Express {
    interface Request {
      user?: AuthUser;
    }
  }
}

interface CachedJwk {
  kid: string;
  jwk: JWK;
  key: CryptoKey | Uint8Array;
}

let jwkCache: CachedJwk[] = [];

async function getKeyFromDb(kid?: string): Promise<(CryptoKey | Uint8Array) | null> {
  if (kid) {
    const hit = jwkCache.find((item) => item.kid === kid);
    if (hit) return hit.key;
  }

  const db = mongoose.connection.db;
  if (!db) return null;

  const docs = await db.collection('jwks').find({}).toArray();
  const nextCache: CachedJwk[] = [];

  const { importJWK } = await getJose();

  for (const doc of docs) {
    try {
      const rawPub =
        typeof doc.publicKey === 'string' ? JSON.parse(doc.publicKey) : doc.publicKey;
      const docKid = rawPub.kid || doc.id || doc._id?.toString();
      const jwk: JWK = { ...rawPub, kid: docKid };
      const key = (await importJWK(jwk, jwk.alg || 'EdDSA')) as CryptoKey | Uint8Array;
      nextCache.push({ kid: docKid, jwk, key });
    } catch (err) {
      console.error('Failed to parse JWK from DB:', err);
    }
  }

  jwkCache = nextCache;

  if (kid) {
    const matched = jwkCache.find((item) => item.kid === kid);
    if (matched) return matched.key;
  }

  return jwkCache.length > 0 ? jwkCache[0].key : null;
}

async function verifyBetterAuthJwt(token: string) {
  const parts = token.split('.');
  if (parts.length !== 3) {
    throw new Error('Malformed JWT');
  }

  let kid: string | undefined;
  try {
    const header = JSON.parse(Buffer.from(parts[0], 'base64url').toString('utf8'));
    kid = header.kid;
  } catch {
    throw new Error('Invalid JWT header');
  }

  const issuer = process.env.BETTER_AUTH_URL || 'http://localhost:3000';
  const { jwtVerify, createRemoteJWKSet } = await getJose();

  const dbKey = await getKeyFromDb(kid);
  if (dbKey) {
    try {
      const { payload } = await jwtVerify(token, dbKey, {
        issuer,
      });
      return payload;
    } catch {
      // Retry without strict issuer in case BETTER_AUTH_URL differs between preview domains
      const { payload } = await jwtVerify(token, dbKey);
      return payload;
    }
  }

  // Fallback to remote JWKS endpoint hosted by Better Auth
  const jwksUrl = new URL(`${issuer}/api/auth/jwks`);
  const remoteJwks = createRemoteJWKSet(jwksUrl);
  const { payload } = await jwtVerify(token, remoteJwks);
  return payload;
}

export async function findAuthUserById(userId: string): Promise<AuthUser | null> {
  const db = mongoose.connection.db;
  if (!db) return null;

  const queries: Record<string, unknown>[] = [{ id: userId }];
  if (mongoose.Types.ObjectId.isValid(userId)) {
    queries.push({ _id: new mongoose.Types.ObjectId(userId) });
  }
  queries.push({ _id: userId });

  const userDoc = await db.collection('user').findOne({ $or: queries });
  if (!userDoc) return null;

  return {
    id: (userDoc.id as string) || userDoc._id.toString(),
    email: userDoc.email as string,
    name: userDoc.name as string,
    role: ((userDoc.role as string) || 'customer') as UserRole,
    phone: (userDoc.phone as string) || '',
    image: (userDoc.image as string) || '',
    isActive: userDoc.isActive !== false,
  };
}

export const requireAuth = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      res.status(401).json({
        success: false,
        message: 'Authentication required. Missing Bearer token.',
      });
      return;
    }

    const token = authHeader.slice(7).trim();
    if (!token) {
      res.status(401).json({
        success: false,
        message: 'Authentication required. Empty Bearer token.',
      });
      return;
    }

    const payload = await verifyBetterAuthJwt(token);
    const userId = payload.sub;

    if (!userId) {
      res.status(401).json({
        success: false,
        message: 'Invalid token payload.',
      });
      return;
    }

    const user = await findAuthUserById(userId);
    if (!user) {
      res.status(401).json({
        success: false,
        message: 'User account no longer exists.',
      });
      return;
    }

    if (!user.isActive) {
      res.status(403).json({
        success: false,
        message: 'Your account has been deactivated. Please contact an administrator.',
      });
      return;
    }

    req.user = user;
    next();
  } catch (err) {
    console.error('JWT verification failed:', err instanceof Error ? err.message : err);
    res.status(401).json({
      success: false,
      message: 'Invalid or expired authentication token.',
    });
  }
};

export const requireRole = (...allowedRoles: UserRole[]) => {
  return (req: Request, res: Response, next: NextFunction): void => {
    if (!req.user) {
      res.status(401).json({
        success: false,
        message: 'Authentication required.',
      });
      return;
    }

    if (!allowedRoles.includes(req.user.role)) {
      res.status(403).json({
        success: false,
        message: 'Access denied. You do not have permission to perform this action.',
      });
      return;
    }

    next();
  };
};
