import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatTableModule } from '@angular/material/table';
import { MatSnackBar } from '@angular/material/snack-bar';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatTooltipModule } from '@angular/material/tooltip';
import { DocumentosDesignacionService, DocumentoDesignacionData } from '../../core/services/documentos-designacion.service';
import { RecordModel } from 'pocketbase';

import { ConfiguracionService } from '../../core/services/configuracion.service';

@Component({
  selector: 'app-modal-documentos-designacion',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    MatDialogModule,
    MatButtonModule,
    MatIconModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatTableModule,
    MatProgressSpinnerModule,
    MatTooltipModule
  ],
  templateUrl: './modal-documentos-designacion.html',
  styleUrl: './modal-documentos-designacion.scss'
})
export class ModalDocumentosDesignacion implements OnInit {
  private fb = inject(FormBuilder);
  private docsService = inject(DocumentosDesignacionService);
  public configService = inject(ConfiguracionService);
  private snackBar = inject(MatSnackBar);
  public dialogRef = inject(MatDialogRef<ModalDocumentosDesignacion>);

  isLoading = signal(true);
  isSaving = signal(false);
  showForm = signal(false);
  editingId = signal<string | null>(null);

  documentos = signal<RecordModel[]>([]);
  selectedFile: File | null = null;
  selectedFileName = signal<string>('');
  selectedFileSize = signal<string>('');

  displayedColumns: string[] = ['tipo', 'numero', 'fecha', 'asunto', 'archivo', 'estado', 'acciones'];

  form: FormGroup = this.fb.group({
    numero: ['', [Validators.required]],
    tipo_documento: ['RESOLUCION DIRECTORAL REGIONAL', [Validators.required]],
    fecha_emision: [new Date().toISOString().split('T')[0], [Validators.required]],
    asunto: [''],
    estado: ['VIGENTE', [Validators.required]]
  });

  ngOnInit(): void {
    this.cargarDocumentos();
  }

  formatFileSize(bytes?: number): string {
    if (!bytes || bytes <= 0) return '';
    if (bytes < 1024 * 1024) {
      return `${(bytes / 1024).toFixed(1)} KB`;
    }
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  }

  async cargarDocumentos(): Promise<void> {
    this.isLoading.set(true);
    try {
      const list = await this.docsService.getDocumentos();
      this.documentos.set(list);
    } catch (e: any) {
      this.snackBar.open('Error al cargar documentos: ' + e.message, 'Cerrar', { duration: 4000 });
    } finally {
      this.isLoading.set(false);
    }
  }

  toggleForm(doc?: RecordModel): void {
    if (doc) {
      this.editingId.set(doc.id);
      this.form.patchValue({
        numero: doc['numero'] || '',
        tipo_documento: doc['tipo_documento'] || 'RESOLUCION DIRECTORAL REGIONAL',
        fecha_emision: doc['fecha_emision'] ? doc['fecha_emision'].split('T')[0] : '',
        asunto: doc['asunto'] || '',
        estado: doc['estado'] || 'VIGENTE'
      });
      this.selectedFileName.set(doc['archivo'] ? 'Archivo adjunto existente' : '');
      this.selectedFileSize.set('');
      this.showForm.set(true);
    } else {
      this.editingId.set(null);
      this.form.reset({
        numero: '',
        tipo_documento: 'RESOLUCION DIRECTORAL REGIONAL',
        fecha_emision: new Date().toISOString().split('T')[0],
        asunto: '',
        estado: 'VIGENTE'
      });
      this.selectedFile = null;
      this.selectedFileName.set('');
      this.selectedFileSize.set('');
      this.showForm.set(!this.showForm());
    }
  }

  onFileSelected(event: any): void {
    const file = event.target.files[0];
    if (file) {
      const sizeStr = this.formatFileSize(file.size);
      const MAX_SIZE = this.configService.getMaxFileSizeBytes();
      const maxMB = this.configService.maxFileUploadMB();
      if (file.size > MAX_SIZE) {
        this.snackBar.open(`¡Atención! El archivo "${file.name}" pesa ${sizeStr}, lo cual supera el límite configurado de ${maxMB} MB.`, 'Cerrar', { duration: 6000 });
        event.target.value = '';
        this.selectedFile = null;
        this.selectedFileName.set('');
        this.selectedFileSize.set('');
        return;
      }
      this.selectedFile = file;
      this.selectedFileName.set(file.name);
      this.selectedFileSize.set(sizeStr);
    }
  }

  async guardar(): Promise<void> {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.isSaving.set(true);
    try {
      const val = this.form.value;
      const data: DocumentoDesignacionData = {
        numero: val.numero,
        tipo_documento: val.tipo_documento,
        fecha_emision: val.fecha_emision,
        asunto: val.asunto,
        estado: val.estado
      };

      if (this.editingId()) {
        await this.docsService.updateDocumento(this.editingId()!, data, this.selectedFile || undefined);
        this.snackBar.open('Documento actualizado correctamente', 'OK', { duration: 3000 });
      } else {
        await this.docsService.createDocumento(data, this.selectedFile || undefined);
        this.snackBar.open('Documento registrado correctamente', 'OK', { duration: 3000 });
      }

      this.showForm.set(false);
      this.editingId.set(null);
      this.selectedFile = null;
      this.selectedFileName.set('');
      await this.cargarDocumentos();
    } catch (e: any) {
      console.error('Error detallado al guardar documento:', e);
      if (e?.status === 413 || String(e?.message).includes('413')) {
        this.snackBar.open('El servidor web (NGINX/PocketBase) rechazó el archivo por tamaño (Error 413). Suba un PDF comprimido o configure client_max_body_size en NGINX.', 'Cerrar', { duration: 7000 });
      } else if (e?.data?.data) {
        const details = Object.entries(e.data.data)
          .map(([k, v]: any) => `${k}: ${v?.message || JSON.stringify(v)}`)
          .join('; ');
        this.snackBar.open(`Error en validación de campos: ${details}`, 'Cerrar', { duration: 6000 });
      } else {
        this.snackBar.open('Error al guardar documento: ' + (e?.data?.message || e.message || 'Error de conexión'), 'Cerrar', { duration: 5000 });
      }
    } finally {
      this.isSaving.set(false);
    }
  }

  async eliminar(doc: RecordModel): Promise<void> {
    if (confirm(`¿Está seguro de eliminar el documento ${doc['numero']}?`)) {
      try {
        await this.docsService.deleteDocumento(doc.id);
        this.snackBar.open('Documento eliminado', 'Cerrar', { duration: 3000 });
        await this.cargarDocumentos();
      } catch (e: any) {
        this.snackBar.open('Error al eliminar: ' + e.message, 'Cerrar', { duration: 4000 });
      }
    }
  }

  getFileUrl(doc: RecordModel): string {
    if (doc && doc['archivo']) {
      return this.docsService.getFileUrl(doc, doc['archivo']);
    }
    return '';
  }

  verArchivo(doc: RecordModel): void {
    const url = this.getFileUrl(doc);
    if (url) {
      window.open(url, '_blank');
    }
  }
}
