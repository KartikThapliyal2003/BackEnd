import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Req,
  UseGuards,
  UseInterceptors,
  UploadedFiles,
} from '@nestjs/common';
import { FileFieldsInterceptor } from '@nestjs/platform-express';
import { Request } from 'express';
import { JwtGuard } from '../guard/jwt.guard';
import { VerifiedGuard } from '../guard/verified.guard';
import { JwtPayload } from '../types';
import { DriverService } from './driver.service';
import {
  AuthDto,
  SignInDto,
  VerifyEmailDto,
  ForgotPasswordDto,
  ResetPasswordDto,
  UpdateProfileDto,
} from '../dto';

@Controller('auth/drivers')
export class DriverController {
  constructor(private driverService: DriverService) {}

  @Post('signup')
  signUp(@Body() dto: AuthDto) {
    return this.driverService.signUp(dto);
  }

  @Post('signin')
  signIn(@Body() dto: SignInDto) {
    return this.driverService.signIn(dto);
  }

  @Post('verify-email')
  verifyEmail(@Body() dto: VerifyEmailDto) {
    return this.driverService.verifyEmail(dto);
  }

  @Post('resend-verification/:email')
  resendVerification(@Param('email') email: string) {
    return this.driverService.resendVerificationEmail(email);
  }

  @Post('forgot-password')
  forgotPassword(@Body() dto: ForgotPasswordDto) {
    return this.driverService.forgotPassword(dto);
  }

  @Post('reset-password')
  resetPassword(@Body() dto: ResetPasswordDto) {
    return this.driverService.resetPassword(dto);
  }

  @Get('profile')
  @UseGuards(JwtGuard)
  getProfile(@Req() req: Request & { user: JwtPayload }) {
    return this.driverService.getProfile(req.user.sub);
  }

  @Patch('profile')
  @UseGuards(JwtGuard, VerifiedGuard)
  updateProfile(
    @Req() req: Request & { user: JwtPayload },
    @Body() dto: UpdateProfileDto,
  ) {
    return this.driverService.updateProfile(req.user.sub, dto);
  }

  @Post('upload-documents')
  @UseGuards(JwtGuard, VerifiedGuard)
  @UseInterceptors(
    FileFieldsInterceptor([
      { name: 'adharCard', maxCount: 1 },
      { name: 'rcBook', maxCount: 1 },
      { name: 'drivingLicense', maxCount: 1 },
    ]),
  )
  uploadDocuments(
    @UploadedFiles()
    files: {
      adharCard: Express.Multer.File[];
      rcBook: Express.Multer.File[];
      drivingLicense: Express.Multer.File[];
    },
    @Req() req: Request & { user: JwtPayload },
  ) {
    return this.driverService.uploadDocuments(
      req.user.sub,
      files.adharCard[0],
      files.rcBook[0],
      files.drivingLicense[0],
    );
  }
}
