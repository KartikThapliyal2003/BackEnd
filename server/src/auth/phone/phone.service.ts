import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createClient } from '@supabase/supabase-js';

@Injectable()
export class PhoneService {
  private supabaseClient;

  constructor(private configService: ConfigService) {
    const supabaseUrl = this.configService.get<string>('SUPABASE_URL');
    const supabaseKey = this.configService.get<string>('SUPABASE_KEY');

    if (!supabaseUrl || !supabaseKey) {
      throw new Error('Supabase env variables not set');
    }

    this.supabaseClient = createClient(supabaseUrl, supabaseKey);
  }

  async sendOtp(
    phoneNumber: string,
  ): Promise<{ success: boolean; error?: string }> {
    try {
      const { error } = await this.supabaseClient.auth.signInWithOtp({
        phone: phoneNumber,
      });

      if (error) {
        return { success: false, error: error.message };
      }

      return { success: true };
    } catch (error) {
      return { success: false, error: error.message };
    }
  }

  async verifyOtp(
    phoneNumber: string,
    otp: string,
  ): Promise<{ success: boolean; session?: any; error?: string }> {
    try {
      const { data, error } = await this.supabaseClient.auth.verifyOtp({
        phone: phoneNumber,
        token: otp,
        type: 'sms',
      });

      if (error) {
        return { success: false, error: error.message };
      }

      return { success: true, session: data.session };
    } catch (error) {
      return { success: false, error: error.message };
    }
  }
}
