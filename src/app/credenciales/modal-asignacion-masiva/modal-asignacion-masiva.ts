import { Component, Inject, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatSelectModule } from '@angular/material/select';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatSnackBar } from '@angular/material/snack-bar';
import { RecordModel } from 'pocketbase';
import { DocumentosDesignacionService } from '../../core/services/documentos-designacion.service';
import { OficinasService } from '../../core/services/oficinas.service';
import { CredencialesService } from '../../core/services/credenciales.service';

export interface ModalAsignacionMasivaData {
  selectedIds: string[];
}

@Component({
  selector: 'app-modal-asignacion-masiva',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    MatDialogModule,
    MatButtonModule,
    MatIconModule,
    MatFormFieldModule,
    MatSelectModule,
    MatProgressBarModule
  ],
  template: `
    <h2 mat-dialog-title class="dialog-header">
      <mat-icon color="primary">assignment_turned_in</mat-icon>
      Asignación Masiva ({{ data.selectedIds.length }} Seleccionado{{ data.selectedIds.length > 1 ? 's' : '' }})
    </h2>

    <mat-dialog-content class="dialog-body">
      <p class="description">
        Seleccione el <strong>Documento de Designación / Resolución</strong> y/o la <strong>Oficina Institucional</strong> que desea asignar a los {{ data.selectedIds.length }} trabajadores seleccionados.
      </p>

      <form [formGroup]="form">
        <!-- Selector de Documento de Designación -->
        <mat-form-field appearance="outline" class="w-100">
          <mat-label>Documento de Designación / Resolución</mat-label>
          <mat-select formControlName="documento_designacion">
            <mat-option value="KEEP">-- (No Modificar) --</mat-option>
            <mat-option value="CLEAR">-- [Quitar Documento] --</mat-option>
            @for (doc of documentos(); track doc.id) {
              <mat-option [value]="doc.id">
                {{ doc['tipo_documento'] || 'RESOLUCION' }} N° {{ doc['numero'] }} - {{ doc['asunto'] || 'Sin asunto' }}
              </mat-option>
            }
          </mat-select>
          <mat-icon matPrefix>description</mat-icon>
        </mat-form-field>

        <!-- Selector de Oficina -->
        <mat-form-field appearance="outline" class="w-100">
          <mat-label>Oficina / Dirección Institucional</mat-label>
          <mat-select formControlName="oficina">
            <mat-option value="KEEP">-- (No Modificar) --</mat-option>
            <mat-option value="CLEAR">-- [Quitar Oficina] --</mat-option>
            @for (ofic of oficinas(); track ofic.id) {
              <mat-option [value]="ofic.id">
                {{ ofic['nombre'] }} {{ ofic['codigo'] ? '(' + ofic['codigo'] + ')' : '' }}
              </mat-option>
            }
          </mat-select>
          <mat-icon matPrefix>domain</mat-icon>
        </mat-form-field>
      </form>

      <mat-progress-bar *ngIf="isLoading()" mode="indeterminate" style="margin-top: 12px;"></mat-progress-bar>
    </mat-dialog-content>

    <mat-dialog-actions align="end">
      <button mat-button (click)="dialogRef.close(false)" [disabled]="isLoading()">Cancelar</button>
      <button mat-raised-button color="primary" (click)="guardar()" [disabled]="isLoading()">
        <mat-icon>save</mat-icon>
        Aplicar a {{ data.selectedIds.length }} Trabajadores
      </button>
    </mat-dialog-actions>
  `,
  styles: [`
    .dialog-header {
      display: flex;
      align-items: center;
      gap: 10px;
      margin: 0;
      padding: 20px 24px 10px;
      font-size: 1.2rem;
      font-weight: 700;
    }
    .dialog-body {
      padding: 10px 24px 20px;
      display: flex;
      flex-direction: column;
      gap: 12px;
      .description {
        color: #64748b;
        font-size: 0.9rem;
        margin: 0 0 8px 0;
      }
    }
    .w-100 { width: 100%; }
  `]
})
export class ModalAsignacionMasiva implements OnInit {
  private fb = inject(FormBuilder);
  private docsService = inject(DocumentosDesignacionService);
  private oficinasService = inject(OficinasService);
  private credencialesService = inject(CredencialesService);
  private snackBar = inject(MatSnackBar);
  dialogRef = inject(MatDialogRef<ModalAsignacionMasiva>);

  documentos = signal<RecordModel[]>([]);
  oficinas = signal<RecordModel[]>([]);
  isLoading = signal(false);

  form = this.fb.group({
    documento_designacion: ['KEEP'],
    oficina: ['KEEP']
  });

  constructor(@Inject(MAT_DIALOG_DATA) public data: ModalAsignacionMasivaData) {}

  async ngOnInit(): Promise<void> {
    try {
      const listDocs = await this.docsService.getDocumentos();
      this.documentos.set(listDocs);
    } catch (e) {}

    try {
      const listOfic = await this.oficinasService.getOficinas();
      this.oficinas.set(listOfic);
    } catch (e) {}
  }

  async guardar(): Promise<void> {
    const { documento_designacion, oficina } = this.form.value;

    if (documento_designacion === 'KEEP' && oficina === 'KEEP') {
      this.snackBar.open('No ha seleccionado ninguna modificación.', 'Cerrar', { duration: 3000 });
      return;
    }

    this.isLoading.set(true);
    let actualizados = 0;

    try {
      for (const id of this.data.selectedIds) {
        const payload: any = {};
        if (documento_designacion !== 'KEEP') {
          payload.documento_designacion = documento_designacion === 'CLEAR' ? '' : documento_designacion;
        }
        if (oficina !== 'KEEP') {
          payload.oficina = oficina === 'CLEAR' ? '' : oficina;
        }

        await this.credencialesService.updateCredencial(id, payload);
        actualizados++;
      }

      this.snackBar.open(`¡Asignación masiva exitosa en ${actualizados} trabajadores!`, 'OK', { duration: 4000 });
      this.dialogRef.close(true);
    } catch (e: any) {
      console.error('Error en asignación masiva:', e);
      this.snackBar.open(`Error en la asignación masiva: ${e.message}`, 'Cerrar', { duration: 5000 });
    } finally {
      this.isLoading.set(false);
    }
  }
}
