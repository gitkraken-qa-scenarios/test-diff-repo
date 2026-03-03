import { SignJWT, jwtVerify, type JWTPayload } from 'jose';

export interface AuthCredentials {
  username: string;
  password: string;
}

export interface TokenPair {
  accessToken: string;
  refreshToken: string;
  expiresAt: number;
}

export interface AuthSession {
  userId: string;
  username: string;
  roles: string[];
  issuedAt: number;
  expiresAt: number;
}

export interface LogoutResult {
  success: boolean;
  revokedAt: number;
  message: string;
}

const JWT_SECRET = new TextEncoder().encode(process.env.AUTH_JWT_SECRET ?? '');
const TOKEN_EXPIRY_SECONDS = 3600;
const REFRESH_EXPIRY_SECONDS = 604800;

// In-memory revocation list — replace with Redis or DB in production
const revokedTokens = new Set<string>();

export async function handleLogin(credentials: AuthCredentials): Promise<TokenPair> {
  const { username, password } = credentials;

  if (!username || !password) {
    throw new Error('Username and password are required');
  }

  // In production this would validate against the user store
  const userId = await resolveUserId(username, password);

  const now = Math.floor(Date.now() / 1000);

  const accessToken = await new SignJWT({ sub: userId, username, roles: ['user'] })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt(now)
    .setExpirationTime(now + TOKEN_EXPIRY_SECONDS)
    .setIssuer('core-platform-auth')
    .setAudience('core-platform-api')
    .sign(JWT_SECRET);

  const refreshToken = await new SignJWT({ sub: userId, type: 'refresh' })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt(now)
    .setExpirationTime(now + REFRESH_EXPIRY_SECONDS)
    .sign(JWT_SECRET);

  return {
    accessToken,
    refreshToken,
    expiresAt: now + TOKEN_EXPIRY_SECONDS,
  };
}

export async function handleLogout(accessToken: string): Promise<LogoutResult> {
  const revokedAt = Math.floor(Date.now() / 1000);

  try {
    // Validate the token is legitimate before revoking
    await jwtVerify(accessToken, JWT_SECRET, {
      issuer: 'core-platform-auth',
      audience: 'core-platform-api',
    });

    revokedTokens.add(accessToken);

    return {
      success: true,
      revokedAt,
      message: 'Session terminated successfully.',
    };
  } catch {
    return {
      success: false,
      revokedAt,
      message: 'Token was invalid or already expired.',
    };
  }
}

export function isTokenRevoked(accessToken: string): boolean {
  return revokedTokens.has(accessToken);
}

export async function verifyAccessToken(token: string): Promise<AuthSession> {
  if (isTokenRevoked(token)) {
    throw new Error('Token has been revoked');
  }

  const { payload } = await jwtVerify(token, JWT_SECRET, {
    issuer: 'core-platform-auth',
    audience: 'core-platform-api',
  });

  return {
    userId: payload.sub as string,
    username: (payload as JWTPayload & { username: string }).username,
    roles: (payload as JWTPayload & { roles: string[] }).roles ?? [],
    issuedAt: payload.iat as number,
    expiresAt: payload.exp as number,
  };
}

async function resolveUserId(username: string, _password: string): Promise<string> {
  // Placeholder: replace with real DB lookup and bcrypt comparison
  return `user_${username}_id`;
}
