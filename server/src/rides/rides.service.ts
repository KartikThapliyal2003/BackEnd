import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ForbiddenException,
} from '@nestjs/common';
import { SupabaseService } from '../auth/supabase/supabase.service';
import {
  CreateRideDto,
  RideResponseDto,
  CancelRideDto,
  RideQueryDto,
} from './dto/ride.dto';

@Injectable()
export class RidesService {
  constructor(private readonly supabaseService: SupabaseService) {}

  async bookRide(userId: string, dto: CreateRideDto): Promise<RideResponseDto> {
    console.log('User ID', userId);
    console.log('DTO', dto);
    try {
      // First, get the fare details for the vehicle type
      const { data: fareData, error: fareError } = await this.supabaseService
        .getClient()
        .from('vehicle_type_fares')
        .select('*')
        .eq('vehicle_type', dto.vehicle_type)
        .single();

      if (fareError || !fareData) {
        throw new BadRequestException('Invalid vehicle type');
      }

      // If promo code is provided, validate it
      let promoCodeId = null;
      if (dto.promo_code) {
        const { data: promoData, error: promoError } =
          await this.supabaseService
            .getClient()
            .from('promotional_offers')
            .select('promo_id')
            .eq('code', dto.promo_code)
            .eq('is_active', true)
            .gte('expiry_date', new Date().toISOString())
            .lt('current_uses', 'max_uses')
            .single();

        if (!promoError && promoData) {
          promoCodeId = promoData.promo_id;
        }
      }

      // Create the ride record
      const { data: ride, error: createError } = await this.supabaseService
        .getClient()
        .from('rides')
        .insert({
          user_id: userId,
          pickup_location: `(${dto.pickup_location.latitude},${dto.pickup_location.longitude})`,
          dropoff_location: `(${dto.dropoff_location.latitude},${dto.dropoff_location.longitude})`,
          pickup_address: dto.pickup_address,
          dropoff_address: dto.dropoff_address,
          request_time: new Date().toISOString(),
          status: 'requested',
          distance: 0, // This will be updated when a driver accepts
          promo_code_id: promoCodeId,
        })
        .select('*')
        .single();

      if (createError) {
        throw new Error(`Failed to create ride: ${createError.message}`);
      }

      return this.formatRideResponse(ride);
    } catch (error) {
      if (error instanceof BadRequestException) {
        throw error;
      }
      throw new BadRequestException(error.message);
    }
  }

  async getRideDetails(
    userId: string,
    rideId: string,
  ): Promise<RideResponseDto> {
    const { data: ride, error } = await this.supabaseService
      .getClient()
      .from('rides')
      .select(
        `
        *,
        users!rides_user_id_fkey (
          name,
          phone
        ),
        drivers!rides_driver_id_fkey (
          user_id,
          current_location,
          users (
            name,
            phone
          )
        ),
        vehicles!rides_vehicle_id_fkey (
          make,
          model,
          license_plate,
          vehicle_type
        )
      `,
      )
      .eq('ride_id', rideId)
      .single();

    if (error || !ride) {
      throw new NotFoundException('Ride not found');
    }

    // Check if user is authorized to view this ride
    if (ride.user_id !== userId) {
      throw new ForbiddenException('Not authorized to view this ride');
    }

    return this.formatRideResponse(ride);
  }

  async getRides(
    userId: string,
    query: RideQueryDto,
  ): Promise<RideResponseDto[]> {
    let supabaseQuery = this.supabaseService
      .getClient()
      .from('rides')
      .select(
        `
        *,
        users!rides_user_id_fkey (
          name,
          phone
        ),
        drivers!rides_driver_id_fkey (
          user_id,
          current_location,
          users (
            name,
            phone
          )
        ),
        vehicles!rides_vehicle_id_fkey (
          make,
          model,
          license_plate,
          vehicle_type
        )
      `,
      )
      .eq('user_id', userId);

    if (query.status) {
      supabaseQuery = supabaseQuery.eq('status', query.status);
    }

    const { data: rides, error } = await supabaseQuery.order('created_at', {
      ascending: false,
    });

    if (error) {
      throw new BadRequestException('Failed to fetch rides');
    }

    return rides.map((ride) => this.formatRideResponse(ride));
  }

  async cancelRide(
    userId: string,
    rideId: string,
    dto: CancelRideDto,
  ): Promise<RideResponseDto> {
    // First get the ride to check status and ownership
    const { data: ride, error: fetchError } = await this.supabaseService
      .getClient()
      .from('rides')
      .select('*')
      .eq('ride_id', rideId)
      .single();

    if (fetchError || !ride) {
      throw new NotFoundException('Ride not found');
    }

    // Check if user is authorized to cancel this ride
    if (ride.user_id !== userId) {
      throw new ForbiddenException('Not authorized to cancel this ride');
    }

    // Check if ride can be cancelled
    if (!['requested', 'accepted'].includes(ride.status)) {
      throw new BadRequestException('Ride cannot be cancelled at this stage');
    }

    // Update the ride status
    const { data: updatedRide, error: updateError } = await this.supabaseService
      .getClient()
      .from('rides')
      .update({
        status: 'cancelled',
        cancellation_reason: dto.reason,
        updated_at: new Date().toISOString(),
      })
      .eq('ride_id', rideId)
      .select()
      .single();

    if (updateError) {
      throw new BadRequestException('Failed to cancel ride');
    }

    return this.formatRideResponse(updatedRide);
  }

  private formatRideResponse(ride: any): RideResponseDto {
    return {
      ride_id: ride.ride_id,
      user_id: ride.user_id,
      driver_id: ride.driver_id,
      vehicle_id: ride.vehicle_id,
      pickup_location: ride.pickup_location,
      dropoff_location: ride.dropoff_location,
      pickup_address: ride.pickup_address,
      dropoff_address: ride.dropoff_address,
      request_time: ride.request_time,
      pickup_time: ride.pickup_time,
      dropoff_time: ride.dropoff_time,
      status: ride.status,
      cancellation_reason: ride.cancellation_reason,
      base_fare: ride.base_fare,
      distance_fare: ride.distance_fare,
      total_fare: ride.total_fare,
      distance: ride.distance,
      promo_code_id: ride.promo_code_id,
      created_at: ride.created_at,
      updated_at: ride.updated_at,
    };
  }
}
