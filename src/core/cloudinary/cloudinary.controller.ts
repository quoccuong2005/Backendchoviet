import {
  BadRequestException,
  Controller,
  Post,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import {
  ApiConsumes,
  ApiHeader,
  ApiOperation,
  ApiTags,
  ApiBody,
} from '@nestjs/swagger';
import { ResponseMessage } from '@/shared/decorators/customize';
import { AdminSessionAuthGuard } from '@/shared/guards/admin-session-auth.guard';
import { UserSessionAuthGuard } from '@/shared/guards/user-session-auth.guard';
import { CloudinaryService } from './cloudinary.service';
import { SessionAuthGuard } from '@/shared/guards/session-auth.guard';

@ApiTags('Upload')
@Controller('upload')
export class CloudinaryController {
  constructor(private readonly cloudinaryService: CloudinaryService) {}

  @ApiOperation({ summary: 'Upload an image and get URL (Admin)' })
  @ApiHeader({
    name: 'x-auth-signature',
    description: 'Session ID',
    required: true,
  })
  @ResponseMessage('Image uploaded successfully')
  // @UseGuards(UserSessionAuthGuard)
  // @UseGuards(AdminSessionAuthGuard)
  @UseGuards(SessionAuthGuard)
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        file: {
          type: 'string',
          format: 'binary',
          description: 'Image file to upload',
        },
      },
    },
  })
  @UseInterceptors(FileInterceptor('file'))
  @Post('image')
  async uploadImage(@UploadedFile() file?: Express.Multer.File) {
    if (!file) {
      throw new BadRequestException('Image file must be provided');
    }
    try {
      const uploadResult = await this.cloudinaryService.uploadImage(file);
      return {
        url: uploadResult.secure_url,
        public_id: uploadResult.public_id,
        format: uploadResult.format,
      };
    } catch (error) {
      console.error('CLOUDINARY UPLOAD ERROR:', error);
      throw error;
    }
  }
}
