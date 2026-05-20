import { Controller, MessageEvent, Sse, UseGuards } from '@nestjs/common';
import { ApiHeader, ApiOperation, ApiTags } from '@nestjs/swagger';
import { interval, merge, Observable, Subject } from 'rxjs';
import { finalize, map } from 'rxjs/operators';
import { CurrentUser } from '@/shared/decorators/current-user.decorator';
import { UserSessionAuthGuard } from '@/shared/guards/user-session-auth.guard';
import { NotificationsGateway } from './notifications.gateway';

const HEARTBEAT_INTERVAL_MS = 30_000;

/**
 * SSE endpoint riêng để Swagger tách rõ và tránh interceptor format response.
 *
 * Cleanup pattern: RxJS finalize fire khi observable terminate (cả client
 * disconnect lẫn unsubscribe). KHÔNG dùng req.on('close') vì @Sse decorator
 * wrap qua pipeline khác — finalize đáng tin hơn.
 *
 * Heartbeat: gửi object { type: 'heartbeat' } qua subject — FE check theo
 * data.type để skip. KHÔNG dùng prefix ':' vì @Sse tự wrap mọi next() thành
 * 'data: <JSON>\n\n', không phải SSE comment thật.
 */
@ApiTags('Notifications')
@Controller('notifications')
export class NotificationsSseController {
  constructor(private readonly gateway: NotificationsGateway) {}

  @ApiOperation({
    summary: 'SSE stream nhận noti real-time (giữ connection mở)',
    description:
      'FE dùng @microsoft/fetch-event-source vì EventSource native không gửi được x-auth-signature header.',
  })
  @ApiHeader({
    name: 'x-auth-signature',
    description: 'Session ID (user_xxx)',
    required: true,
  })
  @UseGuards(UserSessionAuthGuard)
  @Sse('stream')
  stream(@CurrentUser() user: { id: number }): Observable<MessageEvent> {
    const subject = new Subject<MessageEvent>();
    this.gateway.addClient(user.id, subject);

    const heartbeat$ = interval(HEARTBEAT_INTERVAL_MS).pipe(
      map(() => ({ data: { type: 'heartbeat' } }) as MessageEvent),
    );

    return merge(subject.asObservable(), heartbeat$).pipe(
      finalize(() => {
        this.gateway.removeClient(user.id, subject);
        subject.complete();
      }),
    );
  }
}
