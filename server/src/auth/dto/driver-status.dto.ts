import { IsBoolean, IsOptional, IsString } from 'class-validator';

export class SetOnlineStatusDto {
  @IsBoolean()
  isOnline: boolean;
}

export class SetAvailabilityStatusDto {
  @IsBoolean()
  isAvailable: boolean;
}

export class DriverStatusResponseDto {
  is_online: boolean;
  is_available: boolean;
  verification_status: string;
}

export class OnlineDriverResponseDto {
  driver_id: string;
  user_id: string;
  current_location: string | null;
  is_online: boolean;
  is_available: boolean;
  verification_status: string;
  total_rides: number;
  average_rating: number;
  user: {
    name: string;
    phone: string;
  };
  vehicles: Array<{
    vehicle_id: string;
    vehicle_type: string;
    make: string;
    model: string;
    license_plate: string;
  }>;
} 