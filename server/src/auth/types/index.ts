import { Request } from 'express';

export interface User {
  id: string;
  name: string;
  phone: string;
  email: string;
  address: string;
  vehicleNumber: string;
  vehicleModel: string;
  vehicleYear: string;
  adharCardUrl: string;
  rcBookUrl: string;
  drivingLicenseUrl: string;
  hashedPassword: string;
  isEmailVerified: boolean;
  verificationToken: string | null;
  verificationTokenExpires: Date | null;
  passwordResetToken: string | null;
  passwordResetTokenExpires: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface AppUser {
  id: string;
  phone: string;
  name?: string;
  gender?: string;
  email?: string;
  pfpUrl?: string;
  phoneVerified: boolean;
  createdAt: Date;
}

export interface JwtPayload {
  sub: string;
  phone: string;
  isDriver: boolean;
  status: string;
  email?: string;
  iat?: number;
  exp?: number;
}

export interface RefreshTokenPayload {
  sub: string;
  tokenId: string;
  iat?: number;
  exp?: number;
}

export interface JwtToken {
  access_token: string;
}

export interface RequestWithUser extends Request {
  user: JwtPayload;
}
