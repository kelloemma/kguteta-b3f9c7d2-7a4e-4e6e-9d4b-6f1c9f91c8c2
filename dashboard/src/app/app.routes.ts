import { Route } from '@angular/router';
import { LoginComponent } from './pages/login.component';
import { TaskBoardComponent } from './pages/task-board.component';
import { AuditLogComponent } from './pages/audit-log.component';
import { AuthGuard } from './services/auth.guard';

export const appRoutes: Route[] = [
  { path: 'login', component: LoginComponent },
  { path: 'audit', component: AuditLogComponent, canActivate: [AuthGuard] },
  { path: '', component: TaskBoardComponent, canActivate: [AuthGuard] },
  { path: '**', redirectTo: '' },
];
