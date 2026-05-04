import { Injectable, OnModuleInit } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { initSeed } from './init-seed';

@Injectable()
export class SeederService implements OnModuleInit {
  constructor(private readonly dataSource: DataSource) {}

  async onModuleInit() {
    if (process.env.NODE_ENV !== 'production') {
      try {
        // Check if permissions table has data
        const permissionCount = await this.dataSource.query(
          'SELECT COUNT(*) as count FROM permissions',
        );

        if (permissionCount[0].count === 0) {
          console.log('\n🌱 Database is empty, running seed...');
          await initSeed(this.dataSource);
        } else {
          console.log(
            '✅ Database already seeded, skipping seed initialization',
          );
        }
      } catch (error) {
        console.error('❌ Seed initialization failed:', error);
        // If tables don't exist yet, will fail gracefully
      }
    }
  }
}
