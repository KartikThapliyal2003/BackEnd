import {
  Injectable,
  CanActivate,
  ExecutionContext,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtPayload } from '../types';

@Injectable()
export class VerifiedGuard implements CanActivate {
  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest();
    const user = request.user as JwtPayload;

    if (!user.verified) {
      if (user.email) {
        throw new UnauthorizedException(
          'Email not verified. Please verify your email to access this resource.',
        );
      } else if (user.phone) {
        throw new UnauthorizedException(
          'Phone number not verified. Please verify your phone number to access this resource.',
        );
      } else {
        throw new UnauthorizedException(
          'Account not verified. Please verify your account to access this resource.',
        );
      }
    }

    return true;
  }
}
