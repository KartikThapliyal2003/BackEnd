import { Module } from '@nestjs/common';
import { RidesController } from './rides.controller';
import { RidesService } from './rides.service';
import { SupabaseModule } from '../auth/supabase/supabase.module';
import { RideOtpService } from './ride-otp.service';

@Module({
  imports: [SupabaseModule],
  controllers: [RidesController],
  providers: [RidesService, RideOtpService],
  exports: [RidesService, RideOtpService],
})
export class RidesModule {}
