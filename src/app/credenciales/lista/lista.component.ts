import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatTableModule } from '@angular/material/table';
import { MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { MatTooltipModule } from '@angular/material/tooltip';
import { Router } from '@angular/router';
import { RecordModel } from 'pocketbase';
import { CredencialesService } from '../../core/services/credenciales.service';
import { ModalCredencial } from '../modal-credencial/modal-credencial';

@Component({
  selector: 'app-credenciales-lista',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    MatTableModule,
    MatPaginatorModule,
    MatButtonModule,
    MatIconModule,
    MatInputModule,
    MatFormFieldModule,
    MatDialogModule,
    MatSnackBarModule,
    MatTooltipModule
  ],
  templateUrl: './lista.component.html',
  styleUrl: './lista.component.scss'
})
export class ListaComponent implements OnInit {
  private credencialesService = inject(CredencialesService);
  private dialog = inject(MatDialog);
  private snackBar = inject(MatSnackBar);
  private router = inject(Router);

  credenciales = signal<RecordModel[]>([]);
  totalItems = signal(0);
  pageSize = signal(15);
  pageIndex = signal(0);

  filterSearch = signal('');
  isLoading = signal(false);

  displayedColumns: string[] = ['foto', 'dni', 'nombre_apellidos', 'cargo', 'periodo', 'celular', 'estado', 'acciones'];

  ngOnInit(): void {
    this.cargarCredenciales();
  }

  async cargarCredenciales(): Promise<void> {
    this.isLoading.set(true);
    try {
      let filter = '';
      const search = this.filterSearch().trim();
      if (search) {
        filter = `dni ~ "${search}" || nombre_apellidos ~ "${search}" || cargo ~ "${search}"`;
      }

      const res = await this.credencialesService.getCredenciales(
        this.pageIndex() + 1,
        this.pageSize(),
        filter
      );
      this.credenciales.set(res.items);
      this.totalItems.set(res.totalItems);
    } catch (e: any) {
      console.error('Error al cargar credenciales:', e);
      this.snackBar.open('Error al obtener credenciales', 'Cerrar', { duration: 3000 });
    } finally {
      this.isLoading.set(false);
    }
  }

  onPageChange(event: PageEvent): void {
    this.pageIndex.set(event.pageIndex);
    this.pageSize.set(event.pageSize);
    this.cargarCredenciales();
  }

  onSearch(): void {
    this.pageIndex.set(0);
    this.cargarCredenciales();
  }

  limpiarBusqueda(): void {
    this.filterSearch.set('');
    this.onSearch();
  }

  readonly DEFAULT_AVATAR = 'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 120" width="100" height="120"><rect width="100%" height="100%" fill="%23e2e8f0"/><path d="M50 25 a20 20 0 1 0 0.1 0 Z M20 95 a30 25 0 0 1 60 0 Z" fill="%2394a3b8"/></svg>';

  getFotoUrl(element: RecordModel): string {
    if (element['foto']) {
      return this.credencialesService.getFileUrl(element, element['foto']);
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

  openModal(credencial?: RecordModel): void {
    const dialogRef = this.dialog.open(ModalCredencial, {
      width: '650px',
      data: credencial || null
    });

    dialogRef.afterClosed().subscribe(result => {
      if (result) {
        this.cargarCredenciales();
      }
    });
  }

  verDashboard(credencial: RecordModel): void {
    const uuid = credencial['codigo_uuid'] || credencial.id;
    window.open(`/credencial/${uuid}`, '_blank');
  }

  copiarUrl(credencial: RecordModel): void {
    const uuid = credencial['codigo_uuid'] || credencial.id;
    const url = this.credencialesService.getVerificationUrl(uuid);
    navigator.clipboard.writeText(url).then(() => {
      this.snackBar.open('Enlace de verificación copiado al portapapeles', 'OK', { duration: 2500 });
    });
  }

  async eliminar(credencial: RecordModel): Promise<void> {
    if (confirm(`¿Está seguro de eliminar la credencial de ${credencial['nombre_apellidos']}?`)) {
      try {
        await this.credencialesService.deleteCredencial(credencial.id);
        this.snackBar.open('Credencial eliminada', 'Cerrar', { duration: 3000 });
        this.cargarCredenciales();
      } catch (e: any) {
        this.snackBar.open('Error al eliminar credencial', 'Cerrar', { duration: 3000 });
      }
    }
  }
}
