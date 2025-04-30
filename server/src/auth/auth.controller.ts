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
import { AuthService } from './auth.service';
import {
  AuthDto,
  SignInDto,
  VerifyEmailDto,
  ForgotPasswordDto,
  ResetPasswordDto,
  UpdateProfileDto,
} from './dto';
import { FileFieldsInterceptor } from '@nestjs/platform-express';
import { JwtGuard } from './guard/jwt.guard';
import { VerifiedGuard } from './guard/verified.guard';
import { Request } from 'express';
import { JwtPayload } from './types';

@Controller('auth')
export class AuthController {
  constructor(private authService: AuthService) {}

  @Post('signup')
  signUp(@Body() dto: AuthDto) {
    return this.authService.signUp(dto);
  }

  @Post('signin')
  signIn(@Body() dto: SignInDto) {
    return this.authService.signIn(dto);
  }

  @Post('verify-email')
  verifyEmail(@Body() dto: VerifyEmailDto) {
    return this.authService.verifyEmail(dto);
  }

  @Post('resend-verification/:email')
  resendVerification(@Param('email') email: string) {
    return this.authService.resendVerificationEmail(email);
  }

  @Post('forgot-password')
  forgotPassword(@Body() dto: ForgotPasswordDto) {
    return this.authService.forgotPassword(dto);
  }

  @Post('reset-password')
  resetPassword(@Body() dto: ResetPasswordDto) {
    return this.authService.resetPassword(dto);
  }

  @Get('profile')
  @UseGuards(JwtGuard)
  getProfile(@Req() req: Request & { user: JwtPayload }) {
    return this.authService.getProfile(req.user.sub);
  }

  @Patch('profile')
  @UseGuards(JwtGuard, VerifiedGuard)
  updateProfile(
    @Req() req: Request & { user: JwtPayload },
    @Body() dto: UpdateProfileDto,
  ) {
    return this.authService.updateProfile(req.user.sub, dto);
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
    return this.authService.uploadDocuments(
      req.user.sub,
      files.adharCard[0],
      files.rcBook[0],
      files.drivingLicense[0],
    );
  }
}
