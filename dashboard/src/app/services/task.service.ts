import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { BehaviorSubject, tap } from 'rxjs';
import { CreateTaskDto, TaskStatus, UpdateTaskDto } from '@stm/data';
import { API_BASE } from './auth.service';

export interface TaskModel {
  id: string;
  title: string;
  description?: string | null;
  status: TaskStatus;
  category?: string | null;
  sortOrder: number;
  createdAt?: string;
  updatedAt?: string;
  owner?: { id: string; email: string };
  organization?: { id: string; name: string };
}

@Injectable({ providedIn: 'root' })
export class TaskService {
  private readonly tasks$ = new BehaviorSubject<TaskModel[]>([]);

  constructor(private readonly http: HttpClient) {}

  observe() {
    return this.tasks$.asObservable();
  }

  load() {
    return this.http.get<TaskModel[]>(`${API_BASE}/tasks`).pipe(tap((tasks) => this.tasks$.next(tasks)));
  }

  create(dto: CreateTaskDto) {
    return this.http.post<TaskModel>(`${API_BASE}/tasks`, dto).pipe(
      tap((task) => {
        this.tasks$.next([...this.tasks$.value, task]);
      }),
    );
  }

  update(id: string, dto: UpdateTaskDto) {
    return this.http.put<TaskModel>(`${API_BASE}/tasks/${id}`, dto).pipe(
      tap((updated) => {
        this.tasks$.next(this.tasks$.value.map((t) => (t.id === id ? updated : t)));
      }),
    );
  }

  delete(id: string) {
    return this.http.delete(`${API_BASE}/tasks/${id}`).pipe(
      tap(() => {
        this.tasks$.next(this.tasks$.value.filter((t) => t.id !== id));
      }),
    );
  }
}



