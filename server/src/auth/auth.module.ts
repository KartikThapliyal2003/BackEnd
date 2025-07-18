import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { PassportModule } from '@nestjs/passport';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { DriverStatusService } from './driver-status.service';
import { JwtAuthGuard } from './guards/jwt-auth.guard';
import { PhoneAuthGuard } from './guards/phone-auth.guard';
import { TokenModule } from './token/token.module';
import { SupabaseModule } from './supabase/supabase.module';
import { PhoneModule } from './phone/phone.module';
import { StorageModule } from './storage/storage.module';
import { JwtStrategy } from './strategy/jwt.strategy';

@Module({
  imports: [
    ConfigModule,
    PassportModule.register({ defaultStrategy: 'jwt' }),
    SupabaseModule,
    PhoneModule,
    StorageModule,
    TokenModule,
  ],
  controllers: [AuthController],
  providers: [AuthService, DriverStatusService, JwtAuthGuard, PhoneAuthGuard, JwtStrategy],
  exports: [AuthService, DriverStatusService, JwtAuthGuard, PhoneAuthGuard],
})
export class AuthModule {}
