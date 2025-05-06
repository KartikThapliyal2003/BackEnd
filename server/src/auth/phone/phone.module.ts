import { Module } from '@nestjs/common';
import { PhoneService } from './phone.service';
import { ConfigModule } from '@nestjs/config';

@Module({
  imports: [ConfigModule],
  providers: [PhoneService],
  exports: [PhoneService],
})
export class PhoneModule {}
