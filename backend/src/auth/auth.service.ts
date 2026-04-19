import { Injectable } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { UsersService } from '../users/users.service';
import { User } from '../users/user.entity';

@Injectable()
export class AuthService {
  constructor(
    private usersService: UsersService,
    private jwtService: JwtService,
  ) {}

  async validateUser(username: string, password: string): Promise<User | null> {
    const user = await this.usersService.findByUsername(username);

    if (!user) {
      return null;
    }

    const isPasswordValid = await bcrypt.compare(password, user.password_hash);

    if (!isPasswordValid) {
      return null;
    }

    if (!user.is_active) {
      return null;
    }

    return user;
  }

  async login(user: User): Promise<{
    access_token: string;
    user: Omit<User, 'password_hash'>;
    expires_in: number;
  }> {
    await this.usersService.updateLastLogin(user.id);

    const payload = {
      sub: user.id,
      username: user.username,
      email: user.email,
      role: user.role,
      sip_extension: user.sip_extension,
    };

    const expiresIn = '24h';
    const access_token = this.jwtService.sign(payload, {
      expiresIn,
    });

    const decoded = this.jwtService.decode(access_token) as any;
    const expiresInSeconds = decoded.exp - Math.floor(Date.now() / 1000);

    const { password_hash, ...userWithoutPassword } = user;

    return {
      access_token,
      user: userWithoutPassword,
      expires_in: expiresInSeconds,
    };
  }

  async hashPassword(password: string): Promise<string> {
    const saltRounds = 10;
    return bcrypt.hash(password, saltRounds);
  }

  async validateToken(token: string): Promise<any> {
    try {
      return this.jwtService.verify(token);
    } catch {
      return null;
    }
  }
}
