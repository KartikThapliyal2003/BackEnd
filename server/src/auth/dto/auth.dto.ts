import {
  IsBoolean,
  IsEmail,
  IsOptional,
  IsPhoneNumber,
  IsString,
  ValidateIf,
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
  documentType: 'license' | 'insurance' | 'registration' | 'adhar';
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
