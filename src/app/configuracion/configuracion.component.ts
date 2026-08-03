import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatDividerModule } from '@angular/material/divider';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatChipsModule } from '@angular/material/chips';
import { AuthService } from '../core/services/auth.service';
import { PocketbaseService } from '../core/services/pocketbase.service';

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
    MatChipsModule
  ],
  template: `
    <div class="config-container fade-in">
      <header class="page-header">
        <div class="header-content">
          <mat-icon class="header-icon">settings</mat-icon>
          <div>
            <h1>Configuración del Sistema</h1>
            <p>Monitoreo y herramientas de diagnóstico del Administrador.</p>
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
            
            <h3>Colecciones Requeridas</h3>
            <div class="collections-check">
              @for (coll of requiredCollections(); track coll.name) {
                <div class="coll-row">
                  <mat-icon [color]="coll.exists ? 'accent' : 'warn'">
                    {{ coll.exists ? 'check_circle' : 'error' }}
                  </mat-icon>
                  <span>{{ coll.name }}</span>
                </div>
              }
            </div>

            @if (schemaWarnings().length > 0) {
              <div class="warnings-area" style="margin-top: 16px;">
                <h3 style="color: #ef4444;"><mat-icon style="vertical-align: bottom;">warning</mat-icon> Alertas de Esquema</h3>
                @for (warn of schemaWarnings(); track warn) {
                  <p class="warning-text" style="color: #ef4444; font-size: 0.9rem; margin-bottom: 4px;">
                    • {{ warn }}
                  </p>
                }
              </div>
            }
          </mat-card-content>
          <mat-card-actions align="end">
            <button mat-stroked-button color="primary" (click)="checkHealth()" [disabled]="loading()">
              <mat-icon>refresh</mat-icon> Re-verificar
            </button>
          </mat-card-actions>
          <mat-progress-bar *ngIf="loading()" mode="indeterminate"></mat-progress-bar>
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
              <span class="value">1.1.0-PRO</span>
            </div>
            <div class="info-row">
              <span class="label">Entorno:</span>
              <span class="value">Producción</span>
            </div>
            <div class="info-row">
              <span class="label">Perfil Actual:</span>
              <span class="value">{{ authService.currentUser()?.['perfil'] }}</span>
            </div>
          </mat-card-content>
        </mat-card>
      </div>
    </div>
  `,
  styles: [`
    .config-container {
      padding: 0;
    }
    .page-header {
      background: linear-gradient(135deg, #1e293b 0%, #334155 100%);
      color: white;
      padding: 2rem;
      border-radius: 12px;
      margin-bottom: 2rem;
      box-shadow: 0 4px 6px -1px rgba(0,0,0,0.1);
    }
    .header-content {
      display: flex;
      align-items: center;
      gap: 1.5rem;
    }
    .header-icon {
      font-size: 3rem;
      width: 3rem;
      height: 3rem;
      opacity: 0.9;
    }
    h1 { margin: 0; font-size: 1.8rem; font-weight: 700; }
    p { margin: 0; opacity: 0.8; }
    
    .cards-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(350px, 1fr));
      gap: 1.5rem;
    }
    .status-card {
      border-radius: 12px;
      overflow: hidden;
      border: 1px solid rgba(0,0,0,0.05);
    }
    .info-row {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 12px;
      .label { color: #64748b; font-weight: 500; }
      .value { font-weight: 600; font-family: monospace; }
    }
    .collections-check {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 8px;
    }
    .coll-row {
      display: flex;
      align-items: center;
      gap: 8px;
      font-size: 0.9rem;
      mat-icon { font-size: 1.2rem; width: 1.2rem; height: 1.2rem; }
    }
    h3 { margin: 16px 0 12px; font-size: 1rem; color: #1e293b; }
    
    .fade-in { animation: fadeIn 0.5s ease-out; }
    @keyframes fadeIn { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: translateY(0); } }
  `]
})
export class ConfiguracionComponent {
  public authService = inject(AuthService);
  public pbService = inject(PocketbaseService);
  
  loading = signal(false);
  isConnected = signal(true);
  requiredCollections = signal<any[]>([]);
  schemaWarnings = signal<string[]>([]);

  constructor() {
    this.checkHealth();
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
    this.schemaWarnings.set([]);
    try {
      // 1. Verificar conexión básica
      await this.pbService.pb.collection('operadores').getList(1, 1);
      this.isConnected.set(true);

      const findings: any[] = [];
      const warnings: string[] = [];

      // 2. Auditoría de colecciones
      const collsToCheck = ['operadores', 'certificados', 'eventos'];
      for (const name of collsToCheck) {
        try {
          await this.pbService.pb.collection(name).getList(1, 1);
          findings.push({ name, exists: true });
        } catch (err: any) {
          const status = err?.status || 0;
          if (status === 404) {
            findings.push({ name, exists: false });
          } else {
            findings.push({ name, exists: true });
          }
        }
      }

      // 3. Nota sobre auditoría de esquema
      warnings.push('Nota: La auditoría profunda de esquema (estructura de DB) solo es visible para Súper Administradores.');

      this.requiredCollections.set(findings);
      if (warnings.length > 0) {
        this.schemaWarnings.set(warnings);
      }

    } catch (e) {
      this.isConnected.set(false);
    } finally {
      this.loading.set(false);
      // Pequeño feedback visual de que terminó la carga
      if (this.isConnected()) {
        console.log('Health check completed: System is healthy.');
      }
    }
  }
}
