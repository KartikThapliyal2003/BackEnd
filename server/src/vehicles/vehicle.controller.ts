import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  UseGuards,
  Request,
  ForbiddenException,
} from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { VehicleService } from './vehicle.service';
import { CreateVehicleDto, UpdateVehicleDto } from './vehicle.dto';
import { RequestWithUser } from '../auth/types';

@Controller('drivers/vehicles')
@UseGuards(JwtAuthGuard)
export class VehicleController {
  constructor(private readonly vehicleService: VehicleService) {}

  @Post()
  async createVehicle(
    @Request() req: RequestWithUser,
    @Body() createVehicleDto: CreateVehicleDto,
  ) {
    if (!req.user.isDriver) {
      throw new ForbiddenException('Only drivers can add vehicles');
    }
    return this.vehicleService.createVehicle(req.user.sub, createVehicleDto);
  }

  @Get()
  async getVehicles(@Request() req: RequestWithUser) {
    if (!req.user.isDriver) {
      throw new ForbiddenException('Only drivers can view vehicles');
    }
    return this.vehicleService.getVehicles(req.user.sub);
  }

  @Put(':id')
  async updateVehicle(
    @Request() req: RequestWithUser,
    @Param('id') id: string,
    @Body() updateVehicleDto: UpdateVehicleDto,
  ) {
    if (!req.user.isDriver) {
      throw new ForbiddenException('Only drivers can update vehicles');
    }
    return this.vehicleService.updateVehicle(
      req.user.sub,
      id,
      updateVehicleDto,
    );
  }

  @Delete(':id')
  async deleteVehicle(
    @Request() req: RequestWithUser,
    @Param('id') id: string,
  ) {
    if (!req.user.isDriver) {
      throw new ForbiddenException('Only drivers can delete vehicles');
    }
    return this.vehicleService.deleteVehicle(req.user.sub, id);
  }
}
