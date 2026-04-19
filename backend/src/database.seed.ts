import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { UsersService } from './users/users.service';
import { AuthService } from './auth/auth.service';
import { UserRole } from './users/user.entity';

async function bootstrap() {
  const app = await NestFactory.createApplicationContext(AppModule);

  const usersService = app.get(UsersService);
  const authService = app.get(AuthService);

  console.log('Starting database seed...');

  try {
    const adminPassword = await authService.hashPassword('admin123');
    const operatorPassword = await authService.hashPassword('operator123');

    const admin = await usersService.create({
      username: 'admin',
      password_hash: adminPassword,
      full_name: 'Administrator',
      email: 'admin@callcenter.local',
      role: UserRole.ADMIN,
      sip_extension: '1000',
      is_active: true,
    });
    console.log('Created admin user:', admin.username);

    const operators = [
      { username: 'operator1', full_name: 'Operator 1', email: 'op1@callcenter.local', ext: '1001' },
      { username: 'operator2', full_name: 'Operator 2', email: 'op2@callcenter.local', ext: '1002' },
      { username: 'operator3', full_name: 'Operator 3', email: 'op3@callcenter.local', ext: '1003' },
      { username: 'operator4', full_name: 'Operator 4', email: 'op4@callcenter.local', ext: '1004' },
      { username: 'operator5', full_name: 'Operator 5', email: 'op5@callcenter.local', ext: '1005' },
    ];

    for (const op of operators) {
      const user = await usersService.create({
        username: op.username,
        password_hash: operatorPassword,
        full_name: op.full_name,
        email: op.email,
        role: UserRole.OPERATOR,
        sip_extension: op.ext,
        is_active: true,
      });
      console.log('Created operator:', user.username, '-> SIP ext:', op.ext);
    }

    console.log('\nDatabase seeding completed!');
    console.log('\nLogin credentials:');
    console.log('  admin     / admin123    (ext: 1000)');
    console.log('  operator1 / operator123 (ext: 1001)');
    console.log('  operator2 / operator123 (ext: 1002)');
    console.log('  operator3 / operator123 (ext: 1003)');
    console.log('  operator4 / operator123 (ext: 1004)');
    console.log('  operator5 / operator123 (ext: 1005)');
  } catch (error) {
    console.error('Error during seeding:', error);
  }

  await app.close();
}

bootstrap();
