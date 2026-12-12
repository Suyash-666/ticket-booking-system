import { Body, Controller, Post } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { AuthService } from './auth.service';
import { LoginDto, RegisterDto } from './dto';

@ApiTags('Authentication')
@Controller('api/auth')
export class AuthController {
  constructor(private readonly auth: AuthService) {}
  @Post('register') @ApiOperation({ summary: 'Register a customer account' }) register(@Body() dto: RegisterDto) { return this.auth.register(dto); }
  @Post('login') @ApiOperation({ summary: 'Log in and receive a JWT' }) login(@Body() dto: LoginDto) { return this.auth.login(dto); }
}
