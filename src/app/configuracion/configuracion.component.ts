import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatDividerModule } from '@angular/material/divider';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatChipsModule } from '@angular/material/chips';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { MatSelectModule } from '@angular/material/select';
import { MatFormFieldModule } from '@angular/material/form-field';
import { AuthService } from '../core/services/auth.service';
import { PocketbaseService } from '../core/services/pocketbase.service';
import { ConfiguracionService } from '../core/services/configuracion.service';
import { ModalAdminAuth } from './modal-admin-auth/modal-admin-auth';

@Component({
  selector: 'app-configuracion',
  standalone: true,
  imports: [
    CommonModule,
    MatCardModule,
    MatButtonModule,
    MatIconModule,
    MatDividerModule,
    MatProgressBarModule,
    MatChipsModule,
    MatSnackBarModule,
    MatDialogModule,
    MatSelectModule,
    MatFormFieldModule
  ],
  template: `
    <div class="config-container fade-in">
      <header class="page-header">
        <div class="header-content">
          <mat-icon class="header-icon">settings</mat-icon>
          <div>
            <h1>Configuración y Diagnóstico del Sistema</h1>
            <p>Monitoreo de estado, salud del backend, límite de subidas y herramientas de Administrador.</p>
          </div>
        </div>
      </header>

      <div class="cards-grid">
        <!-- Backend Status Card -->
        <mat-card class="status-card">
          <mat-card-header>
            <mat-icon mat-card-avatar>dns</mat-icon>
            <mat-card-title>Estado del Backend</mat-card-title>
            <mat-card-subtitle>Conectividad con PocketBase</mat-card-subtitle>
          </mat-card-header>
          <mat-card-content>
            <div class="info-row">
              <span class="label">API URL:</span>
              <span class="value">{{ getFullBaseUrl() }}</span>
            </div>
            <div class="info-row">
              <span class="label">Estado Conexión:</span>
              <mat-chip-listbox>
                <mat-chip [color]="isConnected() ? 'accent' : 'warn'" selected>
                  <mat-icon matChipAvatar>{{ isConnected() ? 'wifi' : 'wifi_off' }}</mat-icon>
                  {{ isConnected() ? 'SISTEMA ONLINE' : 'ERROR DE CONEXIÓN' }}
                </mat-chip>
              </mat-chip-listbox>
            </div>
            
            <mat-divider style="margin: 16px 0"></mat-divider>
            
            <h3>Colecciones del Sistema</h3>
            <div class="collections-check">
              @for (coll of requiredCollections(); track coll.name) {
                <div class="coll-row" [class.missing]="!coll.exists">
                  <mat-icon [color]="coll.exists ? 'accent' : 'warn'">
                    {{ coll.exists ? 'check_circle' : 'error' }}
                  </mat-icon>
                  <span class="coll-name">{{ coll.name }}</span>
                  <span class="coll-status">{{ coll.exists ? 'OK' : 'FALTANTE' }}</span>
                </div>
              }
            </div>

            @if (hasMissingCollections()) {
              <div class="repair-alert">
                <mat-icon color="warn">warning</mat-icon>
                <div class="repair-text">
                  <strong>Se detectaron colecciones faltantes en la base de datos.</strong>
                  <p>Haga clic en el botón para ingresar clave Admin y crearlas.</p>
                </div>
              </div>
            }
          </mat-card-content>
          
          <mat-card-actions align="end" style="gap: 8px;">
            @if (hasMissingCollections()) {
              <button mat-raised-button color="accent" (click)="openAdminAuthModal()" [disabled]="loading()">
                <mat-icon>admin_panel_settings</mat-icon> Crear Colecciones Faltantes
              </button>
            }

            <button mat-stroked-button color="primary" (click)="checkHealth()" [disabled]="loading()">
              <mat-icon>refresh</mat-icon> Re-verificar
            </button>
          </mat-card-actions>

          <mat-progress-bar *ngIf="loading()" mode="indeterminate"></mat-progress-bar>
        </mat-card>

        <!-- File Upload Limit Card -->
        <mat-card class="status-card">
          <mat-card-header>
            <mat-icon mat-card-avatar>cloud_upload</mat-icon>
            <mat-card-title>Límite de Archivos Adjuntos</mat-card-title>
            <mat-card-subtitle>Tamaño máximo de PDFs y fotos (MB)</mat-card-subtitle>
          </mat-card-header>
          <mat-card-content>
            <p style="font-size: 0.85rem; color: #64748b; margin-bottom: 16px;">
              Configure el límite máximo en Megabytes (MB) para la validación previa de archivos adjuntos (Resoluciones, PDF e imágenes).
            </p>

            <mat-form-field appearance="outline" class="w-100">
              <mat-label>Tamaño Máximo Permitido</mat-label>
              <mat-select [value]="configService.maxFileUploadMB()" (selectionChange)="guardarLimiteSize($event.value)">
                <mat-option [value]="5">5 MB (Para conexiones lentas)</mat-option>
                <mat-option [value]="10">10 MB (Estándar)</mat-option>
                <mat-option [value]="15">15 MB (Recomendado)</mat-option>
                <mat-option [value]="20">20 MB (Grande - NGINX 20M)</mat-option>
                <mat-option [value]="50">50 MB (Archivos Pesados)</mat-option>
              </mat-select>
              <mat-icon matPrefix>file_present</mat-icon>
            </mat-form-field>

            <div class="info-row" style="margin-top: 12px;">
              <span class="label">Límite Configurado:</span>
              <mat-chip-listbox>
                <mat-chip color="accent" selected>
                  {{ configService.maxFileUploadMB() }} MB por archivo
                </mat-chip>
              </mat-chip-listbox>
            </div>

            <div class="nginx-warning-box">
              <mat-icon>dns</mat-icon>
              <div>
                <strong>Servidor Web NGINX en Docker (Límite: 50 MB):</strong>
                <p>Se actualizó el archivo <code>nginx.conf</code> del contenedor frontend con <code>client_max_body_size 50M;</code>. Para desplegar el cambio en Docker execute en el servidor:</p>
                <code>docker compose up -d --build frontend</code>
              </div>
            </div>
          </mat-card-content>
        </mat-card>

        <!-- System Version Card -->
        <mat-card class="status-card">
          <mat-card-header>
            <mat-icon mat-card-avatar>info</mat-icon>
            <mat-card-title>Información del Sistema</mat-card-title>
            <mat-card-subtitle>Versión y entorno</mat-card-subtitle>
          </mat-card-header>
          <mat-card-content>
            <div class="info-row">
              <span class="label">App Versión:</span>
              <span class="value">1.4.0-PRO</span>
            </div>
            <div class="info-row">
              <span class="label">Entorno:</span>
              <span class="value">Producción</span>
            </div>
            <div class="info-row">
              <span class="label">Perfil Actual:</span>
              <span class="value">{{ authService.currentUser()?.['perfil'] || 'ADMINISTRADOR' }}</span>
            </div>

            <mat-divider style="margin: 16px 0"></mat-divider>

            <h3>Herramientas Administrador PocketBase</h3>
            <p style="font-size: 0.85rem; color: #64748b; margin-bottom: 12px;">
              Ingrese credenciales de Administrador para crear o sincronizar tablas en PocketBase.
            </p>
            
            <button mat-flat-button color="primary" class="w-100" (click)="openAdminAuthModal()" [disabled]="loading()">
              <mat-icon>admin_panel_settings</mat-icon>
              Autenticar y Sincronizar Tablas PB
            </button>
          </mat-card-content>
        </mat-card>
      </div>
    </div>
  `,
  styles: [`
    .config-container { padding: 0; }
    .page-header {
      background: linear-gradient(135deg, #1e293b 0%, #334155 100%);
      color: white;
      padding: 2rem;
      border-radius: 12px;
      margin-bottom: 2rem;
      box-shadow: 0 4px 6px -1px rgba(0,0,0,0.1);
    }
    .header-content { display: flex; align-items: center; gap: 1.5rem; }
    .header-icon { font-size: 3rem; width: 3rem; height: 3rem; opacity: 0.9; }
    h1 { margin: 0; font-size: 1.8rem; font-weight: 700; }
    p { margin: 0; opacity: 0.8; }
    
    .cards-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(350px, 1fr));
      gap: 1.5rem;
    }
    .status-card { border-radius: 12px; overflow: hidden; border: 1px solid rgba(0,0,0,0.05); }
    .info-row {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 12px;
      .label { color: #64748b; font-weight: 500; }
      .value { font-weight: 600; font-family: monospace; }
    }
    .collections-check { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
    .coll-row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      font-size: 0.9rem;
      padding: 6px 10px;
      background: #f8fafc;
      border-radius: 6px;
      
      mat-icon { font-size: 1.2rem; width: 1.2rem; height: 1.2rem; }
      .coll-name { font-weight: 600; flex: 1; }
      .coll-status { font-size: 0.75rem; font-weight: 700; padding: 2px 6px; border-radius: 4px; background: #dcfce7; color: #166534; }
      
      &.missing {
        background: #fef2f2;
        .coll-status { background: #fee2e2; color: #991b1b; }
      }
    }

    .repair-alert {
      display: flex;
      align-items: center;
      gap: 12px;
      margin-top: 14px;
      padding: 10px 14px;
      background-color: #fff7ed;
      border: 1px solid #ffedd5;
      border-radius: 8px;
      color: #9a3412;
      font-size: 0.85rem;

      strong { display: block; margin-bottom: 2px; }
      p { margin: 0; font-size: 0.8rem; }
    }

    .nginx-warning-box {
      display: flex;
      align-items: flex-start;
      gap: 10px;
      margin-top: 14px;
      padding: 12px;
      background: #fff7ed;
      border: 1px solid #ffedd5;
      border-radius: 8px;
      font-size: 0.82rem;
      color: #9a3412;

      mat-icon { font-size: 20px; width: 20px; height: 20px; flex-shrink: 0; color: #ea580c; }
      strong { display: block; margin-bottom: 2px; }
      p { margin: 0 0 6px 0; font-size: 0.8rem; }
      code { background: #fed7aa; padding: 3px 6px; border-radius: 4px; font-family: monospace; font-size: 0.78rem; font-weight: bold; color: #9a3412; word-break: break-all; }
    }

    h3 { margin: 16px 0 12px; font-size: 1rem; color: #1e293b; }
    .w-100 { width: 100%; }
    .fade-in { animation: fadeIn 0.5s ease-out; }
    @keyframes fadeIn { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: translateY(0); } }
  `]
})
export class ConfiguracionComponent {
  public authService = inject(AuthService);
  public pbService = inject(PocketbaseService);
  public configService = inject(ConfiguracionService);
  private snackBar = inject(MatSnackBar);
  private dialog = inject(MatDialog);
  
  loading = signal(false);
  isConnected = signal(true);
  requiredCollections = signal<any[]>([]);
  hasMissingCollections = signal(false);

  constructor() {
    this.checkHealth();
  }

  guardarLimiteSize(mb: number): void {
    this.configService.setMaxFileSizeMB(mb);
    this.snackBar.open(`Límite máximo de subida actualizado a ${mb} MB.`, 'OK', { duration: 3000 });
  }

  getFullBaseUrl() {
    const url = this.pbService.pb.baseUrl;
    if (url === '/' || url === '') {
      return window.location.origin + ' (Automático)';
    }
    return url;
  }

  async checkHealth() {
    this.loading.set(true);
    try {
      // 1. Verificar conexión básica
      await this.pbService.pb.collection('operadores').getList(1, 1);
      this.isConnected.set(true);

      const findings: any[] = [];
      let missingAny = false;

      // 2. Auditoría de las 6 colecciones del sistema y sus campos
      const collsToCheck = ['operadores', 'certificados', 'eventos', 'documentos_designacion', 'oficinas', 'credenciales'];
      for (const name of collsToCheck) {
        try {
          await this.pbService.pb.collection(name).getList(1, 1);

          // Validación profunda de campos en credenciales
          if (name === 'credenciales') {
            try {
              const credColl: any = await this.pbService.pb.collections.getOne('credenciales');
              const fields: any[] = credColl['fields'] || credColl['schema'] || [];
              const hasDoc = fields.some((f: any) => f.name === 'documento_designacion');
              const hasOfic = fields.some((f: any) => f.name === 'oficina');

              if (!hasDoc || !hasOfic) {
                findings.push({ name: 'credenciales (faltan campos relación)', exists: false });
                missingAny = true;
                continue;
              }
            } catch (e: any) {}
          }

          findings.push({ name, exists: true });
        } catch (err: any) {
          const status = err?.status || 0;
          if (status === 404) {
            findings.push({ name, exists: false });
            missingAny = true;
          } else {
            findings.push({ name, exists: true });
          }
        }
      }

      this.requiredCollections.set(findings);
      this.hasMissingCollections.set(missingAny);
    } catch (e) {
      this.isConnected.set(false);
    } finally {
      this.loading.set(false);
    }
  }

  openAdminAuthModal(): void {
    const dialogRef = this.dialog.open(ModalAdminAuth, {
      width: '500px'
    });

    dialogRef.afterClosed().subscribe((reloaded: any) => {
      if (reloaded) {
        this.checkHealth();
      }
    });
  }
}
