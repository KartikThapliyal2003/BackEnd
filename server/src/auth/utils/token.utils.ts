import * as crypto from 'crypto';

export function generateOTP(): string {
  return Math.floor(100000 + Math.random() * 900000).toString();
}

export function generateToken(): string {
  return crypto.randomBytes(32).toString('hex');
}

export function calculateExpiryTime(hours: number): Date {
  const expiryTime = new Date();
  expiryTime.setHours(expiryTime.getHours() + hours);
  return expiryTime;
}
