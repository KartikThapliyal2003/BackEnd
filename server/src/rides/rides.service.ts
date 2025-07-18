import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ForbiddenException,
} from '@nestjs/common';
import { SupabaseService } from '../auth/supabase/supabase.service';
import { RideOtpService } from './ride-otp.service';
import {
  CreateRideDto,
  RideResponseDto,
  CancelRideDto,
  RideQueryDto,
  DriverRideQueryDto,
  AcceptRideDto,
  CompleteRideDto,
} from './dto/ride.dto';

@Injectable()
export class RidesService {
  constructor(
    private readonly supabaseService: SupabaseService,
    private readonly rideOtpService: RideOtpService,
  ) {}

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

      // Generate OTP for the ride
      const otp = await this.rideOtpService.generateRideOtp(ride.ride_id);
      console.log(`Ride OTP generated: ${otp}`); // For testing purposes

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

  async acceptRide(
    driverId: string,
    rideId: string,
    dto: AcceptRideDto,
  ): Promise<RideResponseDto> {
    try {
      // First, verify that the user is a driver
      const { data: driver, error: driverError } = await this.supabaseService
        .getClient()
        .from('drivers')
        .select('driver_id, verification_status, is_online, is_available')
        .eq('user_id', driverId)
        .single();

      if (driverError || !driver) {
        throw new ForbiddenException('Driver profile not found');
      }

      if (driver.verification_status !== 'verified') {
        throw new ForbiddenException('Driver account not verified');
      }

      if (!driver.is_online) {
        throw new BadRequestException('Driver is not online');
      }
      if (!driver.is_available) {
        throw new BadRequestException('Driver is not available');
      }

      // Get the driver's vehicles
      const { data: vehicles, error: vehiclesError } = await this.supabaseService
        .getClient()
        .from('vehicles')
        .select('vehicle_id, vehicle_type')
        .eq('driver_id', driver.driver_id);

      if (vehiclesError || !vehicles || vehicles.length === 0) {
        throw new BadRequestException('Driver has no vehicles registered');
      }

      // Select the first available vehicle (you could implement more sophisticated selection logic here)
      const vehicle = vehicles[0];

      // Get the ride to check its status
      const { data: ride, error: rideError } = await this.supabaseService
        .getClient()
        .from('rides')
        .select('*')
        .eq('ride_id', rideId)
        .single();

      if (rideError || !ride) {
        throw new NotFoundException('Ride not found');
      }

      if (ride.status !== 'requested') {
        throw new BadRequestException('Ride is not available for acceptance');
      }

      // Check if driver is already assigned to another active ride
      const { data: activeRide, error: activeRideError } = await this.supabaseService
        .getClient()
        .from('rides')
        .select('ride_id')
        .eq('driver_id', driver.driver_id)
        .in('status', ['accepted', 'in_progress'])
        .single();

      if (!activeRideError && activeRide) {
        throw new BadRequestException('Driver is already assigned to an active ride');
      }

      // Update the ride with driver and vehicle information
      const { data: updatedRide, error: updateError } = await this.supabaseService
        .getClient()
        .from('rides')
        .update({
          driver_id: driver.driver_id,
          vehicle_id: vehicle.vehicle_id,
          status: 'accepted',
          updated_at: new Date().toISOString(),
        })
        .eq('ride_id', rideId)
        .select('*')
        .single();

      if (updateError) {
        throw new BadRequestException('Failed to accept ride');
      }

      // Update driver's availability to false
      await this.supabaseService
        .getClient()
        .from('drivers')
        .update({ is_available: false })
        .eq('driver_id', driver.driver_id);

      return this.formatRideResponse(updatedRide);
    } catch (error) {
      if (error instanceof BadRequestException || 
          error instanceof ForbiddenException || 
          error instanceof NotFoundException) {
        throw error;
      }
      throw new BadRequestException(error.message);
    }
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
      user: ride.users ? {
        name: ride.users.name,
        phone: ride.users.phone,
        email: ride.users.email,
        profilePicture: ride.users.profile_picture,
        status: ride.users.status,
      } : undefined,
    };
  }

  async getDriverRidesToday(
    driverId: string,
    query: DriverRideQueryDto,
  ): Promise<RideResponseDto[]> {
    try {
      // First, verify that the user is a driver and get the driver_id
      const { data: driver, error: driverError } = await this.supabaseService
        .getClient()
        .from('drivers')
        .select('driver_id')
        .eq('user_id', driverId)
        .single();

      if (driverError || !driver) {
        throw new ForbiddenException('Driver profile not found');
      }

    // Get today's date at 00:00:00
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    // Create query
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
        .eq('driver_id', driver.driver_id)
      .gte('created_at', today.toISOString());

    // Add status filter if provided
    if (query.status) {
      supabaseQuery = supabaseQuery.eq('status', query.status);
    }

    // Execute query
    const { data: rides, error } = await supabaseQuery.order('created_at', {
      ascending: false,
    });

    if (error) {
        console.log('Error fetching driver rides:', error);
      throw new BadRequestException('Failed to fetch driver rides');
    }

      console.log('Driver rides found:', { count: rides?.length || 0, driverId: driver.driver_id });
      return rides.map((ride) => this.formatRideResponse(ride));
    } catch (error) {
      if (error instanceof BadRequestException || 
          error instanceof ForbiddenException) {
        throw error;
      }
      throw new BadRequestException(error.message);
    }
  }

  async getDriverAllRides(
    driverId: string,
    query: DriverRideQueryDto,
  ): Promise<RideResponseDto[]> {
    try {
      // First, verify that the user is a driver and get the driver_id
      const { data: driver, error: driverError } = await this.supabaseService
        .getClient()
        .from('drivers')
        .select('driver_id')
        .eq('user_id', driverId)
        .single();

      if (driverError || !driver) {
        throw new ForbiddenException('Driver profile not found');
      }
      
      // Create query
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
        .eq('driver_id', driver.driver_id);

      // Add status filter if provided
      if (query.status) {
        supabaseQuery = supabaseQuery.eq('status', query.status);
      }

      // Execute query
      const { data: rides, error } = await supabaseQuery.order('created_at', {
        ascending: false,
      });

      if (error) {
        console.log('Error fetching driver rides:', error);
        throw new BadRequestException('Failed to fetch driver rides');
      }

      console.log('Driver all rides found:', { count: rides?.length || 0, driverId: driver.driver_id });
      return rides.map((ride) => this.formatRideResponse(ride));
    } catch (error) {
      if (error instanceof BadRequestException || 
          error instanceof ForbiddenException) {
        throw error;
      }
      throw new BadRequestException(error.message);
    }
  }

  async getAvailableRides(
    driverId: string,
    vehicleType?: string,
  ): Promise<RideResponseDto[]> {
    try {
      // First, verify that the user is a driver
      const { data: driver, error: driverError } = await this.supabaseService
        .getClient()
        .from('drivers')
        .select('driver_id, verification_status, is_online, is_available')
        .eq('user_id', driverId)
        .single();

      if (driverError || !driver) {
        throw new ForbiddenException('Driver profile not found');
      }

      if (driver.verification_status !== 'verified') {
        throw new ForbiddenException('Driver account not verified');
      }

      if (!driver.is_online) {
        throw new BadRequestException('Driver is not online');
      }
      if (!driver.is_available) {
        throw new BadRequestException('Driver is not available');
      }

      // Check if driver is already assigned to another active ride
      const { data: activeRide, error: activeRideError } = await this.supabaseService
        .getClient()
        .from('rides')
        .select('ride_id')
        .eq('driver_id', driver.driver_id)
        .in('status', ['accepted', 'in_progress'])
        .single();

      if (!activeRideError && activeRide) {
        throw new BadRequestException('Driver is already assigned to an active ride');
      }

      // Get driver's vehicles
      const { data: vehicles, error: vehiclesError } = await this.supabaseService
        .getClient()
        .from('vehicles')
        .select('vehicle_type')
        .eq('driver_id', driver.driver_id);

      if (vehiclesError) {
        throw new BadRequestException('Failed to fetch driver vehicles');
      }

      const driverVehicleTypes = vehicles.map(v => v.vehicle_type);

      // If vehicle type is specified, filter by it
      if (vehicleType && !driverVehicleTypes.includes(vehicleType)) {
        throw new BadRequestException('Driver does not have a vehicle of the specified type');
      }

      // Get available rides (status = 'requested')
      let supabaseQuery = this.supabaseService
        .getClient()
        .from('rides')
        .select(
          `
          *,
          users!rides_user_id_fkey (
            name,
            phone
          )
        `,
        )
        .eq('status', 'requested')
        .is('driver_id', null); // Only rides that haven't been assigned to a driver

      // If vehicle type is specified, we need to filter rides by vehicle type
      // Since rides don't have vehicle_type directly, we'll need to get this from the booking
      // For now, we'll return all available rides and let the frontend filter by vehicle type
      // In a real implementation, you might want to store vehicle_type in the rides table

      const { data: rides, error } = await supabaseQuery
        .order('request_time', { ascending: true }) // Oldest requests first
        .limit(50); // Limit to prevent overwhelming response

      if (error) {
        throw new BadRequestException('Failed to fetch available rides');
      }

    return rides.map((ride) => this.formatRideResponse(ride));
    } catch (error) {
      if (error instanceof BadRequestException || 
          error instanceof ForbiddenException) {
        throw error;
      }
      throw new BadRequestException(error.message);
    }
  }

  async startRide(
    driverId: string,
    rideId: string,
    otp: string,
  ): Promise<RideResponseDto> {
    try {
      // First, verify that the user is a driver
      const { data: driver, error: driverError } = await this.supabaseService
        .getClient()
        .from('drivers')
        .select('driver_id')
        .eq('user_id', driverId)
        .single();

      if (driverError || !driver) {
        throw new ForbiddenException('Driver profile not found');
      }

      // Get the ride to check its status and ownership
      const { data: ride, error: rideError } = await this.supabaseService
        .getClient()
        .from('rides')
        .select('*')
        .eq('ride_id', rideId)
        .single();

      if (rideError || !ride) {
        throw new NotFoundException('Ride not found');
      }

      // Check if the driver owns this ride
      if (ride.driver_id !== driver.driver_id) {
        throw new ForbiddenException('Not authorized to start this ride');
      }

      // Check if ride can be started
      if (ride.status !== 'accepted') {
        throw new BadRequestException('Ride cannot be started at this stage');
      }

      // Verify OTP
      const isOtpValid = await this.rideOtpService.verifyRideOtp(rideId, otp);
      if (!isOtpValid) {
        throw new BadRequestException('Invalid or expired OTP');
      }

      // Update the ride status to in_progress and set pickup time
      const { data: updatedRide, error: updateError } = await this.supabaseService
        .getClient()
        .from('rides')
        .update({
          status: 'in_progress',
          pickup_time: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        })
        .eq('ride_id', rideId)
        .select('*')
        .single();

      if (updateError) {
        throw new BadRequestException('Failed to start ride');
      }

      return this.formatRideResponse(updatedRide);
    } catch (error) {
      if (error instanceof BadRequestException || 
          error instanceof ForbiddenException || 
          error instanceof NotFoundException) {
        throw error;
      }
      throw new BadRequestException(error.message);
    }
  }

  async completeRide(
    driverId: string,
    rideId: string,
    dto: CompleteRideDto,
  ): Promise<RideResponseDto> {
    console.log('completeRide called with:', { driverId, rideId, dto });
    
    try {
      // First, verify that the user is a driver
      console.log('Fetching driver profile for user:', driverId);
      const { data: driver, error: driverError } = await this.supabaseService
        .getClient()
        .from('drivers')
        .select('driver_id, total_rides')
        .eq('user_id', driverId)
        .single();

      if (driverError || !driver) {
        console.log('Driver profile not found:', { driverError, driver });
        throw new ForbiddenException('Driver profile not found');
      }
      console.log('Driver profile found:', driver);

      // Get the ride to check its status and ownership
      console.log('Fetching ride details for ride:', rideId);
      const { data: ride, error: rideError } = await this.supabaseService
        .getClient()
        .from('rides')
        .select('*')
        .eq('ride_id', rideId)
        .single();

      if (rideError || !ride) {
        console.log('Ride not found:', { rideError, ride });
        throw new NotFoundException('Ride not found');
      }
      console.log('Ride found:', { 
        rideId: ride.ride_id, 
        status: ride.status, 
        driverId: ride.driver_id,
        earlyEndOtp: ride.early_end_otp,
        earlyEndOtpExpiresAt: ride.early_end_otp_expires_at
      });

      // Check if the driver owns this ride
      if (ride.driver_id !== driver.driver_id) {
        console.log('Driver not authorized:', { rideDriverId: ride.driver_id, currentDriverId: driver.driver_id });
        throw new ForbiddenException('Not authorized to complete this ride');
      }
      console.log('Driver authorization verified');

      // Check if ride can be completed
      if (ride.status !== 'in_progress') {
        console.log('Ride cannot be completed - invalid status:', ride.status);
        throw new BadRequestException('Ride cannot be completed at this stage');
      }
      console.log('Ride status is valid for completion');

      // Check if early end OTP is required
      console.log('Checking early end OTP requirement:', { hasEarlyEndOtp: !!ride.early_end_otp, providedOtp: !!dto.early_end_otp });
      if (ride.early_end_otp && ride.early_end_otp !== null) {
        if (!dto.early_end_otp) {
          console.log('Early end OTP required but not provided');
          throw new BadRequestException('Early end OTP is required to complete this ride');
        }

        // Verify the early end OTP
        console.log('Verifying early end OTP');
        const isOtpValid = await this.rideOtpService.verifyEarlyEndOtp(rideId, dto.early_end_otp);
        console.log('Early end OTP verification result:', isOtpValid);
        if (!isOtpValid) {
          throw new BadRequestException('Invalid or expired early end OTP');
        }
      }

      // Update the ride status to completed and set dropoff time
      console.log('Updating ride status to completed');
      const { data: updatedRide, error: updateError } = await this.supabaseService
        .getClient()
        .from('rides')
        .update({
          status: 'completed',
          dropoff_time: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        })
        .eq('ride_id', rideId)
        .select('*')
        .single();

      if (updateError) {
        console.log('Failed to update ride status:', updateError);
        throw new BadRequestException('Failed to complete ride');
      }
      console.log('Ride status updated successfully');

      // Update driver's availability to true and increment total rides
      console.log('Updating driver availability and total rides');
      await this.supabaseService
        .getClient()
        .from('drivers')
        .update({ 
          is_available: true,
          total_rides: driver.total_rides + 1
        })
        .eq('driver_id', driver.driver_id);
      console.log('Driver profile updated successfully');

      console.log('Ride completion successful');
      return this.formatRideResponse(updatedRide);
    } catch (error) {
      console.log('Error in completeRide:', error);
      if (error instanceof BadRequestException || 
          error instanceof ForbiddenException || 
          error instanceof NotFoundException) {
        throw error;
      }
      throw new BadRequestException(error.message);
    }
  }

  async getRideOtp(
    userId: string,
    rideId: string,
  ): Promise<{ otp: string | null }> {
    try {
      // First, verify that the user owns this ride or is the driver
      const { data: ride, error: rideError } = await this.supabaseService
        .getClient()
        .from('rides')
        .select('user_id, driver_id')
        .eq('ride_id', rideId)
        .single();

      if (rideError || !ride) {
        throw new NotFoundException('Ride not found');
      }

      // Check if user is authorized to view this ride
      if (ride.user_id !== userId && ride.driver_id !== userId) {
        throw new ForbiddenException('Not authorized to view this ride OTP');
      }

      const otp = await this.rideOtpService.getRideOtp(rideId);
      return { otp };
    } catch (error) {
      if (error instanceof NotFoundException || 
          error instanceof ForbiddenException) {
        throw error;
      }
      throw new BadRequestException(error.message);
    }
  }

  async generateEarlyEndOtp(
    driverId: string,
    rideId: string,
  ): Promise<{ otp: string }> {
    try {
      // First, verify that the user is a driver
      const { data: driver, error: driverError } = await this.supabaseService
        .getClient()
        .from('drivers')
        .select('driver_id')
        .eq('user_id', driverId)
        .single();

      if (driverError || !driver) {
        throw new ForbiddenException('Driver profile not found');
      }

      // Get the ride to check its status and ownership
      const { data: ride, error: rideError } = await this.supabaseService
        .getClient()
        .from('rides')
        .select('*')
        .eq('ride_id', rideId)
        .single();

      if (rideError || !ride) {
        throw new NotFoundException('Ride not found');
      }

      // Check if the driver owns this ride
      if (ride.driver_id !== driver.driver_id) {
        throw new ForbiddenException('Not authorized to generate early end OTP for this ride');
      }

      // Check if ride is in progress
      if (ride.status !== 'in_progress') {
        throw new BadRequestException('Early end OTP can only be generated for rides in progress');
      }

      // Generate early end OTP
      const otp = await this.rideOtpService.generateEarlyEndOtp(rideId);
      console.log(`Early end OTP generated: ${otp}`); // For testing purposes

      return { otp };
    } catch (error) {
      if (error instanceof BadRequestException || 
          error instanceof ForbiddenException || 
          error instanceof NotFoundException) {
        throw error;
      }
      throw new BadRequestException(error.message);
    }
  }

  async getEarlyEndOtp(
    driverId: string,
    rideId: string,
  ): Promise<{ otp: string | null }> {
    try {
      // First, verify that the user is a driver
      const { data: driver, error: driverError } = await this.supabaseService
        .getClient()
        .from('drivers')
        .select('driver_id')
        .eq('user_id', driverId)
        .single();

      if (driverError || !driver) {
        throw new ForbiddenException('Driver profile not found');
      }

      // Get the ride to check ownership
      const { data: ride, error: rideError } = await this.supabaseService
        .getClient()
        .from('rides')
        .select('driver_id')
        .eq('ride_id', rideId)
        .single();

      if (rideError || !ride) {
        throw new NotFoundException('Ride not found');
      }

      // Check if the driver owns this ride
      if (ride.driver_id !== driver.driver_id) {
        throw new ForbiddenException('Not authorized to view early end OTP for this ride');
      }

      const otp = await this.rideOtpService.getEarlyEndOtp(rideId);
      return { otp };
    } catch (error) {
      if (error instanceof NotFoundException || 
          error instanceof ForbiddenException) {
        throw error;
      }
      throw new BadRequestException(error.message);
    }
  }

  async getDriverCurrentRide(
    driverId: string,
  ): Promise<RideResponseDto | null> {
    try {
      // First, verify that the user is a driver
      const { data: driver, error: driverError } = await this.supabaseService
        .getClient()
        .from('drivers')
        .select('driver_id')
        .eq('user_id', driverId)
        .single();

      if (driverError || !driver) {
        throw new ForbiddenException('Driver profile not found');
      }

      // Get the driver's current active ride (accepted or in_progress)
      const { data: ride, error: rideError } = await this.supabaseService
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
        .eq('driver_id', driver.driver_id)
        .in('status', ['accepted', 'in_progress'])
        .single();

      if (rideError) {
        if (rideError.code === 'PGRST116') {
          // No active ride found
          return null;
        }
        throw new BadRequestException('Failed to fetch driver current ride');
      }

      return this.formatRideResponse(ride);
    } catch (error) {
      if (error instanceof ForbiddenException || 
          error instanceof BadRequestException) {
        throw error;
      }
      throw new BadRequestException(error.message);
    }
  }
}
