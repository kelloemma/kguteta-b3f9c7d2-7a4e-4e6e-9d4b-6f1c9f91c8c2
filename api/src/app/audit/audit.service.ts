import { Injectable } from '@nestjs/common';
import * as fs from 'fs';
import * as path from 'path';
import { RoleName } from '@stm/data';

export interface AuditRecord {
  timestamp: string;
  userId: string;
  role?: RoleName;
  orgId?: string;
  action: string;
  method: string;
  path: string;
  status: number;
  durationMs: number;
}

@Injectable()
export class AuditService {
  private readonly logPath = path.join(process.cwd(), 'logs', 'audit.log');

  async log(record: Omit<AuditRecord, 'timestamp'>) {
    const entry: AuditRecord = { ...record, timestamp: new Date().toISOString() };
    await fs.promises.mkdir(path.dirname(this.logPath), { recursive: true });
    const serialized = JSON.stringify(entry);
    await fs.promises.appendFile(this.logPath, serialized + '\n', 'utf-8');
    // Also output to console for quick inspection
    // eslint-disable-next-line no-console
    console.log(`[AUDIT] ${serialized}`);
  }

  async readLog(): Promise<AuditRecord[]> {
    try {
      const contents = await fs.promises.readFile(this.logPath, 'utf-8');
      return contents
        .split('\n')
        .filter(Boolean)
        .map((line) => JSON.parse(line) as AuditRecord);
    } catch (err: any) {
      if (err.code === 'ENOENT') {
        return [];
      }
      throw err;
    }
  }
}



