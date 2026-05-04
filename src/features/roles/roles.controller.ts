import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  NotFoundException,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiHeader, ApiOperation, ApiTags } from '@nestjs/swagger';
import { AdminSessionAuthGuard } from '@/shared/guards/admin-session-auth.guard';
import { PermissionGuard } from '@/shared/guards/permission.guard';
import { ResponseMessage } from '@/shared/decorators/customize';
import { PaginationDto } from '@/shared/dto/pagination.dto';
import { RolesService } from './roles.service';
import { CreateRoleDto } from './dto/create-role.dto';
import { UpdateRoleDto } from './dto/update-role.dto';
import { AssignPermissionsDto } from './dto/assign-permissions.dto';

@ApiTags('Roles')
@ApiHeader({
  name: 'x-auth-signature',
  description: 'Session ID',
  required: true,
})
@UseGuards(AdminSessionAuthGuard, PermissionGuard)
@Controller('roles')
export class RolesController {
  constructor(private readonly rolesService: RolesService) {}

  @ApiOperation({ summary: 'Create role' })
  @ResponseMessage('Role created successfully')
  @Post()
  create(@Body() dto: CreateRoleDto) {
    return this.rolesService.create(dto);
  }

  @ApiOperation({ summary: 'Get all roles' })
  @ResponseMessage('Roles retrieved successfully')
  @Get()
  findAll(@Query() query: PaginationDto) {
    return this.rolesService.findAll(
      {},
      { skip: query.skip, take: query.limit },
    );
  }

  @ApiOperation({ summary: 'Get role by ID with permissions' })
  @ResponseMessage('Role retrieved successfully')
  @Get(':id')
  async findOne(@Param('id', ParseIntPipe) id: number) {
    const role = await this.rolesService.findByIdWithPermissions(id);
    if (!role) throw new NotFoundException(`Role #${id} not found`);
    return role;
  }

  @ApiOperation({ summary: 'Update role' })
  @ResponseMessage('Role updated successfully')
  @Patch(':id')
  update(@Param('id', ParseIntPipe) id: number, @Body() dto: UpdateRoleDto) {
    return this.rolesService.update(id, dto);
  }

  @ApiOperation({ summary: 'Delete role (soft)' })
  @ResponseMessage('Role deleted successfully')
  @HttpCode(HttpStatus.OK)
  @Delete(':id')
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.rolesService.remove(id);
  }

  @ApiOperation({
    summary: 'Assign permissions to role (replaces all existing)',
  })
  @ResponseMessage('Permissions assigned successfully')
  @HttpCode(HttpStatus.OK)
  @Patch(':id/permissions')
  assignPermissions(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: AssignPermissionsDto,
  ) {
    return this.rolesService.assignPermissions(id, dto.permissionIds);
  }
}
