import { LocationDto } from './location.dto';

export class BookRideDto {
  pickup_location: LocationDto;
  dropoff_location: LocationDto;
  pickup_address: string;
  dropoff_address: string;
  vehicle_type: string;
  promo_code?: string;
}

export class RideResponseDto {
  ride_id: string;
  user_id: string;
  driver_id: string;
  vehicle_id: string;
  pickup_location: string;
  dropoff_location: string;
  pickup_address: string;
  dropoff_address: string;
  request_time: string;
  pickup_time?: string;
  dropoff_time?: string;
  status: 'requested' | 'accepted' | 'in_progress' | 'completed' | 'cancelled';
  cancellation_reason?: string;
  distance: number;
  base_fare: number;
  distance_fare: number;
  total_fare: number;
  promo_code_id?: string;
  users?: {
    name: string;
    phone: string;
  };
  drivers?: {
    user_id: string;
    users: {
      name: string;
      phone: string;
    };
    current_location: string;
  };
  vehicles?: {
    make: string;
    model: string;
    license_plate: string;
    vehicle_type: string;
  };
}
