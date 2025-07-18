import { Injectable } from '@nestjs/common';
import { SupabaseService } from '../auth/supabase/supabase.service';

@Injectable()
export class RideOtpService {
  constructor(private readonly supabaseService: SupabaseService) {}

  /**
   * Generate a 6-digit OTP for ride verification
   */
  private generateOtp(): string {
    return Math.floor(100000 + Math.random() * 900000).toString();
  }

  /**
   * Generate OTP for a ride and store it in the database
   */
  async generateRideOtp(rideId: string): Promise<string> {
    const otp = this.generateOtp();
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes from now

    const { error } = await this.supabaseService
      .getClient()
      .from('rides')
      .update({
        ride_otp: otp,
        ride_otp_expires_at: expiresAt.toISOString(),
      })
      .eq('ride_id', rideId);

    if (error) {
      throw new Error(`Failed to generate ride OTP: ${error.message}`);
    }

    return otp;
  }

  /**
   * Verify OTP for a ride
   */
  async verifyRideOtp(rideId: string, otp: string): Promise<boolean> {
    const { data: ride, error } = await this.supabaseService
      .getClient()
      .from('rides')
      .select('ride_otp, ride_otp_expires_at')
      .eq('ride_id', rideId)
      .single();

    if (error || !ride) {
      return false;
    }

    // Check if OTP matches and is not expired
    if (ride.ride_otp != otp) {
      console.log(ride.ride_otp, otp);
      return false;
    }

    if (new Date(ride.ride_otp_expires_at) < new Date()) {
      return false;
    }

    // Clear the OTP after successful verification
    await this.supabaseService
      .getClient()
      .from('rides')
      .update({
        ride_otp: null,
        ride_otp_expires_at: null,
      })
      .eq('ride_id', rideId);

    return true;
  }

  /**
   * Get ride OTP for display (for testing purposes)
   */
  async getRideOtp(rideId: string): Promise<string | null> {
    const { data: ride, error } = await this.supabaseService
      .getClient()
      .from('rides')
      .select('ride_otp, ride_otp_expires_at')
      .eq('ride_id', rideId)
      .single();

    if (error || !ride || !ride.ride_otp) {
      return null;
    }

    // Check if OTP is expired
    if (new Date(ride.ride_otp_expires_at) < new Date()) {
      return null;
    }

    return ride.ride_otp;
  }

  /**
   * Generate early end OTP for a ride and store it in the database
   */
  async generateEarlyEndOtp(rideId: string): Promise<string> {
    const otp = this.generateOtp();
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes from now

    const { error } = await this.supabaseService
      .getClient()
      .from('rides')
      .update({
        early_end_otp: otp,
        early_end_otp_expires_at: expiresAt.toISOString(),
      })
      .eq('ride_id', rideId);

    if (error) {
      throw new Error(`Failed to generate early end OTP: ${error.message}`);
    }

    return otp;
  }

  /**
   * Verify early end OTP for a ride
   */
  async verifyEarlyEndOtp(rideId: string, otp: string): Promise<boolean> {
    const { data: ride, error } = await this.supabaseService
      .getClient()
      .from('rides')
      .select('early_end_otp, early_end_otp_expires_at')
      .eq('ride_id', rideId)
      .single();

    if (error || !ride) {
      return false;
    }

    // Check if OTP matches and is not expired
    if (ride.early_end_otp != otp) {
      console.log(ride.early_end_otp, otp);
      return false;
    }

    if (new Date(ride.early_end_otp_expires_at) < new Date()) {
      return false;
    }

    // Clear the OTP after successful verification
    await this.supabaseService
      .getClient()
      .from('rides')
      .update({
        early_end_otp: null,
        early_end_otp_expires_at: null,
      })
      .eq('ride_id', rideId);

    return true;
  }

  /**
   * Get early end OTP for display (for testing purposes)
   */
  async getEarlyEndOtp(rideId: string): Promise<string | null> {
    const { data: ride, error } = await this.supabaseService
      .getClient()
      .from('rides')
      .select('early_end_otp, early_end_otp_expires_at')
      .eq('ride_id', rideId)
      .single();

    if (error || !ride || !ride.early_end_otp) {
      return null;
    }

    // Check if OTP is expired
    if (new Date(ride.early_end_otp_expires_at) < new Date()) {
      return null;
    }

    return ride.early_end_otp;
  }
} 