import { Component, Inject, inject, signal, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogRef, MatDialogModule } from '@angular/material/dialog';
import { RecordModel } from 'pocketbase';
import { CertificadosService, Evento } from '../../core/services/certificados.service';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatSnackBar } from '@angular/material/snack-bar';
import { MatSelectModule } from '@angular/material/select';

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
    MatIconModule,
    MatSelectModule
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
  eventos = signal<Evento[]>([]);

  form = this.fb.group({
    dni: ['', [Validators.required, Validators.pattern(/^[0-9]{8}$/)]],
    nombre_completo: ['', [Validators.required, Validators.minLength(3)]],
    evento: ['', Validators.required],
    fecha: ['', Validators.required],
    numero: ['', Validators.required],
    url_externa: ['']
  });

  constructor(@Inject(MAT_DIALOG_DATA) public data: RecordModel | null) {}

  async ngOnInit() {
    this.isLoading.set(true);
    try {
      const evs = await this.certificadosService.getEventos();
      this.eventos.set(evs);
    } catch (e: any) {
      console.error('Error al cargar eventos en el modal:', e);
      this.snackBar.open('Error al cargar eventos/cursos', 'Cerrar', { duration: 3000 });
    } finally {
      this.isLoading.set(false);
    }

    if (this.data) {
      this.form.patchValue({
        dni: this.data['dni'],
        nombre_completo: this.data['nombre_completo'],
        evento: this.data['evento'],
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

      // Buscar el nombre del evento seleccionado para guardarlo también en el campo de texto 'actividad' por compatibilidad
      const selectedEvent = this.eventos().find(e => e.id === val.evento);
      const actividadName = selectedEvent ? selectedEvent.nombre : '';

      const payload: any = {
        ...val,
        actividad: actividadName,
        archivo: this.selectedFile
      };

      if (this.data) {
        // Actualizar certificado existente
        await this.certificadosService.updateCertificado(this.data.id, payload);
        this.snackBar.open('Certificado actualizado', 'Cerrar', { duration: 3000 });
      } else {
        // Crear nuevo certificado
        await this.certificadosService.createCertificado(payload);
        this.snackBar.open('Certificado guardado', 'Cerrar', { duration: 3000 });
      }
      this.dialogRef.close(true);
    } catch (e: any) {
      this.snackBar.open('Error al guardar: ' + e.message, 'Cerrar', { duration: 4000 });
    } finally {
      this.isLoading.set(false);
    }
  }
}
