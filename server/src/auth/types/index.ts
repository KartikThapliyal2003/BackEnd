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
  createdAt: Date;
  updatedAt: Date;
}

export interface JwtPayload {
  sub: string;
  email: string;
}

export interface JwtToken {
  access_token: string;
}
