import { Injectable } from '@nestjs/common';
import { AuthDto } from './dto';

@Injectable()
export class AuthService {
  signUp(dto: AuthDto) {
    return { msg: 'SignUp request recieved', dto };
  }
  signIn() {
    return { msg: 'SignIn request recieved' };
  }
}
