import { Component, Inject, inject, signal, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogRef, MatDialogModule } from '@angular/material/dialog';
import { RecordModel } from 'pocketbase';
import { CredencialesService, CredencialData } from '../../core/services/credenciales.service';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatSnackBar } from '@angular/material/snack-bar';
import { MatSelectModule } from '@angular/material/select';

@Component({
  selector: 'app-modal-credencial',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    MatDialogModule,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
    MatIconModule,
    MatSelectModule
  ],
  templateUrl: './modal-credencial.html',
  styleUrl: './modal-credencial.scss'
})
export class ModalCredencial implements OnInit {
  private fb = inject(FormBuilder);
  private credencialesService = inject(CredencialesService);
  private snackBar = inject(MatSnackBar);
  dialogRef = inject(MatDialogRef<ModalCredencial>);

  isLoading = signal<boolean>(false);
  selectedFile: File | null = null;
  photoPreview = signal<string | null>(null);

  form = this.fb.group({
    dni: ['', [Validators.required, Validators.pattern(/^[0-9]{8}$/)]],
    nombre_apellidos: ['', [Validators.required, Validators.minLength(3)]],
    cargo: ['', [Validators.required]],
    periodo: ['2026', [Validators.required]],
    celular: [''],
    direccion: ['Jr. Lima #994'],
    estado: ['VIGENTE', [Validators.required]]
  });

  constructor(@Inject(MAT_DIALOG_DATA) public data: RecordModel | null) {}

  ngOnInit(): void {
    if (this.data) {
      this.form.patchValue({
        dni: this.data['dni'] || '',
        nombre_apellidos: this.data['nombre_apellidos'] || '',
        cargo: this.data['cargo'] || '',
        periodo: this.data['periodo'] || '2026',
        celular: this.data['celular'] || '',
        direccion: this.data['direccion'] || 'Jr. Lima #994',
        estado: this.data['estado'] || 'VIGENTE'
      });

      if (this.data['foto']) {
        this.photoPreview.set(this.credencialesService.getFileUrl(this.data, this.data['foto']));
      }
    }
  }

  onFileSelected(event: any): void {
    const file = event.target.files[0];
    if (file) {
      this.selectedFile = file;
      const reader = new FileReader();
      reader.onload = () => {
        this.photoPreview.set(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  }

  async onSubmit(): Promise<void> {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.isLoading.set(true);
    try {
      const val = this.form.getRawValue();
      const payload: CredencialData = {
        dni: val.dni!,
        nombre_apellidos: val.nombre_apellidos!,
        cargo: val.cargo!,
        periodo: val.periodo!,
        celular: val.celular || '',
        direccion: val.direccion || '',
        estado: val.estado as any
      };

      if (this.data) {
        await this.credencialesService.updateCredencial(this.data.id, payload, this.selectedFile || undefined);
        this.snackBar.open('Credencial actualizada exitosamente', 'Cerrar', { duration: 3000 });
      } else {
        await this.credencialesService.createCredencial(payload, this.selectedFile || undefined);
        this.snackBar.open('Credencial creada exitosamente', 'Cerrar', { duration: 3000 });
      }
      this.dialogRef.close(true);
    } catch (e: any) {
      console.error('Error al guardar credencial:', e);
      this.snackBar.open('Error al guardar: ' + (e.message || 'Error desconocido'), 'Cerrar', { duration: 4000 });
    } finally {
      this.isLoading.set(false);
    }
  }
}
