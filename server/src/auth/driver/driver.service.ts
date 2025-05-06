import {
  ForbiddenException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { SupabaseService } from '../supabase/supabase.service';
import { JwtPayload, JwtToken } from '../types';
import * as bcrypt from 'bcrypt';
import { StorageService } from '../storage/storage.service';
import { EmailService } from '../email/email.service';
import {
  calculateExpiryTime,
  generateOTP,
  generateToken,
} from '../utils/token.utils';
import {
  AuthDto,
  SignInDto,
  VerifyEmailDto,
  ForgotPasswordDto,
  ResetPasswordDto,
  UpdateProfileDto,
} from '../dto';

@Injectable()
export class DriverService {
  constructor(
    private jwtService: JwtService,
    private configService: ConfigService,
    private supabaseService: SupabaseService,
    private storageService: StorageService,
    private emailService: EmailService,
  ) {}

  async signUp(dto: AuthDto): Promise<JwtToken> {
    try {
      const hashedPassword = await bcrypt.hash(dto.password, 10);

      const verificationToken = generateOTP();
      const verificationTokenExpires = calculateExpiryTime(24); // 24 hours

      const { data: driver, error } = await this.supabaseService
        .getClient()
        .from('drivers')
        .insert({
          email: dto.email,
          name: dto.name,
          phone: dto.phone || null,
          address: dto.address || null,
          vehicle_number: dto.vehicleNumber || null,
          vehicle_model: dto.vehicleModel || null,
          vehicle_year: dto.vehicleYear || null,
          hashed_password: hashedPassword,
          is_email_verified: false,
          verification_token: verificationToken,
          verification_token_expires: verificationTokenExpires.toISOString(),
        })
        .select('id, email, name')
        .single();

      if (error) {
        if (error.code === '23505') {
          throw new ForbiddenException('Email already exists');
        }
        throw new Error(`Error creating driver: ${error.message}`);
      }

      await this.emailService.sendVerificationEmail(
        driver.email,
        driver.name,
        verificationToken,
      );

      return this.signToken(driver.id, driver.email, false);
    } catch (error) {
      throw error;
    }
  }

  async signIn(dto: SignInDto): Promise<JwtToken> {
    const { data: driver, error } = await this.supabaseService
      .getClient()
      .from('drivers')
      .select('id, email, hashed_password, is_email_verified')
      .eq('email', dto.email)
      .single();

    if (error || !driver) {
      throw new UnauthorizedException('Invalid credentials');
    }

    const isPasswordValid = await bcrypt.compare(
      dto.password,
      driver.hashed_password,
    );

    if (!isPasswordValid) {
      throw new UnauthorizedException('Invalid credentials');
    }

    return this.signToken(driver.id, driver.email, driver.is_email_verified);
  }

  async verifyEmail(dto: VerifyEmailDto): Promise<JwtToken> {
    const { data: driver, error } = await this.supabaseService
      .getClient()
      .from('drivers')
      .select('id, email, verification_token, verification_token_expires')
      .eq('email', dto.email)
      .single();

    if (error || !driver) {
      throw new NotFoundException('Driver not found');
    }

    if (!driver.verification_token || !driver.verification_token_expires) {
      throw new UnauthorizedException('No verification token found');
    }

    if (new Date(driver.verification_token_expires) < new Date()) {
      throw new UnauthorizedException('Verification token expired');
    }

    if (driver.verification_token !== dto.otp) {
      throw new UnauthorizedException('Invalid verification token');
    }

    const { error: updateError } = await this.supabaseService
      .getClient()
      .from('drivers')
      .update({
        is_email_verified: true,
        verification_token: null,
        verification_token_expires: null,
      })
      .eq('id', driver.id);

    if (updateError) {
      throw new Error(
        `Failed to update verification status: ${updateError.message}`,
      );
    }

    return this.signToken(driver.id, driver.email, true);
  }

  async resendVerificationEmail(email: string): Promise<{ message: string }> {
    const { data: driver, error } = await this.supabaseService
      .getClient()
      .from('drivers')
      .select('id, name, is_email_verified')
      .eq('email', email)
      .single();

    if (error || !driver) {
      throw new NotFoundException('Driver not found');
    }

    if (driver.is_email_verified) {
      throw new ForbiddenException('Email already verified');
    }

    const verificationToken = generateOTP();
    const verificationTokenExpires = calculateExpiryTime(24); // 24 hours

    const { error: updateError } = await this.supabaseService
      .getClient()
      .from('drivers')
      .update({
        verification_token: verificationToken,
        verification_token_expires: verificationTokenExpires.toISOString(),
      })
      .eq('id', driver.id);

    if (updateError) {
      throw new Error(
        `Failed to update verification token: ${updateError.message}`,
      );
    }

    await this.emailService.sendVerificationEmail(
      email,
      driver.name,
      verificationToken,
    );

    return { message: 'Verification email sent' };
  }

  async forgotPassword(dto: ForgotPasswordDto): Promise<{ message: string }> {
    const { data: driver, error } = await this.supabaseService
      .getClient()
      .from('drivers')
      .select('id, name')
      .eq('email', dto.email)
      .single();

    if (error || !driver) {
      throw new NotFoundException('Driver not found');
    }

    const resetToken = generateToken();
    const resetTokenExpires = calculateExpiryTime(1); // 1 hour

    const { error: updateError } = await this.supabaseService
      .getClient()
      .from('drivers')
      .update({
        password_reset_token: resetToken,
        password_reset_token_expires: resetTokenExpires.toISOString(),
      })
      .eq('id', driver.id);

    if (updateError) {
      throw new Error(`Failed to update reset token: ${updateError.message}`);
    }

    await this.emailService.sendPasswordResetEmail(
      dto.email,
      driver.name,
      resetToken,
    );

    return { message: 'Password reset email sent' };
  }

  async resetPassword(dto: ResetPasswordDto): Promise<{ message: string }> {
    const { data: driver, error } = await this.supabaseService
      .getClient()
      .from('drivers')
      .select('id, password_reset_token, password_reset_token_expires')
      .eq('password_reset_token', dto.token)
      .single();

    if (error || !driver) {
      throw new UnauthorizedException('Invalid reset token');
    }

    if (!driver.password_reset_token_expires) {
      throw new UnauthorizedException('No reset token found');
    }

    if (new Date(driver.password_reset_token_expires) < new Date()) {
      throw new UnauthorizedException('Reset token expired');
    }

    const hashedPassword = await bcrypt.hash(dto.password, 10);

    const { error: updateError } = await this.supabaseService
      .getClient()
      .from('drivers')
      .update({
        hashed_password: hashedPassword,
        password_reset_token: null,
        password_reset_token_expires: null,
      })
      .eq('id', driver.id);

    if (updateError) {
      throw new Error(`Failed to update password: ${updateError.message}`);
    }

    return { message: 'Password reset successful' };
  }

  async getProfile(driverId: string) {
    const { data: driver, error } = await this.supabaseService
      .getClient()
      .from('drivers')
      .select(
        'id, name, email, phone, address, vehicle_number, vehicle_model, vehicle_year, adhar_card_url, rc_book_url, driving_license_url, is_email_verified, created_at',
      )
      .eq('id', driverId)
      .single();

    if (error || !driver) {
      throw new NotFoundException('Driver not found');
    }

    return {
      id: driver.id,
      name: driver.name,
      email: driver.email,
      phone: driver.phone,
      address: driver.address,
      vehicleNumber: driver.vehicle_number,
      vehicleModel: driver.vehicle_model,
      vehicleYear: driver.vehicle_year,
      adharCardUrl: driver.adhar_card_url,
      rcBookUrl: driver.rc_book_url,
      drivingLicenseUrl: driver.driving_license_url,
      isEmailVerified: driver.is_email_verified,
      createdAt: driver.created_at,
    };
  }

  async updateProfile(driverId: string, dto: UpdateProfileDto) {
    const updateData: Record<string, any> = {};

    if (dto.name) updateData.name = dto.name;
    if (dto.phone) updateData.phone = dto.phone;
    if (dto.address) updateData.address = dto.address;
    if (dto.vehicleNumber) updateData.vehicle_number = dto.vehicleNumber;
    if (dto.vehicleModel) updateData.vehicle_model = dto.vehicleModel;
    if (dto.vehicleYear) updateData.vehicle_year = dto.vehicleYear;

    const { error } = await this.supabaseService
      .getClient()
      .from('drivers')
      .update(updateData)
      .eq('id', driverId);

    if (error) {
      throw new Error(`Failed to update profile: ${error.message}`);
    }

    return this.getProfile(driverId);
  }

  async uploadDocuments(
    driverId: string,
    adharCard: Express.Multer.File,
    rcBook: Express.Multer.File,
    drivingLicense: Express.Multer.File,
  ) {
    try {
      const adharCardUrl = await this.storageService.uploadFile(
        adharCard,
        driverId,
        'adhar',
      );
      const rcBookUrl = await this.storageService.uploadFile(
        rcBook,
        driverId,
        'rc',
      );
      const drivingLicenseUrl = await this.storageService.uploadFile(
        drivingLicense,
        driverId,
        'dl',
      );

      const { error } = await this.supabaseService
        .getClient()
        .from('drivers')
        .update({
          adhar_card_url: adharCardUrl,
          rc_book_url: rcBookUrl,
          driving_license_url: drivingLicenseUrl,
        })
        .eq('id', driverId);

      if (error) {
        throw new Error(`Failed to update document URLs: ${error.message}`);
      }

      return {
        adharCardUrl,
        rcBookUrl,
        drivingLicenseUrl,
      };
    } catch (error) {
      throw error;
    }
  }

  private signToken(
    driverId: string,
    email: string,
    verified: boolean,
  ): JwtToken {
    const payload: JwtPayload = {
      sub: driverId,
      email,
      verified,
    };

    const secret = this.configService.get('JWT_SECRET');
    const expiresIn = this.configService.get('JWT_EXPIRES_IN') || '15d';

    const token = this.jwtService.sign(payload, {
      secret,
      expiresIn,
    });

    return { access_token: token };
  }
}
