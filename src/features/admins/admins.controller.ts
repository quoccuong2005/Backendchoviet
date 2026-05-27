import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  NotFoundException,
  Param,
  ParseIntPipe,
  Patch,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiHeader, ApiOperation, ApiTags } from '@nestjs/swagger';
import { AdminSessionAuthGuard } from '@/shared/guards/admin-session-auth.guard';
import { PermissionGuard } from '@/shared/guards/permission.guard';
import { ResponseMessage } from '@/shared/decorators/customize';
import { CurrentUser } from '@/shared/decorators/current-user.decorator';
import { AdminsService } from './admins.service';
import { FindAdminsDto } from './dto/find-admins.dto';
import { UpdateAdminRoleDto } from './dto/update-admin-role.dto';

@ApiTags('Admins')
@ApiHeader({
  name: 'x-auth-signature',
  description: 'Session ID',
  required: true,
})
@UseGuards(AdminSessionAuthGuard, PermissionGuard)
@Controller('admins')
export class AdminsController {
  constructor(private readonly adminsService: AdminsService) {}

  @ApiOperation({
    summary: 'List admins (optional filter by role_id / search)',
  })
  @ResponseMessage('Admins retrieved successfully')
  @Get()
  findAll(@Query() query: FindAdminsDto) {
    return this.adminsService.listAdmins(query);
  }

  @ApiOperation({ summary: 'Get admin detail with role + permissions' })
  @ResponseMessage('Admin retrieved successfully')
  @Get(':id')
  async findOne(@Param('id', ParseIntPipe) id: number) {
    const admin = await this.adminsService.findByIdWithRole(id);
    if (!admin) throw new NotFoundException(`Admin #${id} not found`);
    return admin;
  }

  @ApiOperation({
    summary: 'Assign / unassign role for admin (null = remove role)',
  })
  @ResponseMessage('Admin role updated successfully')
  @HttpCode(HttpStatus.OK)
  @Patch(':id/role')
  assignRole(
    @CurrentUser() actor: { id: number },
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateAdminRoleDto,
  ) {
    return this.adminsService.assignRole(actor.id, id, dto.role_id);
  }
}
