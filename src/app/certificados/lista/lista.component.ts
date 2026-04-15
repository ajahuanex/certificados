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
import { MatPaginatorModule } from '@angular/material/paginator';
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

  searchDni = signal<string>('');
  certificados = signal<any[]>([]);
  isLoading = signal<boolean>(false);

  dataSource = signal<any[]>([]);
  displayedColumns: string[] = ['index', 'dni', 'actividad', 'fecha', 'numero', 'acciones'];

  ngOnInit() {
  }

  openModal(certificado?: any) {
    const dialogRef = this.dialog.open(ModalCertificado, {
      width: '600px',
      data: certificado || null,
      disableClose: true
    });

    dialogRef.afterClosed().subscribe(result => {
      if (result) {
        this.onSearch();
      }
    });
  }

  async deleteCertificado(id: string) {
    if (confirm('¿Desea eliminar este certificado?')) {
      try {
        await this.certificadosService.deleteCertificado(id);
        this.snackBar.open('Certificado eliminado', 'Cerrar', { duration: 3000 });
        this.onSearch();
      } catch (e: any) {
        this.snackBar.open('Error al eliminar: ' + e.message, 'Cerrar', { duration: 4000 });
      }
    }
  }

  async onSearch() {
    if (!this.searchDni() || this.searchDni().length < 8) return;

    this.isLoading.set(true);
    try {
      const records = await this.pbService.pb.collection('certificados').getFullList({
        filter: `dni = "${this.searchDni()}"`,
        sort: '-fecha',
        expand: 'evento'
      });
      this.certificados.set(records);
      this.dataSource.set(records);
    } catch (e) {
      console.error('Error buscando certificados:', e);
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
