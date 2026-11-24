import {
  Controller,
  Post,
  Get,
  Body,
  HttpCode,
  HttpStatus,
  UsePipes,
  ValidationPipe,
  UnauthorizedException,
  Request,
  Inject,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth } from '@nestjs/swagger';
import { LoginRequestDto, LoginResponseDto, MeResponseDto } from '../dto/auth.dto';
import { LoginUseCase, InvalidCredentialsError } from '@/application/use-cases/auth/login.use-case';
import {
  UserRepositoryPort,
  USER_REPOSITORY_PORT,
} from '@/application/ports/outbound/user.repository.port';
import { Public } from '../guards/public.decorator';
import { AuthenticatedUser } from '../../security/jwt.strategy';

@ApiTags('Auth')
@Controller('api/v1/auth')
export class AuthController {
  constructor(
    private readonly loginUseCase: LoginUseCase,
    private readonly jwtService: JwtService,
    @Inject(USER_REPOSITORY_PORT) private readonly userRepo: UserRepositoryPort,
  ) {}

  @Public()
  @Post('login')
  @HttpCode(HttpStatus.OK)
  @UsePipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }))
  @ApiOperation({ summary: 'Login with email and password' })
  @ApiResponse({ status: 200, description: 'Login successful', type: LoginResponseDto })
  @ApiResponse({ status: 401, description: 'Invalid credentials' })
  async login(@Body() dto: LoginRequestDto): Promise<LoginResponseDto> {
    try {
      const result = await this.loginUseCase.execute({
        email: dto.email,
        password: dto.password,
      });

      const expiresIn = parseInt(process.env.JWT_EXPIRATION || '3600', 10);

      const payload = {
        sub: result.userId,
        email: result.email,
        role: result.role,
        merchantIds: result.merchantIds,
      };

      const token = this.jwtService.sign(payload);

      return LoginResponseDto.from(token, expiresIn, {
        id: result.userId,
        email: result.email,
        role: result.role,
        merchantIds: result.merchantIds,
        merchants: result.merchants,
      });
    } catch (err) {
      if (err instanceof InvalidCredentialsError) {
        throw new UnauthorizedException('Invalid email or password');
      }
      throw err;
    }
  }

  @Get('me')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get current authenticated user' })
  @ApiResponse({ status: 200, description: 'Current user info', type: MeResponseDto })
  @ApiResponse({ status: 401, description: 'Not authenticated' })
  async me(@Request() req: { user: AuthenticatedUser }): Promise<MeResponseDto> {
    const userWithMerchants = await this.userRepo.findById(req.user.userId);
    const merchants = userWithMerchants?.merchants ?? [];
    return MeResponseDto.from({ ...req.user, merchants });
  }
}
