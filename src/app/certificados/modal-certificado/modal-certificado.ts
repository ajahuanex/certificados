import { Component, Inject, inject, signal, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogRef, MatDialogModule } from '@angular/material/dialog';
import { RecordModel } from 'pocketbase';
import { CertificadosService } from '../../core/services/certificados.service';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatSnackBar } from '@angular/material/snack-bar';

@Component({
  selector: 'app-modal-certificado',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    MatDialogModule,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
    MatIconModule
  ],
  templateUrl: './modal-certificado.html',
  styleUrl: './modal-certificado.scss'
})
export class ModalCertificado implements OnInit {
  private fb = inject(FormBuilder);
  private certificadosService = inject(CertificadosService);
  private snackBar = inject(MatSnackBar);
  dialogRef = inject(MatDialogRef<ModalCertificado>);

  isLoading = signal<boolean>(false);
  selectedFile: File | null = null;

  form = this.fb.group({
    dni: ['', [Validators.required, Validators.pattern(/^[0-9]{8}$/)]],
    nombre_completo: ['', [Validators.required, Validators.minLength(3)]],
    actividad: ['', Validators.required],
    fecha: ['', Validators.required],
    numero: ['', Validators.required],
    url_externa: ['']
  });

  constructor(@Inject(MAT_DIALOG_DATA) public data: RecordModel | null) {}

  ngOnInit() {
    if (this.data) {
      this.form.patchValue({
        dni: this.data['dni'],
        nombre_completo: this.data['nombre_completo'],
        actividad: this.data['actividad'],
        fecha: this.data['fecha']?.split('T')[0],
        numero: this.data['numero'],
        url_externa: this.data['url_externa']
      });
    }
  }

  onFileSelected(event: any) {
    const file = event.target.files[0];
    if (file) {
      this.selectedFile = file;
    }
  }

  async onSubmit() {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.isLoading.set(true);
    try {
      const val = this.form.getRawValue();
      const payload: any = {
        ...val,
        archivo: this.selectedFile
      };

      await this.certificadosService.createCertificado(payload);
      this.snackBar.open('Certificado guardado', 'Cerrar', { duration: 3000 });
      this.dialogRef.close(true);
    } catch (e: any) {
      this.snackBar.open('Error al guardar: ' + e.message, 'Cerrar', { duration: 4000 });
    } finally {
      this.isLoading.set(false);
    }
  }
}
