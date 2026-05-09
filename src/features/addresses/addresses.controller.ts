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
  UseGuards,
} from '@nestjs/common';
import { ApiHeader, ApiOperation, ApiTags } from '@nestjs/swagger';
import { SessionAuthGuard } from '@/shared/guards/session-auth.guard';
import { CurrentUser } from '@/shared/decorators/current-user.decorator';
import { ResponseMessage } from '@/shared/decorators/customize';
import { AddressesService } from './addresses.service';
import { CreateAddressDto } from './dto/create-address.dto';
import { UpdateAddressDto } from './dto/update-address.dto';

@ApiTags('Addresses')
@ApiHeader({
  name: 'x-auth-signature',
  description: 'Session ID',
  required: true,
})
@UseGuards(SessionAuthGuard)
@Controller('users/me/addresses')
export class AddressesController {
  constructor(private readonly addressesService: AddressesService) {}

  @ApiOperation({ summary: 'Get all addresses of current user' })
  @ResponseMessage('Addresses retrieved successfully')
  @Get()
  getMyAddresses(@CurrentUser() user: { id: number }) {
    return this.addressesService.getMyAddresses(user.id);
  }

  @ApiOperation({ summary: 'Create a new address' })
  @ResponseMessage('Address created successfully')
  @Post()
  createAddress(
    @CurrentUser() user: { id: number },
    @Body() dto: CreateAddressDto,
  ) {
    return this.addressesService.createAddress(user.id, dto);
  }

  @ApiOperation({ summary: 'Update an address' })
  @ResponseMessage('Address updated successfully')
  @Patch(':id')
  updateAddress(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() user: { id: number },
    @Body() dto: UpdateAddressDto,
  ) {
    return this.addressesService.updateAddress(id, user.id, dto);
  }

  @ApiOperation({ summary: 'Delete an address' })
  @ResponseMessage('Address deleted successfully')
  @HttpCode(HttpStatus.NO_CONTENT)
  @Delete(':id')
  deleteAddress(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() user: { id: number },
  ) {
    return this.addressesService.deleteAddress(id, user.id);
  }
}
