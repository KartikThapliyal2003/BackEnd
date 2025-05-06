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
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { Request } from 'express';
import { JwtGuard } from '../guard/jwt.guard';
import { UserService } from './user.service';
import { JwtPayload } from '../types';
import { UserSignupDto, VerifyPhoneDto, UserUpdateProfileDto } from '../dto';

@Controller('auth/users')
export class UserController {
  constructor(private userService: UserService) {}

  @Post('signup')
  signUp(@Body() dto: UserSignupDto) {
    return this.userService.signUp(dto);
  }

  @Post('verify')
  verifyPhone(@Body() dto: VerifyPhoneDto) {
    return this.userService.verifyPhone(dto);
  }

  @Get('profile')
  @UseGuards(JwtGuard)
  getProfile(@Req() req: Request & { user: JwtPayload }) {
    return this.userService.getProfile(req.user.sub);
  }

  @Put('profile')
  @UseGuards(JwtGuard)
  updateProfile(
    @Req() req: Request & { user: JwtPayload },
    @Body() dto: UserUpdateProfileDto,
  ) {
    return this.userService.updateProfile(req.user.sub, dto);
  }

  @Post('profile/upload-picture')
  @UseGuards(JwtGuard)
  @UseInterceptors(FileInterceptor('file'))
  uploadProfilePicture(
    @UploadedFile() file: Express.Multer.File,
    @Req() req: Request & { user: JwtPayload },
  ) {
    return this.userService.uploadProfilePicture(req.user.sub, file);
  }
}
