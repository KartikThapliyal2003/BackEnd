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
    console.log('DTO:', dto);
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
      .select('id')
      .eq('registration_number', dto.registrationNumber)
      .single();

    if (existingVehicle) {
      throw new ConflictException('Registration number already exists');
    }

    // const { data: vehicleType, error: typeError } = await this.supabaseService
    //   .getClient()
    //   .from('vehicle_types')
    //   .select('id')
    //   .eq('name', dto.vehicleType)
    //   .single();

    // if (typeError || !vehicleType) {
    //   throw new NotFoundException('Invalid vehicle type');
    // }

    const { data: vehicle, error: createError } = await this.supabaseService
      .getClient()
      .from('vehicles')
      .insert({
        driver_id: driverId,
        vehicle_type_id: dto.vehicleType,
        registration_number: dto.registrationNumber,
        model: dto.model,
        make: dto.make,
        year: dto.year,
      })
      .select(
        `
        id,
        driver_id,
        vehicle_types!inner (
          name
        ),
        registration_number,
        model,
        make,
        year,
        is_active,
        verification_status,
        created_at
      `,
      )
      .single();

    if (createError) {
      throw new Error(`Failed to create vehicle: ${createError.message}`);
    }

    return {
      id: vehicle.id,
      driverId: vehicle.driver_id,
      vehicleType: vehicle.vehicle_types[0].name,
      registrationNumber: vehicle.registration_number,
      model: vehicle.model,
      make: vehicle.make,
      year: vehicle.year,
      isActive: vehicle.is_active,
      verificationStatus: vehicle.verification_status,
      createdAt: vehicle.created_at,
    };
  }

  async getVehicles(driverId: string) {
    const { data: vehicles, error } = await this.supabaseService
      .getClient()
      .from('vehicles')
      .select(
        `
        id,
        driver_id,
        vehicle_types!inner (
          name
        ),
        registration_number,
        model,
        make,
        year,
        is_active,
        verification_status,
        created_at
      `,
      )
      .eq('driver_id', driverId)
      .order('created_at', { ascending: false });

    if (error) {
      throw new Error(`Failed to fetch vehicles: ${error.message}`);
    }

    return {
      vehicles: vehicles.map((vehicle) => ({
        id: vehicle.id,
        driverId: vehicle.driver_id,
        vehicleType: vehicle.vehicle_types[0].name,
        registrationNumber: vehicle.registration_number,
        model: vehicle.model,
        make: vehicle.make,
        year: vehicle.year,
        isActive: vehicle.is_active,
        verificationStatus: vehicle.verification_status,
        createdAt: vehicle.created_at,
      })),
    };
  }

  async updateVehicle(
    driverId: string,
    vehicleId: string,
    dto: UpdateVehicleDto,
  ) {
    const { data: vehicle, error: vehicleError } = await this.supabaseService
      .getClient()
      .from('vehicles')
      .select('id, driver_id')
      .eq('id', vehicleId)
      .single();

    if (vehicleError || !vehicle) {
      throw new NotFoundException('Vehicle not found');
    }

    if (vehicle.driver_id !== driverId) {
      throw new ForbiddenException('Not authorized to update this vehicle');
    }

    let vehicleTypeId;
    if (dto.vehicleType) {
      const { data: vehicleType, error: typeError } = await this.supabaseService
        .getClient()
        .from('vehicle_types')
        .select('id')
        .eq('name', dto.vehicleType)
        .single();

      if (typeError || !vehicleType) {
        throw new NotFoundException('Invalid vehicle type');
      }
      vehicleTypeId = vehicleType.id;
    }

    const updateData: any = {};
    if (dto.vehicleType) updateData.vehicle_type_id = vehicleTypeId;
    if (dto.model) updateData.model = dto.model;
    if (dto.make) updateData.make = dto.make;
    if (dto.year) updateData.year = dto.year;

    const { data: updatedVehicle, error: updateError } =
      await this.supabaseService
        .getClient()
        .from('vehicles')
        .update(updateData)
        .eq('id', vehicleId)
        .select(
          `
        id,
        driver_id,
        vehicle_types!inner (
          name
        ),
        registration_number,
        model,
        make,
        year,
        is_active,
        verification_status,
        updated_at
      `,
        )
        .single();

    if (updateError) {
      throw new Error(`Failed to update vehicle: ${updateError.message}`);
    }

    return {
      id: updatedVehicle.id,
      driverId: updatedVehicle.driver_id,
      vehicleType: updatedVehicle.vehicle_types[0].name,
      registrationNumber: updatedVehicle.registration_number,
      model: updatedVehicle.model,
      make: updatedVehicle.make,
      year: updatedVehicle.year,
      isActive: updatedVehicle.is_active,
      verificationStatus: updatedVehicle.verification_status,
      updatedAt: updatedVehicle.updated_at,
    };
  }

  async deleteVehicle(driverId: string, vehicleId: string) {
    const { data: vehicle, error: vehicleError } = await this.supabaseService
      .getClient()
      .from('vehicles')
      .select('id, driver_id')
      .eq('id', vehicleId)
      .single();

    if (vehicleError || !vehicle) {
      throw new NotFoundException('Vehicle not found');
    }

    if (vehicle.driver_id !== driverId) {
      throw new ForbiddenException('Not authorized to delete this vehicle');
    }

    const { error: deleteError } = await this.supabaseService
      .getClient()
      .from('vehicles')
      .delete()
      .eq('id', vehicleId);

    if (deleteError) {
      throw new Error(`Failed to delete vehicle: ${deleteError.message}`);
    }

    return { message: 'Vehicle deleted successfully' };
  }
}
