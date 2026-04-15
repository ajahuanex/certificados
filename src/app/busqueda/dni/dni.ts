import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatTableModule } from '@angular/material/table';
import { MatCardModule } from '@angular/material/card';
import { CertificadosService } from '../../core/services/certificados.service';

@Component({
  selector: 'app-busqueda-dni',
  standalone: true,
  imports: [CommonModule, FormsModule, MatFormFieldModule, MatInputModule, MatButtonModule, MatIconModule, MatTableModule, MatCardModule],
  templateUrl: './dni.html',
  styleUrl: './dni.scss'
})
export class Dni {
  private certificadosService = inject(CertificadosService);

  searchDni = signal<string>('');
  cursos = signal<any[]>([]);
  isLoading = signal<boolean>(false);
  hasSearched = signal<boolean>(false);

  displayedColumns: string[] = ['index', 'evento_nombre', 'fecha', 'horas', 'organizador'];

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
}
