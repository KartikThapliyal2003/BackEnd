import {
  Controller,
  Get,
  Query,
  UseGuards,
  ValidationPipe,
  Req,
} from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { MapsService } from './maps.service';
import {
  PlaceSuggestionsQueryDto,
  GeocodeQueryDto,
  PlaceDetailsQueryDto,
  RouteQueryDto,
  PlaceAutocompleteResultDto,
  CoordinatesDto,
  PlaceDetailsDto,
  RouteDetailsDto,
} from './dto/maps.dto';
import { Request } from 'express';

@Controller('maps')
@UseGuards(JwtAuthGuard)
export class MapsController {
  constructor(private readonly mapsService: MapsService) {}

  @Get('places/autocomplete')
  async getPlaceSuggestions(
    @Query(new ValidationPipe({ transform: true }))
    query: PlaceSuggestionsQueryDto,
  ): Promise<PlaceAutocompleteResultDto[]> {
    return this.mapsService.getPlaceSuggestions(
      query.input,
      query.sessionToken,
    );
  }

  @Get('geocode')
  async getCoordinatesFromAddress(
    @Query(new ValidationPipe({ transform: true })) query: GeocodeQueryDto,
  ): Promise<CoordinatesDto> {
    return this.mapsService.getCoordinatesFromAddress(query.address);
  }

  @Get('place/details')
  async getPlaceDetails(
    @Query(new ValidationPipe({ transform: true })) query: PlaceDetailsQueryDto,
  ): Promise<PlaceDetailsDto> {
    return this.mapsService.getPlaceDetails(query.placeId);
  }

  @Get('directions')
  async getRouteDetails(@Req() request: Request): Promise<RouteDetailsDto> {
    try {
      const query = request.query;

      // Extract coordinates from square bracket notation
      const originCoords: CoordinatesDto = {
        latitude: Number(query['origin[latitude]']),
        longitude: Number(query['origin[longitude]']),
      };

      const destinationCoords: CoordinatesDto = {
        latitude: Number(query['destination[latitude]']),
        longitude: Number(query['destination[longitude]']),
      };

      // Validate coordinates
      if (
        isNaN(originCoords.latitude) ||
        isNaN(originCoords.longitude) ||
        isNaN(destinationCoords.latitude) ||
        isNaN(destinationCoords.longitude)
      ) {
        throw new Error('Invalid coordinate values - must be valid numbers');
      }

      return this.mapsService.getRouteDetails(originCoords, destinationCoords);
    } catch (error) {
      console.error('Error processing coordinates:', error);
      throw error;
    }
  }
}
