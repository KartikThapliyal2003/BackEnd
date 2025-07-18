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
  DriverRideQueryDto,
  AcceptRideDto,
  StartRideDto,
  CompleteRideDto,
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

  @Get('driver/today')
  async getDriverRidesToday(
    @Request() req,
    @Query(new ValidationPipe({ transform: true })) query: DriverRideQueryDto,
  ): Promise<RideResponseDto[]> {
    return this.ridesService.getDriverRidesToday(req.user.sub, query);
  }

  @Get('driver/all')
  async getDriverAllRides(
    @Request() req,
    @Query(new ValidationPipe({ transform: true })) query: DriverRideQueryDto,
  ): Promise<RideResponseDto[]> {
    return this.ridesService.getDriverAllRides(req.user.sub, query);
  }

  @Get('driver/available')
  async getAvailableRides(
    @Request() req,
    @Query('vehicle_type') vehicleType?: string,
  ): Promise<RideResponseDto[]> {
    return this.ridesService.getAvailableRides(req.user.sub, vehicleType);
  }

  @Get('driver/current')
  async getDriverCurrentRide(
    @Request() req,
  ): Promise<RideResponseDto | null> {
    return this.ridesService.getDriverCurrentRide(req.user.sub);
  }

  @Get(':id/otp')
  async getRideOtp(
    @Request() req,
    @Param('id', ParseUUIDPipe) rideId: string,
  ): Promise<{ otp: string | null }> {
    return this.ridesService.getRideOtp(req.user.sub, rideId);
  }

  @Post(':id/early-end-otp')
  async generateEarlyEndOtp(
    @Request() req,
    @Param('id', ParseUUIDPipe) rideId: string,
  ): Promise<{ otp: string }> {
    return this.ridesService.generateEarlyEndOtp(req.user.sub, rideId);
  }

  @Get(':id/early-end-otp')
  async getEarlyEndOtp(
    @Request() req,
    @Param('id', ParseUUIDPipe) rideId: string,
  ): Promise<{ otp: string | null }> {
    return this.ridesService.getEarlyEndOtp(req.user.sub, rideId);
  }

  @Put(':id/accept')
  async acceptRide(
    @Request() req,
    @Param('id', ParseUUIDPipe) rideId: string,
    @Body(ValidationPipe) acceptRideDto: AcceptRideDto,
  ): Promise<RideResponseDto> {
    return this.ridesService.acceptRide(req.user.sub, rideId, acceptRideDto);
  }

  @Put(':id/start')
  async startRide(
    @Request() req,
    @Param('id', ParseUUIDPipe) rideId: string,
    @Body(ValidationPipe) startRideDto: StartRideDto,
  ): Promise<RideResponseDto> {
    return this.ridesService.startRide(req.user.sub, rideId, startRideDto.otp);
  }

  @Put(':id/complete')
  async completeRide(
    @Request() req,
    @Param('id', ParseUUIDPipe) rideId: string,
    @Body(ValidationPipe) completeRideDto: CompleteRideDto,
  ): Promise<RideResponseDto> {
    return this.ridesService.completeRide(req.user.sub, rideId, completeRideDto);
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
