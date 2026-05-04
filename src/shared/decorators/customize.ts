import { SetMetadata } from '@nestjs/common';

export const RESPONESE_MESSAGE = 'response_message';
export const ResponseMessage = (message: string) =>
  SetMetadata(RESPONESE_MESSAGE, message);
