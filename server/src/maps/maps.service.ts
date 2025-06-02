import { Injectable, BadRequestException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { SupabaseService } from '../auth/supabase/supabase.service';
import axios from 'axios';
import {
  CoordinatesDto,
  PlaceAutocompleteResultDto,
  PlaceDetailsDto,
  RouteDetailsDto,
  FareEstimateDto,
} from './dto/maps.dto';
import { VehicleType } from '../vehicles/vehicle.dto';

@Injectable()
export class MapsService {
  private readonly googleMapsApiKey: string;

  constructor(
    private readonly configService: ConfigService,
    private readonly supabaseService: SupabaseService,
  ) {
    this.googleMapsApiKey = this.configService.get<string>(
      'GOOGLE_MAPS_API_KEY',
    )!;
    if (!this.googleMapsApiKey) {
      throw new Error('Google Maps API key is not configured');
    }
  }

  async getPlaceSuggestions(
    input: string,
    sessionToken?: string,
  ): Promise<PlaceAutocompleteResultDto[]> {
    try {
      const response = await axios.get(
        'https://maps.googleapis.com/maps/api/place/autocomplete/json',
        {
          params: {
            input,
            key: this.googleMapsApiKey,
            sessiontoken: sessionToken,
            components: 'country:IN',
          },
        },
      );

      if (
        response.data.status !== 'OK' &&
        response.data.status !== 'ZERO_RESULTS'
      ) {
        throw new BadRequestException(
          response.data.error_message || 'Failed to get place suggestions',
        );
      }

      if (response.data.status === 'ZERO_RESULTS') {
        return [];
      }

      return response.data.predictions.map((prediction: any) => ({
        description: prediction.description,
        place_id: prediction.place_id,
        structured_formatting: {
          main_text: prediction.structured_formatting.main_text,
          secondary_text: prediction.structured_formatting.secondary_text,
        },
      }));
    } catch (error) {
      console.error(
        'Place suggestions error:',
        error.response?.data || error.message,
      );
      throw new BadRequestException('Failed to get place suggestions');
    }
  }

  async getCoordinatesFromAddress(address: string): Promise<CoordinatesDto> {
    try {
      const response = await axios.get(
        'https://maps.googleapis.com/maps/api/geocode/json',
        {
          params: {
            address,
            key: this.googleMapsApiKey,
          },
        },
      );

      if (response.data.status !== 'OK') {
        throw new BadRequestException(
          response.data.error_message || 'Failed to get coordinates',
        );
      }

      const location = response.data.results[0].geometry.location;
      return {
        latitude: Number(location.lat),
        longitude: Number(location.lng),
      };
    } catch (error) {
      console.error('Geocoding error:', error.response?.data || error.message);
      throw new BadRequestException('Failed to get coordinates');
    }
  }

  async getPlaceDetails(placeId: string): Promise<PlaceDetailsDto> {
    try {
      const response = await axios.get(
        'https://maps.googleapis.com/maps/api/place/details/json',
        {
          params: {
            place_id: placeId,
            key: this.googleMapsApiKey,
            fields: 'formatted_address,geometry',
          },
        },
      );

      if (response.data.status !== 'OK') {
        throw new BadRequestException(
          response.data.error_message || 'Failed to get place details',
        );
      }

      const result = response.data.result;
      return {
        address: result.formatted_address,
        coordinates: {
          latitude: Number(result.geometry.location.lat),
          longitude: Number(result.geometry.location.lng),
        },
      };
    } catch (error) {
      console.error(
        'Place details error:',
        error.response?.data || error.message,
      );
      throw new BadRequestException('Failed to get place details');
    }
  }

  async getRouteDetails(
    origin: CoordinatesDto,
    destination: CoordinatesDto,
  ): Promise<RouteDetailsDto> {
    console.log('Origin:', origin);
    console.log('destination:', destination);
    try {
      // Get route details from Google Maps
      const response = await axios.get(
        'https://maps.googleapis.com/maps/api/directions/json',
        {
          params: {
            origin: `${origin.latitude},${origin.longitude}`,
            destination: `${destination.latitude},${destination.longitude}`,
            key: this.googleMapsApiKey,
          },
        },
      );
      console.log('response: ', response.data);

      if (response.data.status !== 'OK') {
        throw new BadRequestException(
          response.data.error_message || 'Failed to get route details',
        );
      }

      const route = response.data.routes[0].legs[0];
      const encodedPolyline = response.data.routes[0].overview_polyline.points;
      const distanceInKm = route.distance.value / 1000; // Convert meters to kilometers

      // Get fare data for all vehicle types
      const { data: fareData, error: fareError } = await this.supabaseService
        .getClient()
        .from('vehicle_type_fares')
        .select('*');

      if (fareError) {
        throw new BadRequestException('Failed to get fare data');
      }

      // Calculate fares for each vehicle type
      const fares: { [key: string]: FareEstimateDto } = {};
      fareData.forEach((fare: any) => {
        const baseFare = Number(fare.base_fare);
        const distanceFare = distanceInKm * Number(fare.per_km_rate);
        const totalFare = baseFare + distanceFare;
        const minimumFare = Number(fare.minimum_fare);

        fares[fare.vehicle_type] = {
          estimated_fare: Math.max(totalFare, minimumFare),
          fare_breakdown: {
            base_fare: baseFare,
            distance_fare: distanceFare,
            minimum_fare: minimumFare,
          },
        };
      });

      return {
        distance: {
          text: route.distance.text,
          value: route.distance.value,
        },
        duration: {
          text: route.duration.text,
          value: route.duration.value,
        },
        polyline: encodedPolyline,
        coordinates: this.decodePolyline(encodedPolyline),
        fares,
      };
    } catch (error) {
      console.log('Error');
      console.error(
        'Route details error:',
        error.response?.data || error.message,
      );
      console.log(error);
      throw new BadRequestException('Failed to get route details');
    }
  }

  private decodePolyline(encoded: string): CoordinatesDto[] {
    const points: CoordinatesDto[] = [];
    let index = 0,
      lat = 0,
      lng = 0;

    while (index < encoded.length) {
      let shift = 0,
        result = 0;
      let byte;

      do {
        byte = encoded.charCodeAt(index++) - 63;
        result |= (byte & 0x1f) << shift;
        shift += 5;
      } while (byte >= 0x20);

      const dlat = result & 1 ? ~(result >> 1) : result >> 1;
      lat += dlat;

      shift = 0;
      result = 0;

      do {
        byte = encoded.charCodeAt(index++) - 63;
        result |= (byte & 0x1f) << shift;
        shift += 5;
      } while (byte >= 0x20);

      const dlng = result & 1 ? ~(result >> 1) : result >> 1;
      lng += dlng;

      points.push({
        latitude: lat * 1e-5,
        longitude: lng * 1e-5,
      });
    }

    return points;
  }
}
