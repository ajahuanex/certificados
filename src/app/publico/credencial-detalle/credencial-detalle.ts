import { Component, OnInit, inject, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { CredencialesService } from '../../core/services/credenciales.service';
import { AuthService } from '../../core/services/auth.service';
import { RecordModel } from 'pocketbase';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { ModalLoginVerificador } from './modal-login-verificador/modal-login-verificador';

@Component({
  selector: 'app-credencial-detalle',
  standalone: true,
  imports: [
    CommonModule,
    RouterLink,
    MatIconModule,
    MatButtonModule,
    MatProgressSpinnerModule,
    MatTooltipModule,
    MatDialogModule
  ],
  templateUrl: './credencial-detalle.html',
  styleUrl: './credencial-detalle.scss'
})
export class CredencialDetalle implements OnInit {
  private route = inject(ActivatedRoute);
  private credencialesService = inject(CredencialesService);
  public authService = inject(AuthService);
  private dialog = inject(MatDialog);

  isLoading = signal(true);
  credencial = signal<RecordModel | null>(null);
  qrDataUrl = signal<string>('');
  errorMsg = signal<string | null>(null);
  consultaFecha = signal<string>(new Date().toLocaleString('es-PE', { dateStyle: 'long', timeStyle: 'medium' }));

  isLoggedIn = computed(() => this.authService.isValid());
  currentUser = computed(() => this.authService.currentUser() as any);

  readonly DEFAULT_AVATAR = 'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 120" width="100" height="120"><rect width="100%" height="100%" fill="%231e293b"/><path d="M50 25 a20 20 0 1 0 0.1 0 Z M20 95 a30 25 0 0 1 60 0 Z" fill="%2364748b"/></svg>';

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

  getFotoUrl(): string {
    // Si no está autenticado como verificador, mostrar avatar estándar de persona
    if (!this.isLoggedIn()) {
      return this.DEFAULT_AVATAR;
    }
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

  openLoginModal(): void {
    const dialogRef = this.dialog.open(ModalLoginVerificador, {
      width: '420px'
    });

    dialogRef.afterClosed().subscribe(success => {
      if (success) {
        // La foto se desbloquea dinámicamente al actualizar la señal
      }
    });
  }

  logoutVerificador(): void {
    this.authService.logout();
  }

  descargarQr(): void {
    const qrUrl = this.qrDataUrl();
    if (!qrUrl) return;
    const cred = this.credencial();
    const dni = cred ? (cred['dni'] || 'credencial') : 'credencial';
    
    const link = document.createElement('a');
    link.href = qrUrl;
    link.download = `QR_Credencial_${dni}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }

  getExpandedDocumento(): RecordModel | null {
    const cred = this.credencial();
    if (!cred || !cred.expand) return null;
    const doc = cred.expand['documento_designacion'];
    if (!doc) return null;
    return Array.isArray(doc) ? (doc[0] || null) : doc;
  }

  descargarDocumento(doc?: RecordModel): void {
    const targetDoc = doc || this.getExpandedDocumento();
    if (targetDoc && targetDoc['archivo']) {
      const url = this.credencialesService.getFileUrl(targetDoc, targetDoc['archivo']);
      window.open(url, '_blank');
    }
  }

  imprimir(): void {
    window.print();
  }
}
