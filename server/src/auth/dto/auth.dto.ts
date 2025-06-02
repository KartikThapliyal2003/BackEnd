import {
  IsBoolean,
  IsEmail,
  IsOptional,
  IsPhoneNumber,
  IsString,
  ValidateIf,
  IsDateString,
  IsNotEmpty,
} from 'class-validator';

export class SendOtpDto {
  @IsPhoneNumber()
  phone: string;
}

export class VerifyOtpDto {
  @IsPhoneNumber()
  phone: string;

  @IsString()
  otp: string;

  @IsBoolean()
  @IsOptional()
  isDriver?: boolean;
}

export class UploadDriverDocumentDto {
  @IsString()
  @IsNotEmpty()
  licenseNumber: string;

  @IsDateString()
  @IsNotEmpty()
  licenseExpiryDate: string;

  @IsString()
  @IsNotEmpty()
  insuranceNumber: string;

  @IsDateString()
  @IsNotEmpty()
  insuranceExpiryDate: string;

  @IsString()
  @IsNotEmpty()
  rcNumber: string;

  @IsDateString()
  @IsNotEmpty()
  rcExpiryDate: string;
}

export class SignUpDto {
  @IsPhoneNumber()
  phone: string;

  @IsString()
  @IsOptional()
  name?: string;

  @IsEmail()
  @IsOptional()
  email?: string;

  @IsString()
  @IsOptional()
  profilePicture?: string;

  @IsBoolean()
  @IsOptional()
  isDriver?: boolean;

  @ValidateIf((o) => o.isDriver === true)
  @IsString()
  @IsNotEmpty({ message: 'Address is required for drivers' })
  address?: string;
}

export class UpdateProfileDto {
  @IsString()
  @IsOptional()
  name?: string;

  @IsString()
  @IsOptional()
  email?: string;

  @IsBoolean()
  @IsOptional()
  isDriver?: boolean;

  @ValidateIf((o) => o.isDriver === true)
  @IsString()
  @IsOptional()
  licenseNumber?: string;

  @ValidateIf((o) => o.isDriver === true)
  @IsString()
  @IsOptional()
  address?: string;
}
