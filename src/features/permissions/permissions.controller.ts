import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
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
import { PermissionsService } from './permissions.service';
import { CreatePermissionDto } from './dto/create-permission.dto';
import { UpdatePermissionDto } from './dto/update-permission.dto';

@ApiTags('Permissions')
@ApiHeader({
  name: 'x-auth-signature',
  description: 'Session ID',
  required: true,
})
@UseGuards(AdminSessionAuthGuard, PermissionGuard)
@Controller('permissions')
export class PermissionsController {
  constructor(private readonly permissionsService: PermissionsService) {}

  @ApiOperation({ summary: 'Create permission' })
  @ResponseMessage('Permission created successfully')
  @Post()
  create(@Body() dto: CreatePermissionDto) {
    return this.permissionsService.create(dto);
  }

  @ApiOperation({ summary: 'Get all permissions' })
  @ResponseMessage('Permissions retrieved successfully')
  @Get()
  findAll(@Query() query: PaginationDto) {
    return this.permissionsService.findAll(
      {},
      { skip: query.skip, take: query.limit },
    );
  }

  @ApiOperation({ summary: 'Get permission by ID' })
  @ResponseMessage('Permission retrieved successfully')
  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.permissionsService.findOne(id);
  }

  @ApiOperation({ summary: 'Update permission' })
  @ResponseMessage('Permission updated successfully')
  @Patch(':id')
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdatePermissionDto,
  ) {
    return this.permissionsService.update(id, dto);
  }

  @ApiOperation({ summary: 'Delete permission (soft)' })
  @ResponseMessage('Permission deleted successfully')
  @HttpCode(HttpStatus.OK)
  @Delete(':id')
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.permissionsService.remove(id);
  }
}
