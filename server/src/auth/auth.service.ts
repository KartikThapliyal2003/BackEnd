import {
  ForbiddenException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import {
  AuthDto,
  SignInDto,
  VerifyEmailDto,
  ForgotPasswordDto,
  ResetPasswordDto,
  UpdateProfileDto,
} from './dto';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { SupabaseService } from './supabase/supabase.service';
import { JwtPayload, JwtToken } from './types';
import * as bcrypt from 'bcrypt';
import { StorageService } from './storage/storage.service';
import { EmailService } from './email/email.service';
import {
  calculateExpiryTime,
  generateOTP,
  generateToken,
} from './utils/token.utils';

@Injectable()
export class AuthService {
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

      const { data: user, error } = await this.supabaseService
        .getClient()
        .from('users')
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
        throw new Error(`Error creating user: ${error.message}`);
      }

      await this.emailService.sendVerificationEmail(
        user.email,
        user.name,
        verificationToken,
      );

      return this.signToken(user.id, user.email, false);
    } catch (error) {
      throw error;
    }
  }

  async signIn(dto: SignInDto): Promise<JwtToken> {
    const { data: user, error } = await this.supabaseService
      .getClient()
      .from('users')
      .select('id, email, hashed_password, is_email_verified')
      .eq('email', dto.email)
      .single();

    if (error || !user) {
      throw new UnauthorizedException('Invalid credentials');
    }

    const passwordMatches = await bcrypt.compare(
      dto.password,
      user.hashed_password,
    );

    if (!passwordMatches) {
      throw new UnauthorizedException('Invalid credentials');
    }

    return this.signToken(user.id, user.email, user.is_email_verified);
  }

  async verifyEmail(dto: VerifyEmailDto): Promise<JwtToken> {
    const { data: user, error } = await this.supabaseService
      .getClient()
      .from('users')
      .select(
        'id, email, verification_token, verification_token_expires, is_email_verified',
      )
      .eq('email', dto.email)
      .single();

    if (error || !user) {
      throw new NotFoundException('User not found');
    }

    if (user.is_email_verified) {
      throw new ForbiddenException('Email already verified');
    }

    if (!user.verification_token) {
      throw new ForbiddenException('Verification token not found');
    }

    const tokenExpiry = new Date(user.verification_token_expires);
    if (tokenExpiry < new Date()) {
      throw new ForbiddenException(
        'Verification token has expired. Please request a new one.',
      );
    }

    if (user.verification_token !== dto.otp) {
      throw new UnauthorizedException('Invalid verification code');
    }

    const { error: updateError } = await this.supabaseService
      .getClient()
      .from('users')
      .update({
        is_email_verified: true,
        verification_token: null,
        verification_token_expires: null,
      })
      .eq('id', user.id);

    if (updateError) {
      throw new Error(`Failed to verify email: ${updateError.message}`);
    }

    return this.signToken(user.id, user.email, true);
  }

  async forgotPassword(dto: ForgotPasswordDto): Promise<{ message: string }> {
    const { data: user, error } = await this.supabaseService
      .getClient()
      .from('users')
      .select('id, email, name')
      .eq('email', dto.email)
      .single();

    if (error || !user) {
      return {
        message:
          'If this email exists in our system, a password reset link has been sent.',
      };
    }

    const resetToken = generateToken();
    const resetTokenExpires = calculateExpiryTime(1); // 1 hour expiry

    await this.supabaseService
      .getClient()
      .from('users')
      .update({
        password_reset_token: resetToken,
        password_reset_token_expires: resetTokenExpires.toISOString(),
      })
      .eq('id', user.id);

    await this.emailService.sendPasswordResetEmail(
      user.email,
      user.name,
      resetToken,
    );

    return { message: 'Password reset email sent successfully' };
  }

  async resetPassword(dto: ResetPasswordDto): Promise<{ message: string }> {
    const { data: user, error } = await this.supabaseService
      .getClient()
      .from('users')
      .select('id, password_reset_token_expires')
      .eq('password_reset_token', dto.token)
      .single();

    if (error || !user) {
      throw new UnauthorizedException('Invalid or expired token');
    }

    const tokenExpiry = new Date(user.password_reset_token_expires);
    if (tokenExpiry < new Date()) {
      throw new UnauthorizedException('Password reset token has expired');
    }

    const hashedPassword = await bcrypt.hash(dto.password, 10);

    const { error: updateError } = await this.supabaseService
      .getClient()
      .from('users')
      .update({
        hashed_password: hashedPassword,
        password_reset_token: null,
        password_reset_token_expires: null,
      })
      .eq('id', user.id);

    if (updateError) {
      throw new Error(`Failed to reset password: ${updateError.message}`);
    }

    return { message: 'Password has been reset successfully' };
  }

  async getProfile(userId: string) {
    const { data: user, error } = await this.supabaseService
      .getClient()
      .from('users')
      .select(
        'id, name, email, phone, address, vehicle_number, vehicle_model, vehicle_year, adhar_card_url, rc_book_url, driving_license_url, is_email_verified, created_at',
      )
      .eq('id', userId)
      .single();

    if (error || !user) {
      throw new NotFoundException('User not found');
    }

    return {
      id: user.id,
      name: user.name,
      email: user.email,
      phone: user.phone,
      address: user.address,
      vehicleNumber: user.vehicle_number,
      vehicleModel: user.vehicle_model,
      vehicleYear: user.vehicle_year,
      adharCardUrl: user.adhar_card_url,
      rcBookUrl: user.rc_book_url,
      drivingLicenseUrl: user.driving_license_url,
      isEmailVerified: user.is_email_verified,
      createdAt: user.created_at,
    };
  }

  async updateProfile(userId: string, dto: UpdateProfileDto) {
    const updateData: Record<string, any> = {};

    if (dto.name) updateData.name = dto.name;
    if (dto.phone) updateData.phone = dto.phone;
    if (dto.address) updateData.address = dto.address;
    if (dto.vehicleNumber) updateData.vehicle_number = dto.vehicleNumber;
    if (dto.vehicleModel) updateData.vehicle_model = dto.vehicleModel;
    if (dto.vehicleYear) updateData.vehicle_year = dto.vehicleYear;

    const { error } = await this.supabaseService
      .getClient()
      .from('users')
      .update(updateData)
      .eq('id', userId);

    if (error) {
      throw new Error(`Failed to update profile: ${error.message}`);
    }

    return this.getProfile(userId);
  }

  async resendVerificationEmail(email: string): Promise<{ message: string }> {
    const { data: user, error } = await this.supabaseService
      .getClient()
      .from('users')
      .select('id, email, name, is_email_verified')
      .eq('email', email)
      .single();

    if (error || !user) {
      throw new NotFoundException('User not found');
    }

    if (user.is_email_verified) {
      throw new ForbiddenException('Email already verified');
    }

    const verificationToken = generateOTP();
    const verificationTokenExpires = calculateExpiryTime(24); // 24 hours

    await this.supabaseService
      .getClient()
      .from('users')
      .update({
        verification_token: verificationToken,
        verification_token_expires: verificationTokenExpires.toISOString(),
      })
      .eq('id', user.id);

    await this.emailService.sendVerificationEmail(
      user.email,
      user.name,
      verificationToken,
    );

    return { message: 'Verification email resent successfully' };
  }

  async uploadDocuments(
    userId: string,
    adharCard: Express.Multer.File,
    rcBook: Express.Multer.File,
    drivingLicense: Express.Multer.File,
  ) {
    try {
      const adharCardUrl = await this.storageService.uploadFile(
        adharCard,
        userId,
        'adhar',
      );
      const rcBookUrl = await this.storageService.uploadFile(
        rcBook,
        userId,
        'rc',
      );
      const drivingLicenseUrl = await this.storageService.uploadFile(
        drivingLicense,
        userId,
        'dl',
      );

      const { error } = await this.supabaseService
        .getClient()
        .from('users')
        .update({
          adhar_card_url: adharCardUrl,
          rc_book_url: rcBookUrl,
          driving_license_url: drivingLicenseUrl,
        })
        .eq('id', userId);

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

  private async signToken(
    userId: string,
    email: string,
    verified: boolean,
  ): Promise<JwtToken> {
    const payload: JwtPayload = {
      sub: userId,
      email,
      verified,
    };

    const token = await this.jwtService.signAsync(payload, {
      secret: this.configService.get('JWT_SECRET'),
      expiresIn: '7d',
    });

    return {
      access_token: token,
    };
  }
}
