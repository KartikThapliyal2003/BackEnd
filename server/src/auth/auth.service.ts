import {
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { AuthDto, SignInDto } from './dto';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { SupabaseService } from './supabase/supabase.service';
import { JwtPayload, JwtToken } from './types';
import * as bcrypt from 'bcrypt';
import { StorageService } from './storage/storage.service';

@Injectable()
export class AuthService {
  constructor(
    private jwtService: JwtService,
    private configService: ConfigService,
    private supabaseService: SupabaseService,
    private storageService: StorageService,
  ) {}

  async signUp(dto: AuthDto): Promise<JwtToken> {
    try {
      const hashedPassword = await bcrypt.hash(dto.password, 10);

      const { data: user, error } = await this.supabaseService
        .getClient()
        .from('users')
        .insert({
          email: dto.email,
          name: dto.name,
          phone: dto.phone,
          address: dto.address,
          vehicle_number: dto.vehicleNumber,
          vehicle_model: dto.vehicleModel,
          vehicle_year: dto.vehicleYear,
          hashed_password: hashedPassword,
        })
        .select('id, email')
        .single();

      if (error) {
        if (error.code === '23505') {
          throw new ForbiddenException('Email already exists');
        }
        throw new Error(`Error creating user: ${error.message}`);
      }

      return this.signToken(user.id, user.email);
    } catch (error) {
      throw error;
    }
  }

  async signIn(dto: SignInDto): Promise<JwtToken> {
    const { data: user, error } = await this.supabaseService
      .getClient()
      .from('users')
      .select('id, email, hashed_password')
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

    return this.signToken(user.id, user.email);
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

  private async signToken(userId: string, email: string): Promise<JwtToken> {
    const payload: JwtPayload = {
      sub: userId,
      email,
    };

    const token = await this.jwtService.signAsync(payload, {
      secret: this.configService.get('JWT_SECRET'),
    });

    return {
      access_token: token,
    };
  }
}
