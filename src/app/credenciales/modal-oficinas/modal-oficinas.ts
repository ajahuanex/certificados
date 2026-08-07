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
import { OficinasService, OficinaData } from '../../core/services/oficinas.service';
import { RecordModel } from 'pocketbase';

@Component({
  selector: 'app-modal-oficinas',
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
  templateUrl: './modal-oficinas.html',
  styleUrl: './modal-oficinas.scss'
})
export class ModalOficinas implements OnInit {
  private fb = inject(FormBuilder);
  private oficinasService = inject(OficinasService);
  private snackBar = inject(MatSnackBar);
  public dialogRef = inject(MatDialogRef<ModalOficinas>);

  isLoading = signal(true);
  isSaving = signal(false);
  showForm = signal(false);
  editingId = signal<string | null>(null);

  oficinas = signal<RecordModel[]>([]);
  displayedColumns: string[] = ['codigo', 'nombre', 'descripcion', 'estado', 'acciones'];

  form: FormGroup = this.fb.group({
    nombre: ['', [Validators.required, Validators.minLength(3)]],
    codigo: [''],
    descripcion: [''],
    estado: ['ACTIVO', [Validators.required]]
  });

  ngOnInit(): void {
    this.cargarOficinas();
  }

  async cargarOficinas(): Promise<void> {
    this.isLoading.set(true);
    try {
      const list = await this.oficinasService.getOficinas();
      this.oficinas.set(list);
    } catch (e: any) {
      this.snackBar.open('Error al cargar oficinas: ' + e.message, 'Cerrar', { duration: 4000 });
    } finally {
      this.isLoading.set(false);
    }
  }

  toggleForm(ofic?: RecordModel): void {
    if (ofic) {
      this.editingId.set(ofic.id);
      this.form.patchValue({
        nombre: ofic['nombre'] || '',
        codigo: ofic['codigo'] || '',
        descripcion: ofic['descripcion'] || '',
        estado: ofic['estado'] || 'ACTIVO'
      });
      this.showForm.set(true);
    } else {
      this.editingId.set(null);
      this.form.reset({
        nombre: '',
        codigo: '',
        descripcion: '',
        estado: 'ACTIVO'
      });
      this.showForm.set(!this.showForm());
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
      const data: OficinaData = {
        nombre: val.nombre,
        codigo: val.codigo,
        descripcion: val.descripcion,
        estado: val.estado
      };

      if (this.editingId()) {
        await this.oficinasService.updateOficina(this.editingId()!, data);
        this.snackBar.open('Oficina actualizada correctamente', 'OK', { duration: 3000 });
      } else {
        await this.oficinasService.createOficina(data);
        this.snackBar.open('Oficina registrada correctamente', 'OK', { duration: 3000 });
      }

      this.showForm.set(false);
      this.editingId.set(null);
      await this.cargarOficinas();
    } catch (e: any) {
      this.snackBar.open('Error al guardar oficina: ' + e.message, 'Cerrar', { duration: 4000 });
    } finally {
      this.isSaving.set(false);
    }
  }

  async eliminar(ofic: RecordModel): Promise<void> {
    if (confirm(`¿Está seguro de eliminar la oficina "${ofic['nombre']}"?`)) {
      try {
        await this.oficinasService.deleteOficina(ofic.id);
        this.snackBar.open('Oficina eliminada', 'Cerrar', { duration: 3000 });
        await this.cargarOficinas();
      } catch (e: any) {
        this.snackBar.open('Error al eliminar oficina: ' + e.message, 'Cerrar', { duration: 4000 });
      }
    }
  }
}
