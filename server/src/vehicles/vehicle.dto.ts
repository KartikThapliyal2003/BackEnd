import {
  IsEnum,
  IsString,
  IsInt,
  Min,
  Max,
  IsNotEmpty,
  IsOptional,
} from 'class-validator';

export enum VehicleType {
  BIKE_LITE = 'bike_lite',
  BIKE = 'bike',
  AUTO = 'auto',
  CAB_ECONOMY = 'cab_economy',
  CAB_PREMIUM = 'cab_premium',
  CAB_XL = 'cab_xl',
}

export class CreateVehicleDto {
  @IsEnum(VehicleType)
  @IsNotEmpty()
  vehicleType: VehicleType;

  @IsString()
  @IsNotEmpty()
  registrationNumber: string;

  @IsString()
  @IsNotEmpty()
  model: string;

  @IsString()
  @IsNotEmpty()
  make: string;

  @IsInt()
  @Min(1900)
  @Max(new Date().getFullYear() + 1)
  year: number;
}

export class UpdateVehicleDto {
  @IsEnum(VehicleType)
  vehicleType?: VehicleType;

  @IsString()
  model?: string;

  @IsString()
  make?: string;

  @IsInt()
  @Min(1900)
  @Max(new Date().getFullYear() + 1)
  year?: number;
}
