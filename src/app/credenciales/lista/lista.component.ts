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
import { SelectionModel } from '@angular/cdk/collections';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { Router } from '@angular/router';
import { RecordModel } from 'pocketbase';
import { CredencialesService } from '../../core/services/credenciales.service';
import { ModalCredencial } from '../modal-credencial/modal-credencial';
import { ModalImportarCredenciales } from '../modal-importar-credenciales/modal-importar-credenciales';
import { ModalDocumentosDesignacion } from '../modal-documentos-designacion/modal-documentos-designacion';
import { ModalOficinas } from '../modal-oficinas/modal-oficinas';
import { ModalAsignacionMasiva } from '../modal-asignacion-masiva/modal-asignacion-masiva';
import * as XLSX from 'xlsx';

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
    MatTooltipModule,
    MatCheckboxModule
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

  selection = new SelectionModel<string>(true, []);

  displayedColumns: string[] = ['select', 'foto', 'dni', 'nombre_apellidos', 'cargo', 'periodo', 'oficina', 'documento', 'celular', 'estado', 'acciones'];

  ngOnInit(): void {
    this.cargarCredenciales();
  }

  isAllSelected(): boolean {
    const numSelected = this.selection.selected.length;
    const numRows = this.credenciales().length;
    return numSelected > 0 && numSelected === numRows;
  }

  masterToggle(): void {
    if (this.isAllSelected()) {
      this.selection.clear();
    } else {
      this.credenciales().forEach(row => this.selection.select(row.id));
    }
  }

  openAsignacionMasivaModal(): void {
    if (this.selection.selected.length === 0) {
      this.snackBar.open('Seleccione al menos una credencial para realizar la asignación masiva.', 'Cerrar', { duration: 3000 });
      return;
    }

    const dialogRef = this.dialog.open(ModalAsignacionMasiva, {
      width: '600px',
      data: { selectedIds: this.selection.selected }
    });

    dialogRef.afterClosed().subscribe(reloaded => {
      if (reloaded) {
        this.selection.clear();
        this.cargarCredenciales();
      }
    });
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

  openImportModal(): void {
    const dialogRef = this.dialog.open(ModalImportarCredenciales, {
      width: '550px'
    });

    dialogRef.afterClosed().subscribe(reloaded => {
      if (reloaded) {
        this.cargarCredenciales();
      }
    });
  }

  openDocumentosModal(): void {
    const dialogRef = this.dialog.open(ModalDocumentosDesignacion, {
      width: '950px',
      maxWidth: '95vw'
    });

    dialogRef.afterClosed().subscribe(() => {
      this.cargarCredenciales();
    });
  }

  openOficinasModal(): void {
    const dialogRef = this.dialog.open(ModalOficinas, {
      width: '850px',
      maxWidth: '95vw'
    });

    dialogRef.afterClosed().subscribe(() => {
      this.cargarCredenciales();
    });
  }

  getExpandedDocumento(row: RecordModel): RecordModel | null {
    if (!row || !row.expand) return null;
    const doc = row.expand['documento_designacion'];
    if (!doc) return null;
    if (Array.isArray(doc)) return doc[0] || null;
    return doc;
  }

  getExpandedOficina(row: RecordModel): RecordModel | null {
    if (!row || !row.expand) return null;
    const ofic = row.expand['oficina'];
    if (!ofic) return null;
    if (Array.isArray(ofic)) return ofic[0] || null;
    return ofic;
  }

  getDocumentoNumero(row: RecordModel): string {
    const doc = this.getExpandedDocumento(row);
    return doc ? doc['numero'] : '';
  }

  verDocumentoPdf(row: RecordModel): void {
    const doc = this.getExpandedDocumento(row);
    if (doc && doc['archivo']) {
      const url = this.credencialesService.getFileUrl(doc, doc['archivo']);
      window.open(url, '_blank');
    }
  }

  async exportarExcel(): Promise<void> {
    this.isLoading.set(true);
    try {
      let filter = '';
      const search = this.filterSearch().trim();
      if (search) {
        filter = `dni ~ "${search}" || nombre_apellidos ~ "${search}" || cargo ~ "${search}"`;
      }

      const all = await this.credencialesService.getAllCredenciales(filter);
      if (!all || all.length === 0) {
        this.snackBar.open('No hay credenciales para exportar.', 'Cerrar', { duration: 3000 });
        return;
      }

      const exportData = all.map(item => ({
        'DNI': item['dni'] || '',
        'Nombres y Apellidos': item['nombre_apellidos'] || '',
        'Cargo': item['cargo'] || '',
        'Periodo': item['periodo'] || '',
        'Celular': item['celular'] || '',
        'Dirección': item['direccion'] || '',
        'Estado': item['estado'] || 'VIGENTE',
        'Código UUID': item['codigo_uuid'] || item.id,
        'Enlace Verificación QR': this.credencialesService.getVerificationUrl(item['codigo_uuid'] || item.id)
      }));

      const ws = XLSX.utils.json_to_sheet(exportData);
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, 'Credenciales');

      const fileName = `credenciales_exportadas_${new Date().toISOString().slice(0, 10)}.xlsx`;
      XLSX.writeFile(wb, fileName);
      this.snackBar.open(`Exportadas ${all.length} credenciales a Excel`, 'OK', { duration: 3000 });
    } catch (e: any) {
      console.error('Error al exportar credenciales:', e);
      this.snackBar.open('Error al exportar a Excel', 'Cerrar', { duration: 3000 });
    } finally {
      this.isLoading.set(false);
    }
  }

  verDashboard(credencial: RecordModel): void {
    const uuid = credencial['codigo_uuid'] || credencial.id;
    window.open(`/credencial/${uuid}`, '_blank');
  }

  async descargarQr(credencial: RecordModel): Promise<void> {
    try {
      const uuid = credencial['codigo_uuid'] || credencial.id;
      const dni = credencial['dni'] || 'credencial';
      const qrUrl = await this.credencialesService.generateQrDataUrl(uuid);

      const link = document.createElement('a');
      link.href = qrUrl;
      link.download = `QR_Credencial_${dni}.png`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      this.snackBar.open(`Código QR (DNI ${dni}) descargado`, 'OK', { duration: 3000 });
    } catch (e: any) {
      this.snackBar.open('Error al generar código QR', 'Cerrar', { duration: 3000 });
    }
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
