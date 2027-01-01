import { Body, Controller, HttpCode, HttpStatus, Post } from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { AuthService } from './auth.service.js';
import { AuthTokensResponse, RefreshedTokensResponse } from './dto/auth-tokens.response.js';
import { LoginDto } from './dto/login.dto.js';
import { RefreshTokenDto } from './dto/refresh-token.dto.js';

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

  @Post('refresh')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Swap a refresh token for a new access token and a new refresh token',
    description:
      'Every refresh replaces the refresh token. Sending an old one again after 30 seconds signs the session out.',
  })
  @ApiOkResponse({ type: RefreshedTokensResponse })
  @ApiUnauthorizedResponse({
    description: 'Unknown token, or the session was signed out, expired or reused',
  })
  refresh(@Body() body: RefreshTokenDto): Promise<RefreshedTokensResponse> {
    return this.auth.refresh(body.refreshToken);
  }
}
