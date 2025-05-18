import { Module } from '@nestjs/common';
import { VehicleService } from './vehicle.service';
import { SupabaseModule } from '../auth/supabase/supabase.module';
import { VehicleController } from './vehicle.controller';

@Module({
  imports: [SupabaseModule],
  controllers: [VehicleController],
  providers: [VehicleService],
  exports: [VehicleService],
})
export class VehiclesModule {}
