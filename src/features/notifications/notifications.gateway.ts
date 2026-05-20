import { Injectable, Logger, MessageEvent } from '@nestjs/common';
import { Subject } from 'rxjs';
import { NotificationResponseDto } from './dto/notification-response.dto';

/**
 * In-memory map quản lý các SSE connection đang mở.
 *
 * Map<userId, Set<Subject>> — 1 user có thể có nhiều tab → nhiều Subject.
 * Khi SSE controller mở connection → addClient. Khi observable terminate
 * (qua finalize) → removeClient.
 *
 * Lưu ý: state này in-memory per-node. Multi-node cần Redis Pub/Sub —
 */
@Injectable()
export class NotificationsGateway {
  private readonly logger = new Logger(NotificationsGateway.name);
  private readonly clients = new Map<number, Set<Subject<MessageEvent>>>();

  addClient(userId: number, subject: Subject<MessageEvent>): void {
    if (!this.clients.has(userId)) {
      this.clients.set(userId, new Set());
    }
    this.clients.get(userId)!.add(subject);
    this.logger.debug(
      `addClient user=${userId} totalUsers=${this.clients.size} userTabs=${this.clients.get(userId)!.size}`,
    );
  }

  removeClient(userId: number, subject: Subject<MessageEvent>): void {
    const set = this.clients.get(userId);
    if (!set) return;
    set.delete(subject);
    if (set.size === 0) {
      this.clients.delete(userId);
    }
    this.logger.debug(
      `removeClient user=${userId} totalUsers=${this.clients.size} userTabs=${set.size}`,
    );
  }

  pushToUser(userId: number, noti: NotificationResponseDto): void {
    const set = this.clients.get(userId);
    if (!set) return;
    set.forEach((subject) => subject.next({ data: noti } as MessageEvent));
  }

  pushBroadcast(noti: NotificationResponseDto): void {
    this.clients.forEach((set) => {
      set.forEach((subject) => subject.next({ data: noti } as MessageEvent));
    });
  }

  /** Số connection đang mở (gồm mọi tab của mọi user) — debug only. */
  totalConnections(): number {
    let total = 0;
    this.clients.forEach((set) => (total += set.size));
    return total;
  }
}
