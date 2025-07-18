import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ForbiddenException,
} from '@nestjs/common';
import { SupabaseService } from './supabase/supabase.service';

@Injectable()
export class DriverStatusService {
  constructor(private readonly supabaseService: SupabaseService) {}

  /**
   * Set driver online status
   */
  async setOnlineStatus(driverId: string, isOnline: boolean): Promise<void> {
    try {
      // First, verify that the user is a driver
      const { data: driver, error: driverError } = await this.supabaseService
        .getClient()
        .from('drivers')
        .select('driver_id, verification_status')
        .eq('user_id', driverId)
        .single();

      if (driverError || !driver) {
        throw new ForbiddenException('Driver profile not found');
      }

      if (driver.verification_status !== 'verified') {
        throw new BadRequestException('Driver account not verified');
      }

      // If going offline, also set available to false
      const updateData: any = { is_online: isOnline };
      if (!isOnline) {
        updateData.is_available = false;
      }

      const { error: updateError } = await this.supabaseService
        .getClient()
        .from('drivers')
        .update(updateData)
        .eq('driver_id', driver.driver_id);

      if (updateError) {
        throw new BadRequestException('Failed to update online status');
      }
    } catch (error) {
      if (error instanceof BadRequestException || 
          error instanceof ForbiddenException) {
        throw error;
      }
      throw new BadRequestException(error.message);
    }
  }

  /**
   * Set driver availability status
   */
  async setAvailabilityStatus(driverId: string, isAvailable: boolean): Promise<void> {
    try {
      // First, verify that the user is a driver
      const { data: driver, error: driverError } = await this.supabaseService
        .getClient()
        .from('drivers')
        .select('driver_id, verification_status, is_online')
        .eq('user_id', driverId)
        .single();

      if (driverError || !driver) {
        throw new ForbiddenException('Driver profile not found');
      }

      if (driver.verification_status !== 'verified') {
        throw new BadRequestException('Driver account not verified');
      }

      // Can only be available if online
      if (isAvailable && !driver.is_online) {
        throw new BadRequestException('Driver must be online to be available');
      }

      const { error: updateError } = await this.supabaseService
        .getClient()
        .from('drivers')
        .update({ is_available: isAvailable })
        .eq('driver_id', driver.driver_id);

      if (updateError) {
        throw new BadRequestException('Failed to update availability status');
      }
    } catch (error) {
      if (error instanceof BadRequestException || 
          error instanceof ForbiddenException) {
        throw error;
      }
      throw new BadRequestException(error.message);
    }
  }

  /**
   * Get driver status
   */
  async getDriverStatus(driverId: string): Promise<{
    is_online: boolean;
    is_available: boolean;
    verification_status: string;
  }> {
    try {
      // First, verify that the user is a driver
      const { data: driver, error: driverError } = await this.supabaseService
        .getClient()
        .from('drivers')
        .select('driver_id, is_online, is_available, verification_status')
        .eq('user_id', driverId)
        .single();

      if (driverError || !driver) {
        throw new ForbiddenException('Driver profile not found');
      }

      return {
        is_online: driver.is_online,
        is_available: driver.is_available,
        verification_status: driver.verification_status,
      };
    } catch (error) {
      if (error instanceof ForbiddenException) {
        throw error;
      }
      throw new BadRequestException(error.message);
    }
  }

  /**
   * Get all online and available drivers
   */
  async getOnlineAvailableDrivers(vehicleType?: string): Promise<any[]> {
    try {
      let query = this.supabaseService
        .getClient()
        .from('drivers')
        .select(`
          driver_id,
          user_id,
          current_location,
          is_online,
          is_available,
          verification_status,
          total_rides,
          average_rating,
          users (
            name,
            phone
          ),
          vehicles (
            vehicle_id,
            vehicle_type,
            make,
            model,
            license_plate
          )
        `)
        .eq('is_online', true)
        .eq('is_available', true)
        .eq('verification_status', 'verified');

      if (vehicleType) {
        query = query.contains('vehicles', [{ vehicle_type: vehicleType }]);
      }

      const { data: drivers, error } = await query;

      if (error) {
        throw new BadRequestException('Failed to fetch online drivers');
      }

      return drivers || [];
    } catch (error) {
      if (error instanceof BadRequestException) {
        throw error;
      }
      throw new BadRequestException(error.message);
    }
  }
} 