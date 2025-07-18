import { IsNumber, IsOptional, IsString, IsUUID } from 'class-validator';
import { Transform } from 'class-transformer';
import { AcceptRideDto } from './accept-ride.dto';

export class CreateRideDto {
  pickup_location: {
    latitude: number;
    longitude: number;
  };
  dropoff_location: {
    latitude: number;
    longitude: number;
  };
  pickup_address: string;
  dropoff_address: string;
  vehicle_type: string;
  promo_code?: string;
}

export class CompleteRideDto {
  @IsString()
  @IsOptional()
  early_end_otp?: string;
}

export class RideResponseDto {
  ride_id: string;
  user_id: string;
  driver_id?: string;
  vehicle_id?: string;
  pickup_location: string;
  dropoff_location: string;
  pickup_address: string;
  dropoff_address: string;
  request_time: Date;
  pickup_time?: Date;
  dropoff_time?: Date;
  status: 'requested' | 'accepted' | 'in_progress' | 'completed' | 'cancelled';
  cancellation_reason?: string;
  base_fare?: number;
  distance_fare?: number;
  total_fare?: number;
  distance: number;
  promo_code_id?: string;
  created_at: Date;
  updated_at: Date;
  user?: {
    name: string;
    phone: string;
    email?: string;
    profilePicture?: string;
    status?: string;
  };
}

export class CancelRideDto {
  @IsString()
  reason: string;
}

export class DriverRideQueryDto {
  @IsString()
  @IsOptional()
  status?: 'requested' | 'accepted' | 'in_progress' | 'completed' | 'cancelled';
}

export class RideQueryDto {
  @IsUUID()
  @IsOptional()
  ride_id?: string;

  @IsString()
  @IsOptional()
  status?: 'requested' | 'accepted' | 'in_progress' | 'completed' | 'cancelled';
}

export { AcceptRideDto } from './accept-ride.dto';
export { StartRideDto } from './start-ride.dto';
