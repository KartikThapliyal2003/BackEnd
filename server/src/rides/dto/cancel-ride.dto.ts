export class CancelRideDto {
  reason: string;
}

export class CancelRideResponseDto {
  ride_id: string;
  status: 'cancelled';
  cancellation_reason: string;
  updated_at: string;
}
