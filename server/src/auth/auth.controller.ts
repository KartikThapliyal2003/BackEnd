import {
  Body,
  Controller,
  Post,
  UseInterceptors,
  UploadedFiles,
  UseGuards,
  Req,
} from '@nestjs/common';
import { AuthService } from './auth.service';
import { AuthDto, SignInDto } from './dto';
import { FileFieldsInterceptor } from '@nestjs/platform-express';
import { JwtGuard } from './guard/jwt.guard';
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

  @Post('upload-documents')
  @UseGuards(JwtGuard)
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
