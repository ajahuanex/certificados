import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatDialogRef, MatDialogModule } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { AuthService } from '../../../core/services/auth.service';

@Component({
  selector: 'app-modal-login-verificador',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    MatDialogModule,
    MatButtonModule,
    MatIconModule,
    MatInputModule,
    MatFormFieldModule,
    MatProgressSpinnerModule
  ],
  template: `
    <div class="login-verificador-dialog">
      <div class="dialog-header">
        <mat-icon class="shield-icon">security</mat-icon>
        <h2>Acceso Verificador Institucional</h2>
        <p>Inicie sesión para desbloquear la visualización de fotos oficiales de credenciales.</p>
      </div>

      <div class="dialog-body">
        <div *ngIf="errorMsg()" class="error-banner">
          <mat-icon>error_outline</mat-icon>
          <span>{{ errorMsg() }}</span>
        </div>

        <mat-form-field appearance="outline" class="w-100">
          <mat-label>DNI / Usuario</mat-label>
          <input matInput [(ngModel)]="dni" placeholder="Ingrese su DNI de operador/verificador" (keyup.enter)="onSubmit()" />
          <mat-icon matPrefix>person</mat-icon>
        </mat-form-field>

        <mat-form-field appearance="outline" class="w-100">
          <mat-label>Contraseña</mat-label>
          <input matInput [type]="hidePassword ? 'password' : 'text'" [(ngModel)]="password" (keyup.enter)="onSubmit()" />
          <mat-icon matPrefix>lock</mat-icon>
          <button mat-icon-button matSuffix (click)="hidePassword = !hidePassword" type="button">
            <mat-icon>{{ hidePassword ? 'visibility_off' : 'visibility' }}</mat-icon>
          </button>
        </mat-form-field>
      </div>

      <div class="dialog-actions">
        <button mat-button (click)="cerrar()" [disabled]="isLoading()">Cancelar</button>
        <button mat-raised-button color="primary" (click)="onSubmit()" [disabled]="isLoading() || !dni() || !password()">
          <span *ngIf="!isLoading()">Ingresar y Desbloquear</span>
          <mat-spinner diameter="20" *ngIf="isLoading()"></mat-spinner>
        </button>
      </div>
    </div>
  `,
  styles: [`
    .login-verificador-dialog {
      padding: 12px;
      font-family: 'Segoe UI', Roboto, sans-serif;
    }
    .dialog-header {
      text-align: center;
      margin-bottom: 20px;
      .shield-icon {
        font-size: 44px;
        width: 44px;
        height: 44px;
        color: #0284c7;
        margin-bottom: 8px;
      }
      h2 {
        margin: 0 0 6px 0;
        font-size: 1.2rem;
        font-weight: 800;
        color: #0f172a;
      }
      p {
        margin: 0;
        font-size: 0.85rem;
        color: #64748b;
      }
    }
    .dialog-body {
      display: flex;
      flex-direction: column;
      gap: 12px;
      .error-banner {
        display: flex;
        align-items: center;
        gap: 8px;
        background: #fef2f2;
        border: 1px solid #fca5a5;
        color: #991b1b;
        padding: 10px 12px;
        border-radius: 8px;
        font-size: 0.85rem;
        mat-icon { font-size: 20px; width: 20px; height: 20px; }
      }
    }
    .w-100 { width: 100%; }
    .dialog-actions {
      display: flex;
      justify-content: flex-end;
      gap: 10px;
      margin-top: 16px;
      padding-top: 12px;
      border-top: 1px solid #e2e8f0;
    }
  `]
})
export class ModalLoginVerificador {
  private authService = inject(AuthService);
  dialogRef = inject(MatDialogRef<ModalLoginVerificador>);

  dni = signal('');
  password = signal('');
  hidePassword = true;

  isLoading = signal(false);
  errorMsg = signal<string | null>(null);

  async onSubmit(): Promise<void> {
    if (!this.dni().trim() || !this.password().trim()) return;

    this.isLoading.set(true);
    this.errorMsg.set(null);

    try {
      const res = await this.authService.login(this.dni().trim(), this.password().trim());
      if (res) {
        this.dialogRef.close(true);
      } else {
        this.errorMsg.set('Credenciales incorrectas. Verifique su DNI y contraseña.');
      }
    } catch (e: any) {
      this.errorMsg.set('Error de autenticación. Intente nuevamente.');
    } finally {
      this.isLoading.set(false);
    }
  }

  cerrar(): void {
    this.dialogRef.close(false);
  }
}
