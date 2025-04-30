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
      throw new UnauthorizedException(
        'Email not verified. Please verify your email to access this resource.',
      );
    }

    return true;
  }
}
