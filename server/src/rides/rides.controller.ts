import {
  Controller,
  Post,
  Get,
  Put,
  Body,
  Param,
  Query,
  UseGuards,
  Request,
  ValidationPipe,
  ParseUUIDPipe,
} from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RidesService } from './rides.service';
import {
  CreateRideDto,
  RideResponseDto,
  CancelRideDto,
  RideQueryDto,
} from './dto/ride.dto';

@Controller('rides')
@UseGuards(JwtAuthGuard)
export class RidesController {
  constructor(private readonly ridesService: RidesService) {}

  @Post('book')
  async bookRide(
    @Request() req,
    @Body(new ValidationPipe({ transform: true })) createRideDto: CreateRideDto,
  ): Promise<RideResponseDto> {
    return this.ridesService.bookRide(req.user.sub, createRideDto);
  }

  @Get(':id')
  async getRideDetails(
    @Request() req,
    @Param('id', ParseUUIDPipe) rideId: string,
  ): Promise<RideResponseDto> {
    return this.ridesService.getRideDetails(req.user.sub, rideId);
  }

  @Get()
  async getRides(
    @Request() req,
    @Query(new ValidationPipe({ transform: true })) query: RideQueryDto,
  ): Promise<RideResponseDto[]> {
    return this.ridesService.getRides(req.user.sub, query);
  }

  @Put(':id/cancel')
  async cancelRide(
    @Request() req,
    @Param('id', ParseUUIDPipe) rideId: string,
    @Body(ValidationPipe) cancelRideDto: CancelRideDto,
  ): Promise<RideResponseDto> {
    return this.ridesService.cancelRide(req.user.sub, rideId, cancelRideDto);
  }
}
