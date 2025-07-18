import { IsOptional } from 'class-validator';

export class AcceptRideDto {
  // No fields needed - system will automatically select a vehicle
}

export class AcceptRideResponseDto {
  ride_id: string;
  driver_id: string;
  vehicle_id: string;
  status: 'accepted';
  pickup_time?: Date;
  updated_at: Date;
} 