import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { CertificadosService } from '../../core/services/certificados.service';
import { PocketbaseService } from '../../core/services/pocketbase.service';

@Component({
  selector: 'app-publico-consulta',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './consulta.html',
  styleUrl: './consulta.scss'
})
export class Consulta {
  private certificadosService = inject(CertificadosService);
  private pbService = inject(PocketbaseService);

  searchDni = signal<string>('');
  cursos = signal<any[]>([]);
  isLoading = signal<boolean>(false);
  hasSearched = signal<boolean>(false);

  async search() {
    if (this.searchDni().length < 8) return;
    this.isLoading.set(true);
    this.hasSearched.set(true);
    try {
      const records = await this.certificadosService.getCertificadosByDni(this.searchDni());
      this.cursos.set(records);
    } catch (e: any) {
      console.error(e);
    } finally {
      this.isLoading.set(false);
    }
  }

  downloadPdf(certificado: any) {
    if (certificado.archivo) {
      const url = this.pbService.pb.files.getURL(certificado, certificado.archivo);
      window.open(url, '_blank');
    } else if (certificado.url_externa) {
      window.open(certificado.url_externa, '_blank');
    }
  }
}

