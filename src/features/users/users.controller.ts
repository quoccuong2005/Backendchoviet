import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseIntPipe,
  Patch,
  UseGuards,
} from '@nestjs/common';
import { ApiHeader, ApiOperation, ApiTags } from '@nestjs/swagger';
import { SessionAuthGuard } from '@/shared/guards/session-auth.guard';
import { CurrentUser } from '@/shared/decorators/current-user.decorator';
import { ResponseMessage } from '@/shared/decorators/customize';
import { UsersService } from './users.service';
import { UpdateUserDto } from './dto/update-user.dto';
import { ChangePasswordDto } from './dto/change-password.dto';

// @ApiTags: từ @nestjs/swagger — nhóm endpoints vào tab trong Swagger docs
// @ApiHeader: từ @nestjs/swagger — thêm header bắt buộc vào tất cả endpoints trong controller
// @UseGuards: áp dụng SessionAuthGuard cho tất cả routes
// @Controller: định nghĩa base path
@ApiTags('Users')
@ApiHeader({
  name: 'x-auth-signature',
  description: 'Session ID',
  required: true,
})
@UseGuards(SessionAuthGuard)
@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @ApiOperation({ summary: 'Get current user profile' })
  @ResponseMessage('Profile retrieved successfully')
  @Get('me')
  getMyProfile(@CurrentUser() user: { id: number }) {
    return this.usersService.getProfile(user.id);
  }

  // @Param('id', ParseIntPipe): từ @nestjs/common
  //   - @Param('id'): extract route parameter ':id' từ URL
  //   - ParseIntPipe: pipe tự động convert string → number, throw 400 nếu không parse được
  @ApiOperation({ summary: 'Get user by ID' })
  @ResponseMessage('User retrieved successfully')
  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.usersService.getProfile(id);
  }

  @ApiOperation({ summary: 'Update current user profile' })
  @ResponseMessage('Profile updated successfully')
  @Patch('me')
  updateMyProfile(
    @CurrentUser() user: { id: number },
    @Body() dto: UpdateUserDto,
  ) {
    return this.usersService.updateProfile(user.id, dto);
  }

  @ApiOperation({ summary: 'Change current user password' })
  @ResponseMessage('Password changed successfully')
  @HttpCode(HttpStatus.OK)
  @Patch('me/password')
  changePassword(
    @CurrentUser() user: { id: number },
    @Body() dto: ChangePasswordDto,
  ) {
    return this.usersService.changePassword(
      user.id,
      dto.current_password,
      dto.new_password,
    );
  }
}
