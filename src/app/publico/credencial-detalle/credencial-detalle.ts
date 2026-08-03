import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { CredencialesService } from '../../core/services/credenciales.service';
import { RecordModel } from 'pocketbase';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';

@Component({
  selector: 'app-credencial-detalle',
  standalone: true,
  imports: [
    CommonModule,
    RouterLink,
    MatIconModule,
    MatButtonModule,
    MatProgressSpinnerModule
  ],
  templateUrl: './credencial-detalle.html',
  styleUrl: './credencial-detalle.scss'
})
export class CredencialDetalle implements OnInit {
  private route = inject(ActivatedRoute);
  private credencialesService = inject(CredencialesService);

  isLoading = signal(true);
  credencial = signal<RecordModel | null>(null);
  qrDataUrl = signal<string>('');
  errorMsg = signal<string | null>(null);
  consultaFecha = signal<string>(new Date().toLocaleString('es-PE', { dateStyle: 'long', timeStyle: 'medium' }));

  ngOnInit(): void {
    const uuid = this.route.snapshot.paramMap.get('uuid') || this.route.snapshot.paramMap.get('id');
    if (uuid) {
      this.cargarCredencial(uuid);
    } else {
      this.isLoading.set(false);
      this.errorMsg.set('Código de credencial no proporcionado.');
    }
  }

  async cargarCredencial(uuid: string): Promise<void> {
    this.isLoading.set(true);
    this.errorMsg.set(null);
    try {
      const data = await this.credencialesService.getCredencialByUuidOrId(uuid);
      if (data) {
        this.credencial.set(data);
        const qrUrl = await this.credencialesService.generateQrDataUrl(data['codigo_uuid'] || data.id);
        this.qrDataUrl.set(qrUrl);
      } else {
        this.errorMsg.set('La credencial consultada no existe o ha sido dada de baja.');
      }
    } catch (e: any) {
      this.errorMsg.set('Ocurrió un error al verificar la credencial.');
    } finally {
      this.isLoading.set(false);
    }
  }

  readonly DEFAULT_AVATAR = 'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 120" width="100" height="120"><rect width="100%" height="100%" fill="%231e293b"/><path d="M50 25 a20 20 0 1 0 0.1 0 Z M20 95 a30 25 0 0 1 60 0 Z" fill="%2364748b"/></svg>';

  getFotoUrl(): string {
    const cred = this.credencial();
    if (cred && cred['foto']) {
      return this.credencialesService.getFileUrl(cred, cred['foto']);
    }
    return this.DEFAULT_AVATAR;
  }

  onPhotoError(event: Event): void {
    const target = event.target as HTMLImageElement;
    if (target) {
      target.onerror = null;
      target.src = this.DEFAULT_AVATAR;
    }
  }

  getVerificationUrl(): string {
    const cred = this.credencial();
    if (!cred) return '';
    return this.credencialesService.getVerificationUrl(cred['codigo_uuid'] || cred.id);
  }

  imprimir(): void {
    window.print();
  }
}
