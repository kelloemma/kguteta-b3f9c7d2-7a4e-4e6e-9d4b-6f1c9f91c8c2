import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { CdkDragDrop, DragDropModule } from '@angular/cdk/drag-drop';
import { BehaviorSubject, combineLatest, map, Observable, tap } from 'rxjs';
import { CreateTaskDto, TaskStatus, UpdateTaskDto } from '@stm/data';
import { TaskModel, TaskService } from '../services/task.service';
import { AuthService } from '../services/auth.service';

interface StatusLane {
  key: TaskStatus;
  label: string;
}

@Component({
  standalone: true,
  selector: 'app-task-board',
  imports: [CommonModule, FormsModule, ReactiveFormsModule, DragDropModule],
  template: `
    <section class="space-y-6">
      <div class="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 class="text-2xl font-semibold text-slate-900">Tasks</h1>
          <p class="text-sm text-slate-600">
            Drag tasks between lanes or update details. Role-based access enforced by the API.
          </p>
        </div>
        <div class="flex items-center gap-3 text-sm text-slate-600" *ngIf="auth.user$ | async as user">
          <span class="rounded bg-slate-100 px-3 py-1">Org: {{ user.organizationId }}</span>
          <span class="rounded bg-slate-100 px-3 py-1">Role: {{ user.role }}</span>
        </div>
      </div>

      <div class="grid gap-4 md:grid-cols-3">
        <div class="rounded-xl bg-white p-4 shadow">
          <h2 class="mb-3 text-lg font-semibold">
            {{ editingId ? 'Edit Task' : 'Create Task' }}
          </h2>
          <form class="space-y-3" [formGroup]="form" (ngSubmit)="save()">
            <div>
              <label class="text-sm font-medium text-slate-700">Title</label>
              <input
                type="text"
                class="mt-1 w-full rounded border px-3 py-2 text-sm focus:border-slate-500 focus:outline-none"
                formControlName="title"
                placeholder="Task title"
              />
            </div>
            <div>
              <label class="text-sm font-medium text-slate-700">Description</label>
              <textarea
                rows="3"
                class="mt-1 w-full rounded border px-3 py-2 text-sm focus:border-slate-500 focus:outline-none"
                formControlName="description"
                placeholder="Details"
              ></textarea>
            </div>
            <div class="flex gap-3">
              <div class="flex-1">
                <label class="text-sm font-medium text-slate-700">Category</label>
                <input
                  type="text"
                  class="mt-1 w-full rounded border px-3 py-2 text-sm focus:border-slate-500 focus:outline-none"
                  formControlName="category"
                  placeholder="Work / Personal"
                />
              </div>
              <div>
                <label class="text-sm font-medium text-slate-700">Status</label>
                <select
                  class="mt-1 w-full rounded border px-3 py-2 text-sm focus:border-slate-500 focus:outline-none"
                  formControlName="status"
                >
                  <option [ngValue]="TaskStatus.Todo">To Do</option>
                  <option [ngValue]="TaskStatus.InProgress">In Progress</option>
                  <option [ngValue]="TaskStatus.Done">Done</option>
                </select>
              </div>
            </div>
            <div class="flex items-center gap-3">
              <button
                class="flex-1 rounded bg-slate-900 px-4 py-2 text-white hover:bg-slate-800 disabled:opacity-50"
                type="submit"
                [disabled]="form.invalid || saving"
              >
                {{ saving ? 'Saving...' : editingId ? 'Update' : 'Create' }}
              </button>
              <button
                *ngIf="editingId"
                class="rounded px-3 py-2 text-slate-600 hover:text-slate-900"
                type="button"
                (click)="resetForm()"
              >
                Cancel
              </button>
            </div>
            <p *ngIf="error" class="text-sm text-red-600">{{ error }}</p>
          </form>
        </div>

        <div class="md:col-span-2">
          <div class="mb-4 flex flex-wrap items-center gap-3">
            <input
              type="search"
              placeholder="Search"
              class="w-64 rounded border px-3 py-2 text-sm focus:border-slate-500 focus:outline-none"
              [(ngModel)]="search"
              (ngModelChange)="onFilterChange()"
              [ngModelOptions]="{ standalone: true }"
            />
            <input
              type="text"
              placeholder="Filter by category"
              class="w-48 rounded border px-3 py-2 text-sm focus:border-slate-500 focus:outline-none"
              [(ngModel)]="categoryFilter"
              (ngModelChange)="onFilterChange()"
              [ngModelOptions]="{ standalone: true }"
            />
            <button class="text-sm text-slate-600 underline" type="button" (click)="clearFilters()">
              Clear filters
            </button>
          </div>
          <div class="grid gap-4 md:grid-cols-3">
            <div
              *ngFor="let lane of lanes$ | async"
              class="rounded-xl bg-white p-3 shadow"
              cdkDropList
              [cdkDropListData]="lane.tasks"
              (cdkDropListDropped)="dropped($event, lane.key)"
            >
              <div class="flex items-center justify-between border-b pb-2">
                <h3 class="text-lg font-semibold">{{ lane.label }}</h3>
                <span class="text-xs text-slate-500">{{ lane.tasks.length }} tasks</span>
              </div>
              <div class="mt-3 space-y-3">
                <div
                  *ngFor="let task of lane.tasks"
                  class="rounded border border-slate-100 bg-slate-50 p-3 shadow-sm transition hover:shadow"
                  cdkDrag
                  [cdkDragData]="task"
                >
                  <div class="flex items-start justify-between gap-2">
                    <div>
                      <p class="font-semibold text-slate-900">{{ task.title }}</p>
                      <p class="text-sm text-slate-600" *ngIf="task.description">{{ task.description }}</p>
                      <div class="mt-2 flex flex-wrap gap-2 text-xs text-slate-600">
                        <span class="rounded bg-white px-2 py-1 shadow-sm">Category: {{ task.category || '—' }}</span>
                        <span class="rounded bg-white px-2 py-1 shadow-sm">Owner: {{ task.owner?.email || 'n/a' }}</span>
                      </div>
                    </div>
                    <div class="flex flex-col items-end gap-2 text-xs text-slate-500">
                      <button class="text-slate-600 hover:text-slate-900" (click)="edit(task)">Edit</button>
                      <button class="text-red-600 hover:text-red-700" (click)="remove(task.id)">Delete</button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  `,
})
export class TaskBoardComponent implements OnInit {
  TaskStatus = TaskStatus;
  saving = false;
  error = '';
  search = '';
  categoryFilter = '';
  editingId: string | null = null;

  private readonly filters$ = new BehaviorSubject<{ search: string; category: string }>({
    search: '',
    category: '',
  });

  lanes$!: Observable<{ key: TaskStatus; label: string; tasks: TaskModel[] }[]>;
  form!: FormGroup;

  constructor(
    private readonly fb: FormBuilder,
    private readonly taskService: TaskService,
    public readonly auth: AuthService,
  ) {
    this.form = this.fb.nonNullable.group({
      title: ['', Validators.required],
      description: [''],
      category: [''],
      status: [TaskStatus.Todo, Validators.required],
    });

    this.lanes$ = combineLatest([this.taskService.observe(), this.filters$]).pipe(
      map(([tasks, filters]) => this.groupTasks(tasks, filters)),
    );
  }

  ngOnInit(): void {
    this.taskService.load().subscribe();
  }

  save() {
    if (this.form.invalid) return;
    this.saving = true;
    this.error = '';
    const payload = this.form.value as CreateTaskDto & UpdateTaskDto;
    const request$ = this.editingId
      ? this.taskService.update(this.editingId, payload)
      : this.taskService.create(payload);

    request$
      .pipe(
        tap(() => this.resetForm()),
        tap({ error: (err) => (this.error = err?.error?.message ?? 'Failed to save task') }),
      )
      .subscribe({
        next: () => (this.saving = false),
        error: () => (this.saving = false),
      });
  }

  edit(task: TaskModel) {
    this.editingId = task.id;
    this.form.patchValue({
      title: task.title,
      description: task.description ?? '',
      category: task.category ?? '',
      status: task.status,
    });
  }

  resetForm() {
    this.editingId = null;
    this.form.reset({
      title: '',
      description: '',
      category: '',
      status: TaskStatus.Todo,
    });
  }

  remove(id: string) {
    if (!confirm('Delete this task?')) return;
    this.taskService.delete(id).subscribe();
  }

  dropped(event: CdkDragDrop<TaskModel[]>, targetStatus: TaskStatus) {
    const task = event.item.data as TaskModel;
    if (task.status === targetStatus) return;
    this.taskService.update(task.id, { status: targetStatus }).subscribe();
  }

  onFilterChange() {
    this.filters$.next({ search: this.search, category: this.categoryFilter });
  }

  private groupTasks(tasks: TaskModel[], filters: { search: string; category: string }) {
    const filtered = tasks.filter((task) => {
      const matchesSearch =
        !filters.search ||
        task.title.toLowerCase().includes(filters.search.toLowerCase()) ||
        (task.description ?? '').toLowerCase().includes(filters.search.toLowerCase());
      const matchesCategory =
        !filters.category ||
        (task.category ?? '').toLowerCase().includes(filters.category.toLowerCase());
      return matchesSearch && matchesCategory;
    });

    const lanes: StatusLane[] = [
      { key: TaskStatus.Todo, label: 'To Do' },
      { key: TaskStatus.InProgress, label: 'In Progress' },
      { key: TaskStatus.Done, label: 'Done' },
    ];

    return lanes.map((lane) => ({
      ...lane,
      tasks: filtered.filter((task) => task.status === lane.key),
    }));
  }

  clearFilters() {
    this.search = '';
    this.categoryFilter = '';
    this.onFilterChange();
  }
}

