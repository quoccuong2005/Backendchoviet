import {
  Body,
  Controller,
  Get,
  Headers,
  HttpCode,
  HttpStatus,
  Post,
  UseGuards,
} from '@nestjs/common';
import { ApiHeader, ApiOperation, ApiTags } from '@nestjs/swagger';
import { SessionAuthGuard } from '@/shared/guards/session-auth.guard';
import { CurrentUser } from '@/shared/decorators/current-user.decorator';
import { Public } from '@/shared/decorators/public.decorator';
import { ResponseMessage } from '@/shared/decorators/customize';
import { AuthService } from './auth.service';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';

@ApiTags('Auth')
@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  // @Public(): từ @shared/decorators — báo cho SessionAuthGuard bỏ qua xác thực
  // @ApiOperation: từ @nestjs/swagger — thêm mô tả vào Swagger docs
  // @Body(): từ @nestjs/common — parse request body → DTO, apply class-validator
  // @ResponseMessage: từ @shared/decorators — thêm message vào API response
  @ApiOperation({ summary: 'Register a new user account' })
  @ResponseMessage('User registered successfully')
  @Public()
  @Post('register')
  register(@Body() dto: RegisterDto) {
    return this.authService.register(dto);
  }

  // @HttpCode(200): mặc định POST trả 201, override về 200 cho login
  @ApiOperation({ summary: 'Login with email/username and password' })
  @ResponseMessage('Login successful')
  @Public()
  @HttpCode(HttpStatus.OK)
  @Post('login')
  login(@Body() dto: LoginDto) {
    return this.authService.login(dto);
  }

  // Decorator giải thích:
  // @ApiOperation: từ @nestjs/swagger — mô tả endpoint trong Swagger docs (summary + description)
  // @ApiHeader: từ @nestjs/swagger — thêm header vào Swagger docs, đánh dấu bắt buộc/tùy chọn
  // @UseGuards(SessionAuthGuard): áp dụng Guard để bảo vệ route — SessionAuthGuard sẽ check x-auth-signature
  // @HttpCode(HttpStatus.OK): override HTTP status code — mặc định POST trả 201, đây trả 200
  // @Headers('x-auth-signature'): từ @nestjs/common — inject giá trị header vào tham số hàm
  @ApiOperation({ summary: 'Logout and invalidate current session' })
  @ResponseMessage('Logged out successfully')
  @ApiHeader({
    name: 'x-auth-signature',
    description: 'Session ID',
    required: true,
  })
  @UseGuards(SessionAuthGuard)
  @HttpCode(HttpStatus.OK)
  @Post('logout')
  logout(@Headers('x-auth-signature') sessionId: string) {
    return this.authService.logout(sessionId);
  }

  // @CurrentUser(): custom decorator — đọc req.user được gắn bởi SessionAuthGuard
  @ApiOperation({ summary: 'Get current authenticated user' })
  @ResponseMessage('User retrieved successfully')
  @ApiHeader({
    name: 'x-auth-signature',
    description: 'Session ID',
    required: true,
  })
  @UseGuards(SessionAuthGuard)
  @Get('me')
  me(@CurrentUser() user: Record<string, unknown>) {
    return user;
  }
}
