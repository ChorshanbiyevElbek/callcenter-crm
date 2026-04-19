import { Injectable, NotFoundException, ConflictException, InternalServerErrorException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, In } from 'typeorm';
import * as bcrypt from 'bcrypt';
import { User, UserRole } from './user.entity';

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User)
    private usersRepository: Repository<User>,
  ) {}

  async findById(id: string): Promise<User> {
    const user = await this.usersRepository.findOne({
      where: { id },
    });

    if (!user) {
      throw new NotFoundException(`User with ID ${id} not found`);
    }

    return user;
  }

  async findByUsername(username: string): Promise<User | null> {
    return this.usersRepository
      .createQueryBuilder('user')
      .addSelect('user.password_hash')
      .where('user.username = :username', { username })
      .getOne();
  }

  async findBySipExtension(extension: string): Promise<User | null> {
    return this.usersRepository.findOne({
      where: { sip_extension: extension },
    });
  }

  async findByEmail(email: string): Promise<User | null> {
    return this.usersRepository.findOne({
      where: { email },
    });
  }

  async findAll(skip: number = 0, take: number = 50): Promise<{ users: User[]; total: number }> {
    const [users, total] = await this.usersRepository.findAndCount({
      skip,
      take,
      order: { created_at: 'DESC' },
    });

    return { users, total };
  }

  async findActiveUsers(): Promise<User[]> {
    return this.usersRepository.find({
      where: { is_active: true },
      order: { full_name: 'ASC' },
    });
  }

  async create(userData: Partial<User>): Promise<User> {
    try {
      const user = this.usersRepository.create(userData);
      return await this.usersRepository.save(user);
    } catch (error) {
      if (error.code === '23505') {
        throw new ConflictException('User with this username, email, or extension already exists');
      }
      throw new InternalServerErrorException('Failed to create user');
    }
  }

  async update(id: string, updateData: Partial<User>): Promise<User> {
    try {
      const user = await this.findById(id);

      Object.assign(user, updateData);

      return await this.usersRepository.save(user);
    } catch (error) {
      if (error.code === '23505') {
        throw new ConflictException('User with this username, email, or extension already exists');
      }
      throw error;
    }
  }

  async updateLastLogin(userId: string): Promise<void> {
    await this.usersRepository.update(userId, {
      last_login: new Date(),
    });
  }

  async toggleActive(id: string): Promise<User> {
    const user = await this.findById(id);
    user.is_active = !user.is_active;
    return await this.usersRepository.save(user);
  }

  async updatePassword(id: string, passwordHash: string): Promise<User> {
    const user = await this.findById(id);
    user.password_hash = passwordHash;
    return await this.usersRepository.save(user);
  }

  async createUser(userData: {
    username: string;
    password: string;
    full_name: string;
    email: string;
    role?: UserRole;
    sip_extension: string;
  }): Promise<User> {
    if (!userData.password || userData.password.length < 6) {
      throw new BadRequestException('Password must be at least 6 characters');
    }

    const saltRounds = 10;
    const password_hash = await bcrypt.hash(userData.password, saltRounds);

    const { password, ...rest } = userData;
    return this.create({ ...rest, password_hash });
  }

  async updatePasswordHashed(id: string, newPassword: string): Promise<User> {
    if (!newPassword || newPassword.length < 6) {
      throw new BadRequestException('Password must be at least 6 characters');
    }

    const saltRounds = 10;
    const passwordHash = await bcrypt.hash(newPassword, saltRounds);
    return this.updatePassword(id, passwordHash);
  }

  async findOperators(): Promise<User[]> {
    return this.usersRepository.find({
      where: {
        role: UserRole.OPERATOR,
        is_active: true,
      },
      order: { full_name: 'ASC' },
    });
  }

  async delete(id: string): Promise<void> {
    const result = await this.usersRepository.delete(id);

    if (result.affected === 0) {
      throw new NotFoundException(`User with ID ${id} not found`);
    }
  }
}
