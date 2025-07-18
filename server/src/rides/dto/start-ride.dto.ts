import { IsString, IsNotEmpty, Length } from 'class-validator';

export class StartRideDto {
  @IsString()
  @IsNotEmpty()
  @Length(6, 6, { message: 'OTP must be exactly 6 digits' })
  otp: string;
}

export class StartRideResponseDto {
  ride_id: string;
  status: 'in_progress';
  pickup_time: Date;
  updated_at: Date;
} 