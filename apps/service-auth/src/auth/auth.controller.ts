import { Body, Controller, Get, HttpCode, HttpStatus, Post } from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiNoContentResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { UserId } from '../common/decorators/user-id.decorator.js';
import { AuthService } from './auth.service.js';
import { AuthTokensResponse, RefreshedTokensResponse } from './dto/auth-tokens.response.js';
import { LoginDto } from './dto/login.dto.js';
import { RefreshTokenDto } from './dto/refresh-token.dto.js';
import { UserProfileResponse } from './dto/user-profile.response.js';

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

  @Post('logout')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({
    summary: 'Sign out this device',
    description: 'Revokes the session of the given refresh token. Other devices stay signed in.',
  })
  @ApiNoContentResponse({ description: 'Signed out, also when the session was already gone' })
  logout(@UserId() userId: string, @Body() body: RefreshTokenDto): Promise<void> {
    return this.auth.logout(userId, body.refreshToken);
  }

  @Get('me')
  @ApiOperation({ summary: 'The signed-in user with their role and permissions' })
  @ApiOkResponse({ type: UserProfileResponse })
  @ApiUnauthorizedResponse({ description: 'The account was removed or deactivated' })
  me(@UserId() userId: string): Promise<UserProfileResponse> {
    return this.auth.me(userId);
  }
}
