import {
  Injectable,
  NotFoundException,
  UnauthorizedException,
  Response,
  ForbiddenException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { SupabaseService } from './supabase/supabase.service';
import { PhoneService } from './phone/phone.service';
import { StorageService } from './storage/storage.service';
import { TokenService } from './token/token.service';
import { Response as ExpressResponse } from 'express';
import { SignUpDto } from './dto/auth.dto';
import { UploadDriverDocumentDto } from './dto/auth.dto';

@Injectable()
export class AuthService {
  constructor(
    private readonly configService: ConfigService,
    private readonly supabaseService: SupabaseService,
    private readonly phoneService: PhoneService,
    private readonly storageService: StorageService,
    private readonly tokenService: TokenService,
  ) {}

  async sendOtp(dto: { phone: string }): Promise<{ message: string }> {
    try {
      // Send OTP via Phone Service
      const result = await this.phoneService.sendOtp(dto.phone);
      if (!result.success) {
        throw new Error(result.error);
      }

      return { message: 'OTP sent successfully' };
    } catch (error) {
      throw error;
    }
  }

  async verifyOtp(
    dto: { phone: string; otp: string; isDriver?: boolean },
    res: ExpressResponse,
  ): Promise<{ access_token: string; isNewUser: boolean }> {
    // Verify OTP
    const result = await this.phoneService.verifyOtp(dto.phone, dto.otp);
    if (!result.success) {
      throw new UnauthorizedException('Invalid OTP');
    }

    // Get or create user
    let user;
    let isNewUser = false;
    const { data: existingUser, error: findError } = await this.supabaseService
      .getClient()
      .from('users')
      .select('user_id, phone, status, email, name, profile_picture')
      .eq('phone', dto.phone)
      .single();

    if (findError || !existingUser) {
      isNewUser = true;
      // Create new user
      const { data: newUser, error: createError } = await this.supabaseService
        .getClient()
        .from('users')
        .insert({
          phone: dto.phone,
          status: 'active',
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        })
        .select('user_id, phone, status, email, name, profile_picture')
        .single();

      if (createError) {
        throw new Error(`Failed to create user: ${createError.message}`);
      }

      user = newUser;

      // If user is a driver, create driver record
      if (dto.isDriver) {
        const { error: driverError } = await this.supabaseService
          .getClient()
          .from('drivers')
          .insert({
            user_id: user.user_id,
            verification_status: 'pending',
            is_available: false,
          });

        if (driverError) {
          throw new Error(
            `Failed to create driver record: ${driverError.message}`,
          );
        }
      }
    } else {
      user = existingUser;
    }

    // Generate access token with status
    const accessToken = this.tokenService.generateAccessToken({
      sub: user.user_id,
      phone: user.phone,
      isDriver: dto.isDriver || false,
      status: user.status,
      email: user.email || undefined,
    });

    const refreshToken = this.tokenService.generateRefreshToken(user.user_id);

    // Store refresh token in database
    const { error: storeError } = await this.supabaseService
      .getClient()
      .from('refresh_tokens')
      .insert({
        user_id: user.user_id,
        token: refreshToken,
        expires_at: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // 7 days from now
      });

    if (storeError) {
      throw new Error(`Failed to store refresh token: ${storeError}`);
    }

    // Set refresh token as HTTP-only cookie
    res.cookie('refresh_token', refreshToken, {
      httpOnly: true,
      secure: true,
      sameSite: 'strict',
      maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
    });

    // Return access token and isNewUser flag in response
    return { access_token: accessToken, isNewUser };
  }

  async refreshToken(
    refreshToken: string,
    res: ExpressResponse,
  ): Promise<{ access_token: string }> {
    try {
      // Verify refresh token
      const payload = this.tokenService.verifyRefreshToken(refreshToken);

      // Check if refresh token exists and is not revoked
      const { data: tokenData, error: tokenError } = await this.supabaseService
        .getClient()
        .from('refresh_tokens')
        .select('id, is_revoked, expires_at')
        .eq('token', refreshToken)
        .single();

      if (
        tokenError ||
        !tokenData ||
        tokenData.is_revoked ||
        new Date(tokenData.expires_at) < new Date()
      ) {
        throw new ForbiddenException('Invalid refresh token');
      }

      // Get user data
      const { data: user, error: userError } = await this.supabaseService
        .getClient()
        .from('users')
        .select('user_id, phone, status, email')
        .eq('user_id', payload.sub)
        .single();

      if (userError || !user) {
        throw new NotFoundException('User not found');
      }

      // Check if user is a driver
      const { data: driver } = await this.supabaseService
        .getClient()
        .from('drivers')
        .select('driver_id')
        .eq('user_id', user.user_id)
        .single();

      // Generate new access token with status
      const accessToken = this.tokenService.generateAccessToken({
        sub: user.user_id,
        phone: user.phone,
        isDriver: !!driver,
        status: user.status,
        email: user.email || undefined,
      });

      const newRefreshToken = this.tokenService.generateRefreshToken(
        user.user_id,
      );

      // Store new refresh token
      const { error: storeError } = await this.supabaseService
        .getClient()
        .from('refresh_tokens')
        .insert({
          user_id: user.user_id,
          token: newRefreshToken,
          expires_at: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // 7 days from now
        });

      if (storeError) {
        throw new Error(`Failed to store refresh token: ${storeError}`);
      }

      // Revoke old refresh token
      await this.supabaseService
        .getClient()
        .from('refresh_tokens')
        .update({ is_revoked: true })
        .eq('id', tokenData.id);

      // Set new refresh token as HTTP-only cookie
      res.cookie('refresh_token', newRefreshToken, {
        httpOnly: true,
        secure: true,
        sameSite: 'strict',
        maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
      });

      // Return only access token in response
      return { access_token: accessToken };
    } catch (error) {
      if (
        error instanceof UnauthorizedException ||
        error instanceof NotFoundException ||
        error instanceof ForbiddenException
      ) {
        throw error;
      }
      throw new UnauthorizedException('Invalid refresh token');
    }
  }

  async logout(
    userId: string,
    refreshToken: string,
    res: ExpressResponse,
  ): Promise<void> {
    // Revoke refresh token
    await this.supabaseService
      .getClient()
      .from('refresh_tokens')
      .update({ is_revoked: true })
      .eq('user_id', userId)
      .eq('token', refreshToken);

    // Clear refresh token cookie
    res.clearCookie('refresh_token', {
      httpOnly: true,
      secure: true,
      sameSite: 'strict',
      path: '/',
    });
  }

  async logoutAll(userId: string, res: ExpressResponse): Promise<void> {
    // Revoke all refresh tokens for user
    await this.supabaseService
      .getClient()
      .from('refresh_tokens')
      .update({ is_revoked: true })
      .eq('user_id', userId)
      .eq('is_revoked', false);

    // Clear refresh token cookie
    res.clearCookie('refresh_token', {
      httpOnly: true,
      secure: true,
      sameSite: 'strict',
      path: '/',
    });
  }

  async getProfile(userId: string) {
    const { data: user, error } = await this.supabaseService
      .getClient()
      .from('users')
      .select(
        'user_id, name, phone, email, profile_picture, status, created_at',
      )
      .eq('user_id', userId)
      .single();

    if (error) {
      console.error(`Error fetching user profile: ${error.message}`);
      throw new NotFoundException('User not found');
    }

    return {
      userId: user.user_id,
      name: user.name,
      phone: user.phone,
      email: user.email,
      profilePicture: user.profile_picture,
      status: user.status,
      createdAt: user.created_at,
    };
  }

  async getDriverProfile(userId: string) {
    console.log('userId', userId);
    const { data: driver, error } = await this.supabaseService
      .getClient()
      .from('drivers')
      .select(
        `
        driver_id,
        user_id,
        address,
        license_number,
        verification_status,
        current_location,
        is_available,
        total_rides,
        average_rating,
        license_document_number,
        license_file_path,
        license_expiry_date,
        insurance_document_number,
        insurance_file_path,
        insurance_expiry_date,
        rc_number,
        rc_file_path,
        rc_expiry_date,
        documents_verification_status,
        documents_verified_by,
        documents_verification_date,
        documents_rejection_reason,
        created_at,
        updated_at,
        users (
          user_id,
          name,
          phone,
          email,
          profile_picture,
          status,
          created_at,
          updated_at
        )
      `,
      )
      .eq('user_id', userId)
      .single();

    if (error) {
      console.error(`Error fetching driver profile: ${error.message}`);
      throw new NotFoundException('Driver profile not found');
    }

    return {
      ...driver,
      user: driver.users,
    };
  }

  async updateProfile(
    userId: string,
    dto: {
      name?: string;
      email?: string;
      address?: string;
      isDriver?: boolean;
    },
  ) {
    const updateData: any = {};
    if (dto.name) updateData.name = dto.name;
    if (dto.email) updateData.email = dto.email;

    const { data, error } = await this.supabaseService
      .getClient()
      .from('users')
      .update(updateData)
      .eq('user_id', userId)
      .select(
        'user_id, name, phone, email, profile_picture, status, created_at',
      )
      .single();

    if (error) {
      throw new Error(`Failed to update profile: ${error.message}`);
    }

    // If user is a driver and address is provided, update driver's address
    if (dto.isDriver && dto.address) {
      const { error: driverError } = await this.supabaseService
        .getClient()
        .from('drivers')
        .update({ address: dto.address })
        .eq('user_id', userId);

      if (driverError) {
        throw new Error(
          `Failed to update driver address: ${driverError.message}`,
        );
      }
    }

    return {
      userId: data.user_id,
      name: data.name,
      phone: data.phone,
      email: data.email,
      profilePicture: data.profile_picture,
      status: data.status,
      createdAt: data.created_at,
    };
  }

  async uploadProfilePicture(userId: string, file: Express.Multer.File) {
    try {
      const publicUrl = await this.storageService.uploadFile(
        file,
        'profile_pictures',
        `${userId}/${file.originalname}`,
      );

      const { error: updateError } = await this.supabaseService
        .getClient()
        .from('users')
        .update({ profile_picture: publicUrl })
        .eq('user_id', userId);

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

  async uploadDriverDocument(
    userId: string,
    dto: UploadDriverDocumentDto,
    files: {
      licenseFile?: Express.Multer.File[];
      insuranceFile?: Express.Multer.File[];
      rcFile?: Express.Multer.File[];
    },
  ) {
    try {
      // First check if user is a driver
      const { data: driver, error: driverError } = await this.supabaseService
        .getClient()
        .from('drivers')
        .select('driver_id')
        .eq('user_id', userId)
        .single();

      if (driverError || !driver) {
        throw new NotFoundException('Driver profile not found');
      }

      // Upload files and get URLs
      const licenseFileUrl = files.licenseFile?.[0]
        ? await this.storageService.uploadFile(
            files.licenseFile[0],
            'driver_documents',
            `${userId}/license/${files.licenseFile[0].originalname}`,
          )
        : undefined;

      const insuranceFileUrl = files.insuranceFile?.[0]
        ? await this.storageService.uploadFile(
            files.insuranceFile[0],
            'driver_documents',
            `${userId}/insurance/${files.insuranceFile[0].originalname}`,
          )
        : undefined;

      const rcFileUrl = files.rcFile?.[0]
        ? await this.storageService.uploadFile(
            files.rcFile[0],
            'driver_documents',
            `${userId}/rc/${files.rcFile[0].originalname}`,
          )
        : undefined;

      // Update driver record with document details
      const updateData: any = {
        license_document_number: dto.licenseNumber,
        license_expiry_date: dto.licenseExpiryDate,
        insurance_document_number: dto.insuranceNumber,
        insurance_expiry_date: dto.insuranceExpiryDate,
        rc_number: dto.rcNumber,
        rc_expiry_date: dto.rcExpiryDate,
        documents_verification_status: 'pending',
        updated_at: new Date().toISOString(),
      };

      if (licenseFileUrl) {
        updateData.license_file_path = licenseFileUrl;
      }
      if (insuranceFileUrl) {
        updateData.insurance_file_path = insuranceFileUrl;
      }
      if (rcFileUrl) {
        updateData.rc_file_path = rcFileUrl;
      }

      const { error: updateError } = await this.supabaseService
        .getClient()
        .from('drivers')
        .update(updateData)
        .eq('user_id', userId);

      if (updateError) {
        throw new Error(
          `Failed to update document details: ${updateError.message}`,
        );
      }

      return {
        message: 'Documents uploaded successfully',
        licenseUrl: licenseFileUrl,
        insuranceUrl: insuranceFileUrl,
        rcUrl: rcFileUrl,
      };
    } catch (error) {
      throw new Error(`Failed to upload documents: ${error.message}`);
    }
  }

  async signup(dto: SignUpDto): Promise<{ message: string }> {
    try {
      // Check if user exists
      const { data: existingUser, error: findError } =
        await this.supabaseService
          .getClient()
          .from('users')
          .select('user_id')
          .eq('phone', dto.phone)
          .single();

      if (findError) {
        if (findError.code === 'PGRST116') {
          // PGRST116 is "not found" error
          throw new NotFoundException(
            'User not found. Please verify your phone number first.',
          );
        }
        throw new Error(`Failed to check existing user: ${findError.message}`);
      }

      // Update existing user with new details
      const { error: updateError } = await this.supabaseService
        .getClient()
        .from('users')
        .update({
          name: dto.name,
          email: dto.email,
          profile_picture: dto.profilePicture,
          updated_at: new Date().toISOString(),
          status: 'active', // Explicitly set status as per schema
        })
        .eq('user_id', existingUser.user_id);

      if (updateError) {
        throw new Error(`Failed to update user: ${updateError.message}`);
      }

      // If user wants to be a driver, check if driver record exists and update address
      if (dto.isDriver) {
        const { data: existingDriver, error: driverError } =
          await this.supabaseService
            .getClient()
            .from('drivers')
            .select('driver_id')
            .eq('user_id', existingUser.user_id)
            .single();

        if (!existingDriver) {
          throw new NotFoundException(
            'Driver profile not found. Please complete driver registration first.',
          );
        }

        // Update driver's address
        const { error: addressError } = await this.supabaseService
          .getClient()
          .from('drivers')
          .update({
            address: dto.address,
            updated_at: new Date().toISOString(),
          })
          .eq('user_id', existingUser.user_id);

        if (addressError) {
          throw new Error(
            `Failed to update driver address: ${addressError.message}`,
          );
        }
      }

      return { message: 'User profile updated successfully' };
    } catch (error) {
      if (error instanceof NotFoundException) {
        throw error;
      }
      throw new Error(`Failed to update profile: ${error.message}`);
    }
  }
}
