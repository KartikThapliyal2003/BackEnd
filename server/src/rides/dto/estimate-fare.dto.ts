import { LocationDto } from './location.dto';

export class EstimateFareDto {
  pickup_location: LocationDto;
  dropoff_location: LocationDto;
  vehicle_type: string;
}

export class FareBreakdownDto {
  base_fare: number;
  distance_fare: number;
  minimum_fare: number;
}

export class FareEstimateResponseDto {
  estimated_fare: number;
  distance: number;
  fare_breakdown: FareBreakdownDto;
}
