import {
  Injectable,
  NotFoundException,
  ConflictException,
  ForbiddenException,
} from '@nestjs/common';
import { SupabaseService } from '../auth/supabase/supabase.service';
import { CreateVehicleDto, UpdateVehicleDto } from './vehicle.dto';

@Injectable()
export class VehicleService {
  constructor(private readonly supabaseService: SupabaseService) {}

  async createVehicle(driverId: string, dto: CreateVehicleDto) {
    const { data: driver, error: driverError } = await this.supabaseService
      .getClient()
      .from('drivers')
      .select('driver_id')
      .eq('user_id', driverId)
      .single();

    if (driverError || !driver) {
      throw new NotFoundException('Driver not found');
    }

    const { data: existingVehicle } = await this.supabaseService
      .getClient()
      .from('vehicles')
      .select('vehicle_id')
      .eq('license_plate', dto.registrationNumber)
      .single();

    if (existingVehicle) {
      throw new ConflictException('License plate number already exists');
    }

    const { data: vehicle, error: createError } = await this.supabaseService
      .getClient()
      .from('vehicles')
      .insert({
        driver_id: driver.driver_id,
        vehicle_type: dto.vehicleType,
        license_plate: dto.registrationNumber,
        model: dto.model,
        make: dto.make,
        year: dto.year,
      })
      .select(
        `
        vehicle_id,
        driver_id,
        vehicle_type,
        license_plate,
        model,
        make,
        year,
        created_at
      `,
      )
      .single();

    if (createError) {
      throw new Error(`Failed to create vehicle: ${createError.message}`);
    }

    return {
      id: vehicle.vehicle_id,
      driverId: vehicle.driver_id,
      vehicleType: vehicle.vehicle_type,
      registrationNumber: vehicle.license_plate,
      model: vehicle.model,
      make: vehicle.make,
      year: vehicle.year,
      createdAt: vehicle.created_at,
    };
  }

  async getVehicles(driverId: string) {
    const { data: driver, error: driverError } = await this.supabaseService
      .getClient()
      .from('drivers')
      .select('driver_id')
      .eq('user_id', driverId)
      .single();

    if (driverError || !driver) {
      throw new NotFoundException('Driver not found');
    }

    const { data: vehicles, error } = await this.supabaseService
      .getClient()
      .from('vehicles')
      .select(
        `
        vehicle_id,
        driver_id,
        vehicle_type,
        license_plate,
        model,
        make,
        year,
        created_at
      `,
      )
      .eq('driver_id', driver.driver_id)
      .order('created_at', { ascending: false });

    if (error) {
      throw new Error(`Failed to fetch vehicles: ${error.message}`);
    }

    return {
      vehicles: vehicles.map((vehicle) => ({
        id: vehicle.vehicle_id,
        driverId: vehicle.driver_id,
        vehicleType: vehicle.vehicle_type,
        registrationNumber: vehicle.license_plate,
        model: vehicle.model,
        make: vehicle.make,
        year: vehicle.year,
        createdAt: vehicle.created_at,
      })),
    };
  }

  async updateVehicle(
    driverId: string,
    vehicleId: string,
    dto: UpdateVehicleDto,
  ) {
    const { data: driver, error: driverError } = await this.supabaseService
      .getClient()
      .from('drivers')
      .select('driver_id')
      .eq('user_id', driverId)
      .single();

    if (driverError || !driver) {
      throw new NotFoundException('Driver not found');
    }

    const { data: vehicle, error: vehicleError } = await this.supabaseService
      .getClient()
      .from('vehicles')
      .select('vehicle_id, driver_id')
      .eq('vehicle_id', vehicleId)
      .single();

    if (vehicleError || !vehicle) {
      throw new NotFoundException('Vehicle not found');
    }

    if (vehicle.driver_id !== driver.driver_id) {
      throw new ForbiddenException('Not authorized to update this vehicle');
    }

    const updateData: any = {};
    if (dto.vehicleType) updateData.vehicle_type = dto.vehicleType;
    if (dto.model) updateData.model = dto.model;
    if (dto.make) updateData.make = dto.make;
    if (dto.year) updateData.year = dto.year;

    const { data: updatedVehicle, error: updateError } =
      await this.supabaseService
        .getClient()
        .from('vehicles')
        .update(updateData)
        .eq('vehicle_id', vehicleId)
        .select(
          `
          vehicle_id,
          driver_id,
          vehicle_type,
          license_plate,
          model,
          make,
          year,
          created_at,
          updated_at
        `,
        )
        .single();

    if (updateError) {
      throw new Error(`Failed to update vehicle: ${updateError.message}`);
    }

    return {
      id: updatedVehicle.vehicle_id,
      driverId: updatedVehicle.driver_id,
      vehicleType: updatedVehicle.vehicle_type,
      registrationNumber: updatedVehicle.license_plate,
      model: updatedVehicle.model,
      make: updatedVehicle.make,
      year: updatedVehicle.year,
      createdAt: updatedVehicle.created_at,
      updatedAt: updatedVehicle.updated_at,
    };
  }

  async deleteVehicle(driverId: string, vehicleId: string) {
    const { data: driver, error: driverError } = await this.supabaseService
      .getClient()
      .from('drivers')
      .select('driver_id')
      .eq('user_id', driverId)
      .single();

    if (driverError || !driver) {
      throw new NotFoundException('Driver not found');
    }

    const { data: vehicle, error: vehicleError } = await this.supabaseService
      .getClient()
      .from('vehicles')
      .select('vehicle_id, driver_id')
      .eq('vehicle_id', vehicleId)
      .single();

    if (vehicleError || !vehicle) {
      throw new NotFoundException('Vehicle not found');
    }

    if (vehicle.driver_id !== driver.driver_id) {
      throw new ForbiddenException('Not authorized to delete this vehicle');
    }

    const { error: deleteError } = await this.supabaseService
      .getClient()
      .from('vehicles')
      .delete()
      .eq('vehicle_id', vehicleId);

    if (deleteError) {
      throw new Error(`Failed to delete vehicle: ${deleteError.message}`);
    }

    return { message: 'Vehicle deleted successfully' };
  }
}
