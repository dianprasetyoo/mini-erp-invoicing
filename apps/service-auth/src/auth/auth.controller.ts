import { Body, Controller, HttpCode, HttpStatus, Post } from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { AuthService } from './auth.service.js';
import { AuthTokensResponse } from './dto/auth-tokens.response.js';
import { LoginDto } from './dto/login.dto.js';

@ApiTags('Auth')
@Controller('auth')
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Post('login')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Sign in with email and password' })
  @ApiOkResponse({ type: AuthTokensResponse })
  @ApiBadRequestResponse({ description: 'Email or password missing or malformed' })
  @ApiUnauthorizedResponse({ description: 'Wrong email or password, or the user is inactive' })
  login(@Body() body: LoginDto): Promise<AuthTokensResponse> {
    return this.auth.login(body);
  }
}
