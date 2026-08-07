import { Component, inject, signal, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { ModalCertificado } from '../modal-certificado/modal-certificado';
import { AuthService } from '../../core/services/auth.service';
import { CertificadosService } from '../../core/services/certificados.service';
import { PocketbaseService } from '../../core/services/pocketbase.service';
import { MatIconModule } from '@angular/material/icon';
import { MatTableModule } from '@angular/material/table';
import { MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { MatCardModule } from '@angular/material/card';
import { MatTooltipModule } from '@angular/material/tooltip';

@Component({
  selector: 'app-lista-certificados',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
    MatIconModule,
    MatTableModule,
    MatPaginatorModule,
    MatCardModule,
    MatTooltipModule
  ],
  templateUrl: './lista.component.html',
  styleUrl: './lista.component.scss'
})
export class ListaComponent implements OnInit {
  private pbService = inject(PocketbaseService);
  private certificadosService = inject(CertificadosService);
  public authService = inject(AuthService);
  private dialog = inject(MatDialog);
  private snackBar = inject(MatSnackBar);

  filterSearch = signal<string>('');
  certificados = signal<any[]>([]);
  totalItems = signal<number>(0);
  pageSize = signal<number>(15);
  pageIndex = signal<number>(0);
  isLoading = signal<boolean>(false);

  displayedColumns: string[] = ['index', 'dni', 'nombre_completo', 'actividad', 'fecha', 'numero', 'acciones'];

  ngOnInit(): void {
    this.cargarCertificados();
  }

  async cargarCertificados(): Promise<void> {
    this.isLoading.set(true);
    try {
      let filter = '';
      const search = this.filterSearch().trim();
      if (search) {
        filter = `dni ~ "${search}" || nombre_completo ~ "${search}" || actividad ~ "${search}" || numero ~ "${search}"`;
      }

      const res = await this.certificadosService.getCertificados(
        this.pageIndex() + 1,
        this.pageSize(),
        filter
      );
      this.certificados.set(res.items);
      this.totalItems.set(res.totalItems);
    } catch (e: any) {
      console.error('Error al cargar certificados:', e);
      this.snackBar.open('Error al obtener certificados', 'Cerrar', { duration: 3000 });
    } finally {
      this.isLoading.set(false);
    }
  }

  onSearch(): void {
    this.pageIndex.set(0);
    this.cargarCertificados();
  }

  limpiarBusqueda(): void {
    this.filterSearch.set('');
    this.onSearch();
  }

  onPageChange(event: PageEvent): void {
    this.pageIndex.set(event.pageIndex);
    this.pageSize.set(event.pageSize);
    this.cargarCertificados();
  }

  openModal(certificado?: any): void {
    const dialogRef = this.dialog.open(ModalCertificado, {
      width: '600px',
      data: certificado || null,
      disableClose: true
    });

    dialogRef.afterClosed().subscribe(result => {
      if (result) {
        this.cargarCertificados();
      }
    });
  }

  async deleteCertificado(id: string): Promise<void> {
    if (confirm('¿Desea eliminar este certificado?')) {
      try {
        await this.certificadosService.deleteCertificado(id);
        this.snackBar.open('Certificado eliminado', 'Cerrar', { duration: 3000 });
        this.cargarCertificados();
      } catch (e: any) {
        this.snackBar.open('Error al eliminar: ' + e.message, 'Cerrar', { duration: 4000 });
      }
    }
  }

  downloadPdf(certificado: any): void {
    if (certificado.archivo) {
      const url = this.pbService.pb.files.getURL(certificado, certificado.archivo);
      window.open(url, '_blank');
    } else if (certificado.url_externa) {
      window.open(certificado.url_externa, '_blank');
    } else {
      this.snackBar.open('Este certificado no tiene archivo PDF ni enlace adjunto.', 'Cerrar', { duration: 3000 });
    }
  }
}

