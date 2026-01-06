import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { API_BASE } from '../services/auth.service';

interface AuditRecord {
  timestamp: string;
  userId: string;
  role?: string;
  orgId?: string;
  action: string;
  method: string;
  path: string;
  status: number;
  durationMs: number;
}

@Component({
  standalone: true,
  selector: 'app-audit-log',
  imports: [CommonModule],
  template: `
    <section class="space-y-4">
      <div class="flex items-center justify-between">
        <div>
          <h1 class="text-2xl font-semibold text-slate-900">Audit Log</h1>
          <p class="text-sm text-slate-600">Owner/Admin only. Pulled from server-side audit file.</p>
        </div>
        <button
          class="rounded bg-slate-900 px-4 py-2 text-white hover:bg-slate-800"
          type="button"
          (click)="load()"
        >
          Refresh
        </button>
      </div>
      <div class="overflow-hidden rounded-xl border bg-white shadow">
        <table class="min-w-full divide-y divide-slate-200 text-sm">
          <thead class="bg-slate-50 text-left text-xs uppercase tracking-wide text-slate-600">
            <tr>
              <th class="px-4 py-3">Time</th>
              <th class="px-4 py-3">User</th>
              <th class="px-4 py-3">Action</th>
              <th class="px-4 py-3">Path</th>
              <th class="px-4 py-3">Status</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-100">
            <tr *ngFor="let row of records">
              <td class="px-4 py-3 font-mono text-xs text-slate-700">
                {{ row.timestamp | date: 'short' }}
              </td>
              <td class="px-4 py-3 text-slate-700">
                {{ row.userId }} ({{ row.role || 'n/a' }})
                <div class="text-xs text-slate-500">Org: {{ row.orgId || 'n/a' }}</div>
              </td>
              <td class="px-4 py-3 text-slate-700">{{ row.action }}</td>
              <td class="px-4 py-3 text-slate-700">{{ row.method }} {{ row.path }}</td>
              <td class="px-4 py-3 text-slate-700">{{ row.status }} ({{ row.durationMs }}ms)</td>
            </tr>
            <tr *ngIf="records.length === 0">
              <td class="px-4 py-4 text-center text-slate-500" colspan="5">No audit entries yet.</td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>
  `,
})
export class AuditLogComponent {
  records: AuditRecord[] = [];

  constructor(private readonly http: HttpClient) {
    this.load();
  }

  load() {
    this.http.get<AuditRecord[]>(`${API_BASE}/audit-log`).subscribe({
      next: (data) => (this.records = data),
      error: (err) => {
        this.records = [];
        console.error('Failed to load audit log', err);
      },
    });
  }
}



