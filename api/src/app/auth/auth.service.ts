import { Injectable, UnauthorizedException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { LoginDto, AuthResponse, JwtPayload } from '@stm/data';
import { User } from '../entities/user.entity';
import { RoleName } from '@stm/data';

@Injectable()
export class AuthService {
  constructor(
    @InjectRepository(User) private readonly usersRepo: Repository<User>,
    private readonly jwtService: JwtService,
  ) {}

  async validateUser(email: string, plainPassword: string): Promise<User | null> {
    const user = await this.usersRepo.findOne({
      where: { email },
      relations: ['role', 'organization'],
    });
    if (!user) return null;
    const matches = await bcrypt.compare(plainPassword, user.passwordHash);
    return matches ? user : null;
  }

  async login(credentials: LoginDto): Promise<AuthResponse> {
    const user = await this.validateUser(credentials.email, credentials.password);
    if (!user) {
      throw new UnauthorizedException('Invalid email or password');
    }

    const payload: JwtPayload = {
      sub: user.id,
      email: user.email,
      role: user.role.name as RoleName,
      orgId: user.organization.id,
    };

    const accessToken = await this.jwtService.signAsync(payload);

    return {
      accessToken,
      user: {
        id: user.id,
        email: user.email,
        role: user.role.name as RoleName,
        organizationId: user.organization.id,
      },
    };
  }
}



