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
import { UserSessionAuthGuard } from '@/shared/guards/user-session-auth.guard';
import { AdminSessionAuthGuard } from '@/shared/guards/admin-session-auth.guard';
import { CurrentUser } from '@/shared/decorators/current-user.decorator';
import { Public } from '@/shared/decorators/public.decorator';
import { ResponseMessage } from '@/shared/decorators/customize';
import { AuthService } from './auth.service';
import { RegisterDto } from './dto/register.dto';
import { RegisterAdminDto } from './dto/register-admin.dto';
import { LoginDto } from './dto/login.dto';
import { AdminLoginDto } from './dto/admin-login.dto';
import { VerifyOtpDto } from './dto/verify-otp.dto';

@ApiTags('Auth')
@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  // @Public(): từ @shared/decorators — báo cho SessionAuthGuard bỏ qua xác thực
  // @ApiOperation: từ @nestjs/swagger — thêm mô tả vào Swagger docs
  // @Body(): từ @nestjs/common — parse request body → DTO, apply class-validator
  // @ResponseMessage: từ @shared/decorators — thêm message vào API response
  @ApiOperation({ summary: 'Register a new user account' })
  @ResponseMessage('OTP sent to email')
  @Public()
  @Post('register')
  register(@Body() dto: RegisterDto) {
    return this.authService.register(dto);
  }

  @ApiOperation({ summary: 'Verify email OTP and activate account' })
  @ResponseMessage('OTP verified successfully')
  @Public()
  @HttpCode(HttpStatus.OK)
  @Post('verify-otp')
  verifyOtp(@Body() dto: VerifyOtpDto) {
    return this.authService.verifyOtp(dto);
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

  @ApiOperation({ summary: 'Register a new admin account' })
  @ResponseMessage('Admin registered successfully')
  @Public()
  @Post('admin/register')
  registerAdmin(@Body() dto: RegisterAdminDto) {
    return this.authService.registerAdmin(dto);
  }

  @ApiOperation({ summary: 'Admin login with email/username and password' })
  @ResponseMessage('Admin login successful')
  @Public()
  @HttpCode(HttpStatus.OK)
  @Post('admin/login')
  loginAdmin(@Body() dto: AdminLoginDto) {
    return this.authService.loginAdmin(dto);
  }

  @ApiOperation({ summary: 'Get current authenticated admin' })
  @ResponseMessage('Admin retrieved successfully')
  @ApiHeader({
    name: 'x-auth-signature',
    description: 'Admin session ID (admin_xxx)',
    required: true,
  })
  @UseGuards(AdminSessionAuthGuard)
  @Get('admin/me')
  adminMe(@CurrentUser() admin: Record<string, any>) {
    // Flatten role.permissions ra top-level để FE đọc trực tiếp user.permissions
    const permissions = admin?.role?.permissions ?? [];
    return { ...admin, permissions };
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
  @UseGuards(UserSessionAuthGuard)
  @Get('me')
  me(@CurrentUser() user: Record<string, unknown>) {
    return user;
  }
}
