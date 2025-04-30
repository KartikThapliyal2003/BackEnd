import { Module } from '@nestjs/common';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { JwtModule } from '@nestjs/jwt';
import { SupabaseService } from './supabase/supabase.service';
import { StorageService } from './storage/storage.service';
import { JwtStrategy } from './strategy/jwt.strategy';
import { MulterModule } from '@nestjs/platform-express';
import { memoryStorage } from 'multer';

@Module({
  imports: [
    JwtModule.register({}),
    MulterModule.register({
      storage: memoryStorage(),
    }),
  ],
  controllers: [AuthController],
  providers: [AuthService, SupabaseService, StorageService, JwtStrategy],
})
export class AuthModule {}
