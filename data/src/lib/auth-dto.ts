import { IsEmail, IsNotEmpty, IsString } from 'class-validator';
import { RoleName } from './roles';

export class LoginDto {
  @IsEmail()
  email!: string;

  @IsString()
  @IsNotEmpty()
  password!: string;
}

export interface JwtPayload {
  sub: string;
  email: string;
  role: RoleName;
  orgId: string;
}

export interface AuthResponse {
  accessToken: string;
  user: {
    id: string;
    email: string;
    role: RoleName;
    organizationId: string;
  };
}



