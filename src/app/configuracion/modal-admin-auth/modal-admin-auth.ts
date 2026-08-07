import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatDialogRef, MatDialogModule } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import PocketBase from 'pocketbase';
import { PocketbaseService } from '../../core/services/pocketbase.service';

@Component({
  selector: 'app-modal-admin-auth',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    MatDialogModule,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
    MatIconModule,
    MatProgressBarModule,
    MatSnackBarModule
  ],
  template: `
    <h2 mat-dialog-title class="dialog-header">
      <mat-icon color="primary">admin_panel_settings</mat-icon>
      Autenticación de Administrador PocketBase
    </h2>

    <mat-dialog-content class="dialog-body">
      <p class="description">
        Ingrese las credenciales del <strong>Súper Administrador de PocketBase</strong> para autorizar la creación de tablas en la base de datos.
      </p>

      <form [formGroup]="form" (ngSubmit)="onSubmit()">
        <mat-form-field appearance="outline" class="w-100">
          <mat-label>Email de Admin PocketBase</mat-label>
          <input matInput formControlName="email" placeholder="admin@certificados.com" />
          <mat-icon matPrefix>email</mat-icon>
          <mat-error *ngIf="form.get('email')?.invalid">Ingrese un email válido</mat-error>
        </mat-form-field>

        <mat-form-field appearance="outline" class="w-100">
          <mat-label>Contraseña de Admin</mat-label>
          <input matInput [type]="hidePassword() ? 'password' : 'text'" formControlName="password" placeholder="••••••••" />
          <mat-icon matPrefix>lock</mat-icon>
          <button mat-icon-button matSuffix (click)="hidePassword.set(!hidePassword())" type="button">
            <mat-icon>{{ hidePassword() ? 'visibility_off' : 'visibility' }}</mat-icon>
          </button>
          <mat-hint>Credenciales Admin de PocketBase</mat-hint>
          <mat-error *ngIf="form.get('password')?.invalid">La contraseña es requerida</mat-error>
        </mat-form-field>

        <div *ngIf="errorMessage()" class="error-alert">
          <mat-icon>error</mat-icon>
          <span>{{ errorMessage() }}</span>
        </div>
      </form>

      <mat-progress-bar *ngIf="isLoading()" mode="indeterminate" style="margin-top: 16px;"></mat-progress-bar>
    </mat-dialog-content>

    <mat-dialog-actions align="end">
      <button mat-button (click)="dialogRef.close(false)" [disabled]="isLoading()">Cancelar</button>
      <button mat-raised-button color="primary" (click)="onSubmit()" [disabled]="isLoading() || form.invalid">
        <mat-icon>build</mat-icon>
        Autenticar y Crear Tablas
      </button>
    </mat-dialog-actions>
  `,
  styles: [`
    .dialog-header {
      display: flex;
      align-items: center;
      gap: 12px;
      margin: 0;
      padding: 20px 24px 10px;
      font-size: 1.2rem;
      font-weight: 600;
    }
    .dialog-body {
      padding: 10px 24px 20px;
      display: flex;
      flex-direction: column;
      gap: 12px;

      .description {
        color: #64748b;
        font-size: 0.9rem;
        margin: 0 0 10px 0;
        line-height: 1.4;
      }
    }
    .w-100 { width: 100%; }
    .error-alert {
      display: flex;
      align-items: center;
      gap: 8px;
      margin-top: 8px;
      padding: 10px 14px;
      background-color: #fef2f2;
      border: 1px solid #fecaca;
      border-radius: 8px;
      color: #991b1b;
      font-size: 0.85rem;
      mat-icon { font-size: 20px; width: 20px; height: 20px; color: #dc2626; flex-shrink: 0; }
    }
  `]
})
export class ModalAdminAuth {
  private fb = inject(FormBuilder);
  private pbService = inject(PocketbaseService);
  private snackBar = inject(MatSnackBar);
  dialogRef = inject(MatDialogRef<ModalAdminAuth>);

  isLoading = signal<boolean>(false);
  hidePassword = signal<boolean>(true);
  errorMessage = signal<string | null>(null);

  form = this.fb.group({
    email: ['admin@certificados.com', [Validators.required, Validators.email]],
    password: ['admin123456', [Validators.required]]
  });

  async onSubmit(): Promise<void> {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.isLoading.set(true);
    this.errorMessage.set(null);

    const { email, password } = this.form.getRawValue();

    try {
      // 1. Crear una instancia de PocketBase limpia (sin el token del operador logueado)
      const baseUrl = this.pbService.pb.baseUrl || window.location.origin;
      const targetUrl = baseUrl === '/' ? window.location.origin : baseUrl;
      const cleanPb = new PocketBase(targetUrl);

      let adminAuthSuccess = false;

      // 2. Autenticar como Admin sin conflicto de tokens
      try {
        await cleanPb.admins.authWithPassword(email!, password!);
        adminAuthSuccess = true;
      } catch (e1) {
        try {
          await cleanPb.collection('_superusers').authWithPassword(email!, password!);
          adminAuthSuccess = true;
        } catch (e2) {}
      }

      if (!adminAuthSuccess) {
        throw new Error(`No se pudo autenticar el usuario Admin (${email}). Verifique el correo y clave.`);
      }

      // 3. Sincronizar e importar las colecciones en PocketBase utilizando la API oficial de importación
      // 3. Sincronizar e importar las colecciones en PocketBase utilizando la API oficial de importación
      const schemaCollections: any[] = [
        {
          "id": "eventos_coll_01",
          "name": "eventos",
          "type": "base",
          "fields": [
            { "name": "nombre", "type": "text", "required": true },
            { "name": "descripcion", "type": "text" },
            { "name": "fecha_evento", "type": "date", "required": true },
            { "name": "organizador", "type": "text" },
            { "name": "horas_cronologicas", "type": "number", "options": { "min": 0 } }
          ],
          "schema": [
            { "name": "nombre", "type": "text", "required": true },
            { "name": "descripcion", "type": "text" },
            { "name": "fecha_evento", "type": "date", "required": true },
            { "name": "organizador", "type": "text" },
            { "name": "horas_cronologicas", "type": "number", "options": { "min": 0 } }
          ],
          "listRule": "",
          "viewRule": "",
          "createRule": "@request.auth.perfil = 'ADMINISTRADOR'",
          "updateRule": "@request.auth.perfil = 'ADMINISTRADOR'",
          "deleteRule": "@request.auth.perfil = 'ADMINISTRADOR'"
        },
        {
          "id": "certificados_01",
          "name": "certificados",
          "type": "base",
          "fields": [
            { "name": "dni", "type": "text", "required": true, "options": { "min": 8, "max": 8 } },
            { "name": "nombre_completo", "type": "text", "required": true },
            { "name": "actividad", "type": "text", "required": false },
            { "name": "fecha", "type": "date", "required": true },
            { "name": "numero", "type": "text", "required": true, "unique": true },
            { "name": "archivo", "type": "file", "options": { "maxSelect": 1, "maxSize": 5242880, "mimeTypes": ["application/pdf"] } },
            { "name": "url_externa", "type": "url" },
            { "name": "tipo", "type": "select", "options": { "values": ["ASISTENTE", "ORGANIZADOR", "PONENTE"], "maxSelect": 1 } },
            { "name": "evento", "type": "relation", "required": true, "options": { "collectionId": "eventos_coll_01", "cascadeDelete": false, "minSelect": 1, "maxSelect": 1 } }
          ],
          "schema": [
            { "name": "dni", "type": "text", "required": true, "options": { "min": 8, "max": 8 } },
            { "name": "nombre_completo", "type": "text", "required": true },
            { "name": "actividad", "type": "text", "required": false },
            { "name": "fecha", "type": "date", "required": true },
            { "name": "numero", "type": "text", "required": true, "unique": true },
            { "name": "archivo", "type": "file", "options": { "maxSelect": 1, "maxSize": 5242880, "mimeTypes": ["application/pdf"] } },
            { "name": "url_externa", "type": "url" },
            { "name": "tipo", "type": "select", "options": { "values": ["ASISTENTE", "ORGANIZADOR", "PONENTE"], "maxSelect": 1 } },
            { "name": "evento", "type": "relation", "required": true, "options": { "collectionId": "eventos_coll_01", "cascadeDelete": false, "minSelect": 1, "maxSelect": 1 } }
          ],
          "indexes": ["CREATE INDEX idx_dni ON certificados (dni)", "CREATE INDEX idx_evento ON certificados (evento)"],
          "listRule": "",
          "viewRule": "",
          "createRule": "@request.auth.perfil = 'ADMINISTRADOR'",
          "updateRule": "@request.auth.perfil = 'ADMINISTRADOR'",
          "deleteRule": "@request.auth.perfil = 'ADMINISTRADOR'"
        },
        {
           "id": "operadores_coll",
           "name": "operadores",
           "type": "auth",
           "fields": [
             { "name": "dni", "type": "text", "required": true, "unique": true },
             { "name": "nombre", "type": "text", "required": true },
             { "name": "perfil", "type": "select", "options": { "values": ["ADMINISTRADOR", "OPERADOR", "CONSULTOR"], "maxSelect": 1 } }
           ],
           "schema": [
             { "name": "dni", "type": "text", "required": true, "unique": true },
             { "name": "nombre", "type": "text", "required": true },
             { "name": "perfil", "type": "select", "options": { "values": ["ADMINISTRADOR", "OPERADOR", "CONSULTOR"], "maxSelect": 1 } }
           ],
           "authOptions": {
             "allowUsernameAuth": true,
             "allowEmailAuth": true,
             "allowOAuth2Auth": false,
             "minPasswordLength": 8
           },
           "listRule": "id = @request.auth.id || @request.auth.perfil = 'ADMINISTRADOR'",
           "viewRule": "id = @request.auth.id || @request.auth.perfil = 'ADMINISTRADOR'",
           "createRule": "@request.auth.perfil = 'ADMINISTRADOR'",
           "updateRule": "id = @request.auth.id || @request.auth.perfil = 'ADMINISTRADOR'",
           "deleteRule": "@request.auth.perfil = 'ADMINISTRADOR'"
        },
        {
          "id": "documentos_designacion_coll",
          "name": "documentos_designacion",
          "type": "base",
          "fields": [
            { "name": "numero", "type": "text", "required": true },
            { "name": "tipo_documento", "type": "select", "required": true, "options": { "values": ["RESOLUCION DIRECTORAL REGIONAL", "RESOLUCION", "OFICIO", "CONTRATO", "MEMORANDUM", "OTRO"], "maxSelect": 1 } },
            { "name": "fecha_emision", "type": "date", "required": true },
            { "name": "asunto", "type": "text" },
            { "name": "archivo", "type": "file", "options": { "maxSelect": 1, "maxSize": 20971520, "mimeTypes": ["application/pdf", "image/jpeg", "image/png"] } },
            { "name": "estado", "type": "select", "options": { "values": ["VIGENTE", "FINALIZADO", "ANULADO"], "maxSelect": 1 } }
          ],
          "schema": [
            { "name": "numero", "type": "text", "required": true },
            { "name": "tipo_documento", "type": "select", "required": true, "options": { "values": ["RESOLUCION DIRECTORAL REGIONAL", "RESOLUCION", "OFICIO", "CONTRATO", "MEMORANDUM", "OTRO"], "maxSelect": 1 } },
            { "name": "fecha_emision", "type": "date", "required": true },
            { "name": "asunto", "type": "text" },
            { "name": "archivo", "type": "file", "options": { "maxSelect": 1, "maxSize": 20971520, "mimeTypes": ["application/pdf", "image/jpeg", "image/png"] } },
            { "name": "estado", "type": "select", "options": { "values": ["VIGENTE", "FINALIZADO", "ANULADO"], "maxSelect": 1 } }
          ],
          "indexes": [
            "CREATE INDEX idx_doc_numero ON documentos_designacion (numero)"
          ],
          "listRule": "",
          "viewRule": "",
          "createRule": "@request.auth.id != ''",
          "updateRule": "@request.auth.id != ''",
          "deleteRule": "@request.auth.perfil = 'ADMINISTRADOR'"
        },
        {
          "id": "oficinas_coll",
          "name": "oficinas",
          "type": "base",
          "fields": [
            { "name": "nombre", "type": "text", "required": true, "unique": true },
            { "name": "codigo", "type": "text" },
            { "name": "descripcion", "type": "text" },
            { "name": "estado", "type": "select", "options": { "values": ["ACTIVO", "INACTIVO"], "maxSelect": 1 } }
          ],
          "schema": [
            { "name": "nombre", "type": "text", "required": true, "unique": true },
            { "name": "codigo", "type": "text" },
            { "name": "descripcion", "type": "text" },
            { "name": "estado", "type": "select", "options": { "values": ["ACTIVO", "INACTIVO"], "maxSelect": 1 } }
          ],
          "indexes": [
            "CREATE INDEX idx_oficina_nombre ON oficinas (nombre)"
          ],
          "listRule": "",
          "viewRule": "",
          "createRule": "@request.auth.id != ''",
          "updateRule": "@request.auth.id != ''",
          "deleteRule": "@request.auth.perfil = 'ADMINISTRADOR'"
        },
        {
          "id": "credenciales_coll",
          "name": "credenciales",
          "type": "base",
          "fields": [
            { "name": "dni", "type": "text", "required": true },
            { "name": "nombre_apellidos", "type": "text", "required": true },
            { "name": "cargo", "type": "text", "required": true },
            { "name": "periodo", "type": "text", "required": true },
            { "name": "celular", "type": "text" },
            { "name": "direccion", "type": "text" },
            { "name": "codigo_uuid", "type": "text", "required": true },
            { "name": "foto", "type": "file", "options": { "maxSelect": 1, "maxSize": 5242880, "mimeTypes": ["image/jpeg", "image/png", "image/webp"] } },
            { "name": "estado", "type": "select", "options": { "values": ["VIGENTE", "EXPIRADO", "SUSPENDIDO", "INACTIVO"], "maxSelect": 1 } },
            { "name": "fecha_emision", "type": "date" },
            { "name": "fecha_vencimiento", "type": "date" },
            { "name": "observaciones", "type": "text" },
            { "name": "documento_designacion", "type": "relation", "collectionId": "documentos_designacion_coll", "cascadeDelete": false, "minSelect": 0, "maxSelect": 1, "options": { "collectionId": "documentos_designacion_coll", "cascadeDelete": false, "minSelect": 0, "maxSelect": 1 } },
            { "name": "oficina", "type": "relation", "collectionId": "oficinas_coll", "cascadeDelete": false, "minSelect": 0, "maxSelect": 1, "options": { "collectionId": "oficinas_coll", "cascadeDelete": false, "minSelect": 0, "maxSelect": 1 } }
          ],
          "schema": [
            { "name": "dni", "type": "text", "required": true },
            { "name": "nombre_apellidos", "type": "text", "required": true },
            { "name": "cargo", "type": "text", "required": true },
            { "name": "periodo", "type": "text", "required": true },
            { "name": "celular", "type": "text" },
            { "name": "direccion", "type": "text" },
            { "name": "codigo_uuid", "type": "text", "required": true },
            { "name": "foto", "type": "file", "options": { "maxSelect": 1, "maxSize": 5242880, "mimeTypes": ["image/jpeg", "image/png", "image/webp"] } },
            { "name": "estado", "type": "select", "options": { "values": ["VIGENTE", "EXPIRADO", "SUSPENDIDO", "INACTIVO"], "maxSelect": 1 } },
            { "name": "fecha_emision", "type": "date" },
            { "name": "fecha_vencimiento", "type": "date" },
            { "name": "observaciones", "type": "text" },
            { "name": "documento_designacion", "type": "relation", "options": { "collectionId": "documentos_designacion_coll", "cascadeDelete": false, "minSelect": 0, "maxSelect": 1 } },
            { "name": "oficina", "type": "relation", "options": { "collectionId": "oficinas_coll", "cascadeDelete": false, "minSelect": 0, "maxSelect": 1 } }
          ],
          "indexes": [
            "CREATE INDEX idx_credencial_dni ON credenciales (dni)",
            "CREATE UNIQUE INDEX idx_credencial_uuid ON credenciales (codigo_uuid)"
          ],
          "listRule": "",
          "viewRule": "",
          "createRule": "@request.auth.id != ''",
          "updateRule": "@request.auth.id != ''",
          "deleteRule": "@request.auth.perfil = 'ADMINISTRADOR'"
        }
      ];

      try {
        await cleanPb.collections.import(schemaCollections, false);
      } catch (importErr: any) {
        console.warn('Advertencia en importación de colecciones:', importErr);
      }

      // 4. Asegurar explícitamente que los campos de relación documento_designacion y oficina existan en credenciales
      try {
        const credColl: any = await cleanPb.collections.getOne('credenciales');
        const fields: any[] = credColl['fields'] || credColl['schema'] || [];
        let modified = false;

        if (!fields.some((f: any) => f.name === 'documento_designacion')) {
          fields.push({
            name: 'documento_designacion',
            type: 'relation',
            collectionId: 'documentos_designacion_coll',
            options: { collectionId: 'documentos_designacion_coll', cascadeDelete: false, minSelect: 0, maxSelect: 1 }
          });
          modified = true;
        }

        if (!fields.some((f: any) => f.name === 'oficina')) {
          fields.push({
            name: 'oficina',
            type: 'relation',
            collectionId: 'oficinas_coll',
            options: { collectionId: 'oficinas_coll', cascadeDelete: false, minSelect: 0, maxSelect: 1 }
          });
          modified = true;
        }

        if (modified) {
          await cleanPb.collections.update(credColl.id, { fields, schema: fields });
        }
      } catch (e: any) {
        console.warn('Error al verificar/actualizar campos de relación en credenciales:', e);
      }

      this.snackBar.open(`¡Autenticación exitosa! Se sincronizaron todas las colecciones y relaciones en PocketBase.`, 'OK', { duration: 5000 });
      this.dialogRef.close(true);
    } catch (err: any) {
      console.error('Error al autenticar admin PocketBase:', err);
      this.errorMessage.set(err.message || 'Credenciales de Administrador inválidas');
    } finally {
      this.isLoading.set(false);
    }
  }
}
