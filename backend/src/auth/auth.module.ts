import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { JwtAuthGuard, RolesGuard } from '../common/auth';

@Module({ imports: [ConfigModule, JwtModule.registerAsync({ imports: [ConfigModule], inject: [ConfigService], useFactory: (config: ConfigService) => ({ secret: config.getOrThrow('JWT_SECRET'), signOptions: { expiresIn: config.get<number>('JWT_EXPIRES_IN', 86400) } }) })], controllers: [AuthController], providers: [AuthService, JwtAuthGuard, RolesGuard], exports: [JwtModule, JwtAuthGuard, RolesGuard] })
export class AuthModule {}
