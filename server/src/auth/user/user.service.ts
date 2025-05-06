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
import { PhoneService } from '../phone/phone.service';
import { StorageService } from '../storage/storage.service';

@Injectable()
export class UserService {
  constructor(
    private jwtService: JwtService,
    private configService: ConfigService,
    private supabaseService: SupabaseService,
    private phoneService: PhoneService,
    private storageService: StorageService,
  ) {}

  async signUp(dto: { phone: string }): Promise<{ message: string }> {
    try {
      // Check if user already exists
      const { data: existingUser } = await this.supabaseService
        .getClient()
        .from('users')
        .select('id')
        .eq('phone', dto.phone)
        .single();

      if (!existingUser) {
        // Create new user in our database
        const { error } = await this.supabaseService
          .getClient()
          .from('users')
          .insert({
            phone: dto.phone,
            phone_verified: false,
          });

        if (error) {
          throw new Error(`Error creating user: ${error.message}`);
        }
      }

      // Send OTP via Supabase/Twilio
      const result = await this.phoneService.sendOtp(dto.phone);
      if (!result.success) {
        throw new Error(result.error);
      }

      return { message: 'OTP sent successfully' };
    } catch (error) {
      throw error;
    }
  }

  async verifyPhone(dto: { phone: string; otp: string }): Promise<JwtToken> {
    // Verify OTP with Supabase/Twilio
    const result = await this.phoneService.verifyOtp(dto.phone, dto.otp);

    if (!result.success) {
      throw new UnauthorizedException('Invalid OTP');
    }

    // Get or create user in our database
    let user;
    const { data: existingUser, error: findError } = await this.supabaseService
      .getClient()
      .from('users')
      .select('id, phone, phone_verified')
      .eq('phone', dto.phone)
      .single();

    if (findError || !existingUser) {
      // If user doesn't exist in our DB yet, create one
      const { data: newUser, error: createError } = await this.supabaseService
        .getClient()
        .from('users')
        .insert({
          phone: dto.phone,
          phone_verified: true,
        })
        .select('id, phone, phone_verified')
        .single();

      if (createError) {
        throw new Error(`Failed to create user: ${createError.message}`);
      }

      user = newUser;
    } else {
      user = existingUser;

      // Update phone verification status if not already verified
      if (!user.phone_verified) {
        await this.supabaseService
          .getClient()
          .from('users')
          .update({ phone_verified: true })
          .eq('id', user.id);

        user.phone_verified = true;
      }
    }

    // Return JWT token
    return this.signToken(user.id, user.phone);
  }

  async getProfile(userId: string) {
    const { data: user, error } = await this.supabaseService
      .getClient()
      .from('users')
      .select(
        'id, name, phone, gender, email, pfp_url, phone_verified, created_at',
      )
      .eq('id', userId)
      .single();

    if (error || !user) {
      throw new NotFoundException('User not found');
    }

    return {
      id: user.id,
      name: user.name,
      phone: user.phone,
      gender: user.gender,
      email: user.email,
      pfpUrl: user.pfp_url,
      phoneVerified: user.phone_verified,
      createdAt: user.created_at,
    };
  }

  async updateProfile(
    userId: string,
    dto: { name?: string; gender?: string; email?: string },
  ) {
    const updateData: any = {};

    if (dto.name) updateData.name = dto.name;
    if (dto.gender) updateData.gender = dto.gender;
    if (dto.email) updateData.email = dto.email;

    const { data, error } = await this.supabaseService
      .getClient()
      .from('users')
      .update(updateData)
      .eq('id', userId)
      .select(
        'id, name, phone, gender, email, pfp_url, phone_verified, created_at',
      )
      .single();

    if (error) {
      throw new Error(`Failed to update profile: ${error.message}`);
    }

    return {
      id: data.id,
      name: data.name,
      phone: data.phone,
      gender: data.gender,
      email: data.email,
      pfpUrl: data.pfp_url,
      phoneVerified: data.phone_verified,
      createdAt: data.created_at,
    };
  }

  async uploadProfilePicture(userId: string, file: Express.Multer.File) {
    // Upload file to storage
    try {
      const publicUrl = await this.storageService.uploadFile(
        file,
        userId,
        'profile_picture',
      );

      // Update user record with profile picture URL
      const { error: updateError } = await this.supabaseService
        .getClient()
        .from('users')
        .update({ pfp_url: publicUrl })
        .eq('id', userId);

      if (updateError) {
        throw new Error(
          `Failed to update profile picture URL: ${updateError.message}`,
        );
      }

      return { url: publicUrl };
    } catch (error) {
      throw new Error(`Failed to upload profile picture: ${error.message}`);
    }
  }

  private signToken(userId: string, phone: string): JwtToken {
    const payload: JwtPayload = {
      sub: userId,
      phone,
      verified: true,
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
