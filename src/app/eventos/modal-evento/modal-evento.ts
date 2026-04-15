import { Component, Inject, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatDialogRef, MAT_DIALOG_DATA, MatDialogModule } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatSnackBar } from '@angular/material/snack-bar';
import { CertificadosService, Evento } from '../../core/services/certificados.service';

@Component({
  selector: 'app-modal-evento',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, MatDialogModule, MatFormFieldModule, MatInputModule, MatButtonModule],
  templateUrl: './modal-evento.html',
  styleUrl: './modal-evento.scss'
})
export class ModalEvento implements OnInit {
  private fb = inject(FormBuilder);
  private certificadosService = inject(CertificadosService);
  private snackBar = inject(MatSnackBar);

  form: FormGroup;
  isEdit = false;
  loading = false;

  constructor(
    public dialogRef: MatDialogRef<ModalEvento>,
    @Inject(MAT_DIALOG_DATA) public data: Evento | null
  ) {
    this.form = this.fb.group({
      nombre: ['', Validators.required],
      descripcion: [''],
      fecha_evento: ['', Validators.required],
      organizador: [''],
      horas_cronologicas: [null]
    });
  }

  ngOnInit() {
    if (this.data) {
      this.isEdit = true;
      this.form.patchValue(this.data);
      // Ensure date maps to yyyy-MM-dd if it's a full ISO string
      let dateRaw = this.data.fecha_evento;
      if (dateRaw && dateRaw.includes(' ')) dateRaw = dateRaw.split(' ')[0];
      this.form.patchValue({ fecha_evento: dateRaw });
    }
  }

  async save() {
    if (this.form.invalid) return;
    this.loading = true;
    try {
      const payload = this.form.value;
      // Convert date string if necessarily to an ISO format that pb wants
      if (payload.fecha_evento) {
          payload.fecha_evento = new Date(payload.fecha_evento).toISOString();
      }

      if (this.isEdit && this.data) {
        await this.certificadosService.updateEvento(this.data.id, payload);
        this.snackBar.open('Evento actualizado correctamente', 'Cerrar', { duration: 3000 });
      } else {
        await this.certificadosService.createEvento(payload);
        this.snackBar.open('Evento creado correctamente', 'Cerrar', { duration: 3000 });
      }
      this.dialogRef.close(true);
    } catch (e: any) {
      this.snackBar.open('Error al guardar: ' + e.message, 'Cerrar', { duration: 4000 });
    } finally {
      this.loading = false;
    }
  }
}

