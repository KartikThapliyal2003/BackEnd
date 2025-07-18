import {
  Body,
  Controller,
  Get,
  Post,
  Put,
  Req,
  UploadedFile,
  UseGuards,
  UseInterceptors,
  Res,
  UnauthorizedException,
  BadRequestException,
  ForbiddenException,
  UploadedFiles,
} from '@nestjs/common';
import {
  FileInterceptor,
  FileFieldsInterceptor,
} from '@nestjs/platform-express';
import { Request, Response } from 'express';
import {
  SendOtpDto,
  VerifyOtpDto,
  UpdateProfileDto,
  UploadDriverDocumentDto,
  SignUpDto,
  SetOnlineStatusDto,
  SetAvailabilityStatusDto,
  DriverStatusResponseDto,
  OnlineDriverResponseDto,
} from './dto';
import { JwtAuthGuard } from './guards/jwt-auth.guard';
import { RequestWithUser } from './types';
import { AuthService } from './auth.service';
import { DriverStatusService } from './driver-status.service';

@Controller('auth')
export class AuthController {
  constructor(
    private readonly authService: AuthService,
    private readonly driverStatusService: DriverStatusService,
  ) {}

  @Post('send-otp')
  async sendOtp(@Body() dto: SendOtpDto) {
    return this.authService.sendOtp(dto);
  }

  @Post('verify-otp')
  async verifyOtp(
    @Body() dto: VerifyOtpDto,
    @Res({ passthrough: true }) res: Response,
  ) {
    return this.authService.verifyOtp(dto, res);
  }

  @Post('refresh')
  async refreshToken(
    @Req() req: RequestWithUser,
    @Res({ passthrough: true }) res: Response,
  ) {
    console.log('cookies', req.cookies);
    const refreshToken = req.cookies.refresh_token;
    if (!refreshToken) {
      throw new ForbiddenException('No refresh token provided');
    }
    return this.authService.refreshToken(refreshToken, res);
  }

  @UseGuards(JwtAuthGuard)
  @Post('logout')
  async logout(
    @Req() req: RequestWithUser,
    @Res({ passthrough: true }) res: Response,
  ) {
    const refreshToken = req.cookies.refresh_token;
    if (!refreshToken) {
      throw new UnauthorizedException('No refresh token provided');
    }
    return this.authService.logout(req.user.sub, refreshToken, res);
  }

  @UseGuards(JwtAuthGuard)
  @Post('logout-all')
  async logoutAll(
    @Req() req: RequestWithUser,
    @Res({ passthrough: true }) res: Response,
  ) {
    return this.authService.logoutAll(req.user.sub, res);
  }

  @UseGuards(JwtAuthGuard)
  @Get('profile')
  async getProfile(@Req() req: RequestWithUser) {
    return this.authService.getProfile(req.user.sub);
  }

  @UseGuards(JwtAuthGuard)
  @Post('profile')
  async updateProfile(
    @Req() req: RequestWithUser,
    @Body() dto: UpdateProfileDto,
  ) {
    return this.authService.updateProfile(req.user.sub, dto);
  }

  @UseGuards(JwtAuthGuard)
  @Post('profile/picture')
  @UseInterceptors(FileInterceptor('file'))
  async uploadProfilePicture(
    @Req() req: RequestWithUser,
    @UploadedFile() file: Express.Multer.File,
  ) {
    return this.authService.uploadProfilePicture(req.user.sub, file);
  }

  // Driver specific routes
  @UseGuards(JwtAuthGuard)
  @Post('driver/documents')
  @UseInterceptors(
    FileFieldsInterceptor([
      { name: 'licenseFile', maxCount: 1 },
      { name: 'insuranceFile', maxCount: 1 },
      { name: 'rcFile', maxCount: 1 },
    ]),
  )
  async uploadDriverDocument(
    @Req() req: RequestWithUser,
    @Body() dto: UploadDriverDocumentDto,
    @UploadedFiles()
    files: {
      licenseFile?: Express.Multer.File[];
      insuranceFile?: Express.Multer.File[];
      rcFile?: Express.Multer.File[];
    },
  ) {
    return this.authService.uploadDriverDocument(req.user.sub, dto, files);
  }

  @UseGuards(JwtAuthGuard)
  @Get('driver-profile')
  async getDriverProfile(@Req() req: RequestWithUser) {
    return this.authService.getDriverProfile(req.user.sub);
  }

  @Post('signup')
  async signup(@Body() dto: SignUpDto) {
    return this.authService.signup(dto);
  }

  @UseGuards(JwtAuthGuard)
  @Post('set-online-status')
  async setOnlineStatus(
    @Req() req: RequestWithUser,
    @Body() dto: SetOnlineStatusDto,
  ) {
    return this.driverStatusService.setOnlineStatus(req.user.sub, dto.isOnline);
  }

  @UseGuards(JwtAuthGuard)
  @Post('set-availability-status')
  async setAvailabilityStatus(
    @Req() req: RequestWithUser,
    @Body() dto: SetAvailabilityStatusDto,
  ) {
    return this.driverStatusService.setAvailabilityStatus(req.user.sub, dto.isAvailable);
  }

  @UseGuards(JwtAuthGuard)
  @Get('driver-status')
  async getDriverStatus(@Req() req: RequestWithUser) {
    return this.driverStatusService.getDriverStatus(req.user.sub);
  }

  @UseGuards(JwtAuthGuard)
  @Get('online-drivers')
  async getOnlineDrivers() {
    return this.driverStatusService.getOnlineAvailableDrivers();
  }
}
