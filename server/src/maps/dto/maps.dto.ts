import {
  IsString,
  IsOptional,
  IsNumber,
  ValidateNested,
} from 'class-validator';
import { Transform, Type } from 'class-transformer';

export class CoordinatesDto {
  @IsNumber()
  @Transform(({ value }) => Number(value))
  latitude: number;

  @IsNumber()
  @Transform(({ value }) => Number(value))
  longitude: number;
}

export class PlaceAutocompleteResultDto {
  description: string;
  place_id: string;
  structured_formatting: {
    main_text: string;
    secondary_text: string;
  };
}

export class PlaceDetailsDto {
  address: string;
  coordinates: CoordinatesDto;
}

export class FareBreakdownDto {
  base_fare: number;
  distance_fare: number;
  minimum_fare: number;
}

export class FareEstimateDto {
  estimated_fare: number;
  fare_breakdown: FareBreakdownDto;
}

export class RouteDetailsDto {
  distance: {
    text: string;
    value: number; // in meters
  };
  duration: {
    text: string;
    value: number; // in seconds
  };
  polyline: string; // encoded polyline
  coordinates: CoordinatesDto[]; // decoded polyline points
  fares: {
    [key: string]: FareEstimateDto; // key is vehicle type
  };
}

export class PlaceSuggestionsQueryDto {
  @IsString()
  @Transform(({ value }) => value?.trim())
  input: string;

  @IsString()
  @IsOptional()
  @Transform(({ value }) => value?.trim())
  sessionToken?: string;
}

export class GeocodeQueryDto {
  @IsString()
  @Transform(({ value }) => value?.trim())
  address: string;
}

export class PlaceDetailsQueryDto {
  @IsString()
  @Transform(({ value }) => value?.trim())
  placeId: string;
}

export class RouteQueryDto {
  @ValidateNested()
  @Type(() => CoordinatesDto)
  @Transform(({ value }) => {
    if (typeof value === 'string') {
      try {
        return JSON.parse(value);
      } catch {
        return value;
      }
    }
    return value;
  })
  origin: CoordinatesDto;

  @ValidateNested()
  @Type(() => CoordinatesDto)
  @Transform(({ value }) => {
    if (typeof value === 'string') {
      try {
        return JSON.parse(value);
      } catch {
        return value;
      }
    }
    return value;
  })
  destination: CoordinatesDto;
}
