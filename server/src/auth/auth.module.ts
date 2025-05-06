import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { SupabaseService } from './supabase/supabase.service';
import { StorageService } from './storage/storage.service';
import { JwtStrategy } from './strategy/jwt.strategy';
import { MulterModule } from '@nestjs/platform-express';
import { memoryStorage } from 'multer';
import { EmailService } from './email/email.service';
import { ScheduleModule } from '@nestjs/schedule';
import { PhoneModule } from './phone/phone.module';
import { UserController } from './user/user.controller';
import { UserService } from './user/user.service';
import { DriverController } from './driver/driver.controller';
import { DriverService } from './driver/driver.service';

@Module({
  imports: [
    JwtModule.register({}),
    ScheduleModule.forRoot(),
    MulterModule.register({
      storage: memoryStorage(),
    }),
    PhoneModule,
  ],
  controllers: [DriverController, UserController],
  providers: [
    DriverService,
    SupabaseService,
    StorageService,
    JwtStrategy,
    EmailService,
    UserService,
  ],
})
export class AuthModule {}
