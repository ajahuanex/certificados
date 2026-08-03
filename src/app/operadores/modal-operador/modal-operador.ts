import { Component, Inject, inject, signal, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { AbstractControl, FormBuilder, ReactiveFormsModule, ValidationErrors, ValidatorFn, Validators } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogRef, MatDialogModule } from '@angular/material/dialog';
import { RecordModel } from 'pocketbase';
import { OperadorService } from '../../core/services/operador.service';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatSelectModule } from '@angular/material/select';
import { MatSnackBar } from '@angular/material/snack-bar';

export const passwordMatchValidator: ValidatorFn = (control: AbstractControl): ValidationErrors | null => {
  const password = control.get('password')?.value;
  const passwordConfirm = control.get('passwordConfirm')?.value;
  if (password || passwordConfirm) {
    return password !== passwordConfirm ? { mustMatch: true } : null;
  }
  return null;
};

@Component({
  selector: 'app-modal-operador',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    MatDialogModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatButtonModule,
    MatIconModule
  ],
  templateUrl: './modal-operador.html',
  styleUrl: './modal-operador.scss'
})
export class ModalOperador implements OnInit {
  private fb = inject(FormBuilder);
  private operadorService = inject(OperadorService);
  private snackBar = inject(MatSnackBar);
  dialogRef = inject(MatDialogRef<ModalOperador>);

  isEditMode = false;
  isLoading = signal<boolean>(false);
  hidePassword = signal<boolean>(true);

  perfiles = ['ADMINISTRADOR', 'OPERADOR', 'CONSULTOR'];

  form = this.fb.group({
    dni: ['', [Validators.required, Validators.pattern(/^[0-9]{8}$/)]],
    nombre: ['', [Validators.required, Validators.minLength(3)]],
    email: ['', [Validators.email]],
    perfil: ['OPERADOR', Validators.required],
    password: ['', [Validators.minLength(8)]],
    passwordConfirm: ['']
  }, { validators: passwordMatchValidator });

  constructor(@Inject(MAT_DIALOG_DATA) public data: RecordModel | null) {
    if (data) {
      this.isEditMode = true;
      this.form.patchValue({
        dni: data['dni'],
        nombre: data['nombre'],
        email: data['email'],
        perfil: data['perfil'] || 'OPERADOR'
      });
    } else {
      this.form.controls.password.setValidators([Validators.required, Validators.minLength(8)]);
      this.form.controls.passwordConfirm.setValidators([Validators.required]);
    }
  }

  ngOnInit() {}

  async onSubmit() {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.isLoading.set(true);

    try {
      const val = this.form.getRawValue();
      let payloadEmail = val.email;
      if (!payloadEmail || payloadEmail.trim() === '') {
        payloadEmail = `${val.dni}@drtc.gob.pe`;
      }

      const payload: any = {
        username: val.dni!, // PocketBase Auth requires a unique username
        dni: val.dni!,
        nombre: val.nombre!.toUpperCase(),
        email: payloadEmail.toLowerCase(),
        perfil: val.perfil!,
        emailVisibility: true
      };

      if (!this.isEditMode) {
        payload.password = val.password || 'password123';
        payload.passwordConfirm = val.passwordConfirm || 'password123';
      }

      if (this.isEditMode) {
        await this.operadorService.updateOperador(this.data!.id, payload);
        
        // Si el administrador escribió una nueva contraseña manualmente, forzamos el cambio en el backend
        if (val.password && val.password.trim().length > 0) {
           await this.operadorService.forcePasswordReset(this.data!.id, val.password);
           this.snackBar.open('Operador actualizado (Contraseña reestablecida)', 'Cerrar', { duration: 4000 });
        } else {
           this.snackBar.open('Operador actualizado', 'Cerrar', { duration: 3000 });
        }
      } else {
        await this.operadorService.createOperador(payload);
        this.snackBar.open('Operador creado', 'Cerrar', { duration: 3000 });
      }

      this.dialogRef.close(true);
    } catch (e: any) {
      // Log full PocketBase error detail to help debug 400 errors
      console.error('Full PocketBase error:', JSON.stringify(e?.data ?? e, null, 2));
      const detail = e?.data?.data 
        ? Object.entries(e.data.data).map(([k, v]: any) => `${k}: ${v?.message}`).join(' | ')
        : e?.message || 'Error desconocido';
      this.snackBar.open('Error al guardar: ' + detail, 'Cerrar', { duration: 6000 });
    } finally {
      this.isLoading.set(false);
    }
  }
}
