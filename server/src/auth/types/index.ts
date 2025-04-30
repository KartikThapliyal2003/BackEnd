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

export interface JwtPayload {
  sub: string;
  email: string;
  verified: boolean;
}

export interface JwtToken {
  access_token: string;
}
