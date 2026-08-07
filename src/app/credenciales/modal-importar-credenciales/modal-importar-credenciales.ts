import { Component, inject, signal, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatDialogRef, MatDialogModule } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { MatSelectModule } from '@angular/material/select';
import { MatFormFieldModule } from '@angular/material/form-field';
import { CredencialesService, CredencialData } from '../../core/services/credenciales.service';
import { DocumentosDesignacionService } from '../../core/services/documentos-designacion.service';
import { OficinasService } from '../../core/services/oficinas.service';
import { RecordModel } from 'pocketbase';
import * as XLSX from 'xlsx';

export interface ImportErrorLog {
  row: number;
  dni: string;
  nombre?: string;
  reason: string;
}

@Component({
  selector: 'app-modal-importar-credenciales',
  standalone: true,
  imports: [
    CommonModule,
    MatDialogModule,
    MatButtonModule,
    MatIconModule,
    MatProgressBarModule,
    MatSnackBarModule,
    MatSelectModule,
    MatFormFieldModule
  ],
  templateUrl: './modal-importar-credenciales.html',
  styleUrl: './modal-importar-credenciales.scss'
})
export class ModalImportarCredenciales implements OnInit {
  private credencialesService = inject(CredencialesService);
  private docsService = inject(DocumentosDesignacionService);
  private oficinasService = inject(OficinasService);
  private snackBar = inject(MatSnackBar);
  dialogRef = inject(MatDialogRef<ModalImportarCredenciales>);

  isImporting = signal<boolean>(false);
  importProgress = signal<number>(0);
  importResult = signal<{ created: number; updated: number; error: number } | null>(null);
  selectedFileName = signal<string | null>(null);

  documentos = signal<RecordModel[]>([]);
  selectedDocumentoId = signal<string>('');

  oficinas = signal<RecordModel[]>([]);
  selectedOficinaId = signal<string>('');

  headerError = signal<string | null>(null);
  pauseReason = signal<string | null>(null);
  errorLogs = signal<ImportErrorLog[]>([]);
  showErrorDetails = signal<boolean>(false);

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

  async onFileSelected(event: any): Promise<void> {
    const file = event.target.files[0];
    if (!file) return;

    this.selectedFileName.set(file.name);
    this.isImporting.set(true);
    this.importProgress.set(0);
    this.importResult.set(null);
    this.headerError.set(null);
    this.pauseReason.set(null);
    this.errorLogs.set([]);
    this.showErrorDetails.set(false);

    const reader = new FileReader();
    reader.onload = async (e: any) => {
      try {
        const data = new Uint8Array(e.target.result);
        const workbook = XLSX.read(data, { type: 'array' });
        const firstSheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[firstSheetName];
        
        // Leer filas como objetos
        const jsonData: any[] = XLSX.utils.sheet_to_json(worksheet, { raw: false, defval: '' });

        if (!jsonData || jsonData.length === 0) {
          this.headerError.set('El archivo Excel está vacío o no contiene filas de datos.');
          this.isImporting.set(false);
          return;
        }

        // --- AUTO-CREACIÓN DE LA COLECCIÓN EN CASO NO EXISTA ---
        await this.credencialesService.ensureCredencialesCollection();

        // --- 1. VERIFICACIÓN DE CABECERAS DE COLUMNA ---
        const firstRowKeys = Object.keys(jsonData[0] || {}).map(k => String(k).trim());
        const lowerKeys = firstRowKeys.map(k => k.toLowerCase());

        const dniKeys = ['dni', 'documento', 'nro dni', 'nro_dni', 'dni_operador', 'num_doc', 'cedula'];
        const nombreKeys = ['nombre_apellidos', 'nombres_apellidos', 'nombres y apellidos', 'nombre y apellidos', 'nombre completo', 'nombre', 'nombres', 'apellidos', 'beneficiario', 'titular'];

        const hasDniHeader = lowerKeys.some(k => dniKeys.includes(k));
        const hasNombreHeader = lowerKeys.some(k => nombreKeys.includes(k));

        if (!hasDniHeader || !hasNombreHeader) {
          this.headerError.set(
            `Cabeceras no válidas en el archivo Excel.\n` +
            `Se requiere al menos una columna para DNI (ej: 'DNI') y otra para Nombres (ej: 'NOMBRE_APELLIDOS' o 'NOMBRES' / 'APELLIDOS').\n` +
            `Cabeceras detectadas: [${firstRowKeys.join(', ')}]`
          );
          this.isImporting.set(false);
          return;
        }

        let createdCount = 0;
        let updatedCount = 0;
        let errorCount = 0;
        let consecutiveErrors = 0;
        const MAX_CONSECUTIVE_ERRORS = 5;

        const total = jsonData.length;
        const logs: ImportErrorLog[] = [];

        for (let i = 0; i < total; i++) {
          const row = jsonData[i];
          const excelRowNum = i + 2;

          const getVal = (keys: string[]): string => {
            for (const k of Object.keys(row)) {
              const cleanK = k.trim().toLowerCase();
              if (keys.includes(cleanK) && row[k] !== undefined && row[k] !== null && String(row[k]).trim() !== '') {
                let val = String(row[k]).trim();
                val = val.replace(/\.0+$/, ''); // Remover decimales de celdas formateadas en Excel
                return val;
              }
            }
            return '';
          };

          // 1. Normalizar DNI como Texto de 8 dígitos con ceros a la izquierda
          let dni = getVal(dniKeys);
          if (dni) {
            dni = dni.replace(/\.0+$/, '').trim();
            if (/^\d+$/.test(dni) && dni.length <= 8) {
              dni = dni.padStart(8, '0');
            }
          }

          // 2. Normalizar Nombres y Apellidos
          let nombreApellidos = getVal(['nombre_apellidos', 'nombres_apellidos', 'nombres y apellidos', 'nombre y apellidos', 'nombre completo', 'nombre', 'beneficiario', 'titular']);
          if (!nombreApellidos) {
            const ape = getVal(['apellidos', 'apellido paterno', 'apellido materno', 'apellido']);
            const nom = getVal(['nombres', 'nombre']);
            if (ape || nom) {
              nombreApellidos = `${ape} ${nom}`.trim();
            }
          }

          // Validación previa de fila requerida
          if (!dni || dni.length !== 8 || !nombreApellidos) {
            errorCount++;
            consecutiveErrors++;
            let reason = 'DNI o Nombre inválidos.';
            if (!dni) reason = 'Falta el campo obligatorio DNI.';
            else if (dni.length !== 8) reason = `El DNI debe tener exactamente 8 dígitos (se recibió '${dni}').`;
            else if (!nombreApellidos) reason = 'Falta el campo obligatorio Nombre/Apellidos.';

            logs.push({
              row: excelRowNum,
              dni: dni || 'S/DNI',
              nombre: nombreApellidos || 'S/Nombre',
              reason
            });

            this.errorLogs.set([...logs]);
            this.importProgress.set(Math.round(((i + 1) / total) * 100));

            if (consecutiveErrors >= MAX_CONSECUTIVE_ERRORS) {
              this.pauseReason.set(`Importación pausada automáticamente: Se alcanzaron ${MAX_CONSECUTIVE_ERRORS} errores consecutivos en las primeras filas. Verifique el formato del archivo.`);
              this.showErrorDetails.set(true);
              break;
            }
            continue;
          }

          // 3. Obtener los demás campos opcionales con variante completa de cabeceras
          const cargo = getVal(['cargo', 'puesto', 'función', 'funcion', 'ocupación', 'ocupacion', 'rol', 'actividad']) || 'Servidor Público';
          const periodo = getVal(['periodo', 'período', 'año', 'anio', 'gestión', 'gestion', 'vigencia']) || '2026';
          
          // Extracción ampliada de Celular/Teléfono
          const celular = getVal([
            'celular', 'cel', 'movil', 'móvil', 'telefono', 'teléfono', 'telf', 'telef', 
            'contacto', 'nro celular', 'nro_celular', 'num_celular', 'num celular',
            'celular/contacto', 'celular / contacto', 'telf/celular', 'telf / celular'
          ]);

          const direccion = getVal(['direccion', 'dirección', 'domicilio', 'dir', 'residencia', 'ubicacion', 'ubicación']) || 'Jr. Lima #994';

          let estadoRaw = getVal(['estado', 'condición', 'condicion', 'status']).toUpperCase();
          let estado: 'VIGENTE' | 'EXPIRADO' | 'SUSPENDIDO' | 'INACTIVO' = 'VIGENTE';
          if (estadoRaw.includes('EXP')) estado = 'EXPIRADO';
          else if (estadoRaw.includes('SUSP')) estado = 'SUSPENDIDO';
          else if (estadoRaw.includes('INAC')) estado = 'INACTIVO';

          const userProvidedUuid = getVal(['codigo_uuid', 'uuid', 'código', 'codigo']);
          const codigoUuid = userProvidedUuid || crypto.randomUUID();

          const defaultDocId = this.selectedDocumentoId();
          const docIdFromExcel = getVal(['documento_designacion', 'resolucion', 'doc_designacion', 'documento', 'oficio', 'contrato']);
          const documentoDesignacion = defaultDocId || docIdFromExcel || undefined;

          const defaultOficId = this.selectedOficinaId();
          const oficIdFromExcel = getVal(['oficina', 'direccion_oficina', 'area', 'subdireccion']);
          const oficina = defaultOficId || oficIdFromExcel || undefined;

          try {
            // --- DETECCIÓN DE EXISTENCIA Y ACTUALIZACIÓN (UPSERT) ---
            const existingRecord = await this.credencialesService.findExistingCredencial(
              dni,
              periodo,
              cargo,
              userProvidedUuid || undefined
            );

            if (existingRecord) {
              // ACTUALIZAR REGISTRO EXISTENTE
              await this.credencialesService.updateCredencial(existingRecord.id, {
                dni,
                nombre_apellidos: nombreApellidos.toUpperCase(),
                cargo,
                periodo,
                celular,
                direccion,
                estado,
                documento_designacion: documentoDesignacion,
                oficina: oficina
              });
              updatedCount++;
            } else {
              // CREAR NUEVO REGISTRO
              await this.credencialesService.createCredencial({
                dni,
                nombre_apellidos: nombreApellidos.toUpperCase(),
                cargo,
                periodo,
                celular,
                direccion,
                codigo_uuid: codigoUuid,
                estado,
                documento_designacion: documentoDesignacion,
                oficina: oficina
              });
              createdCount++;
            }

            consecutiveErrors = 0;
          } catch (err: any) {
            errorCount++;
            consecutiveErrors++;
            const detail = this.extractErrorMessage(err);

            logs.push({
              row: excelRowNum,
              dni,
              nombre: nombreApellidos,
              reason: detail
            });
            this.errorLogs.set([...logs]);

            if (consecutiveErrors >= MAX_CONSECUTIVE_ERRORS) {
              this.pauseReason.set(`Importación detenida automáticamente: Se detectaron ${MAX_CONSECUTIVE_ERRORS} errores consecutivos en la base de datos (${detail}). Por favor verifique su sesión y permisos.`);
              this.showErrorDetails.set(true);
              break;
            }
          }

          this.importProgress.set(Math.round(((i + 1) / total) * 100));
        }

        this.importResult.set({ created: createdCount, updated: updatedCount, error: errorCount });

        if (this.pauseReason()) {
          this.snackBar.open('Importación pausada por acumulación de errores', 'Ver Errores', { duration: 6000 });
        } else {
          this.snackBar.open(
            `Proceso finalizado: ${createdCount} creadas, ${updatedCount} actualizadas, ${errorCount} errores`,
            'OK',
            { duration: 6000 }
          );
        }

      } catch (err: any) {
        console.error('Error procesando Excel:', err);
        this.headerError.set('Error crítico al procesar el archivo Excel: ' + (err.message || 'Formato no válido'));
      } finally {
        this.isImporting.set(false);
      }
    };

    reader.readAsArrayBuffer(file);
  }

  private extractErrorMessage(err: any): string {
    if (err?.status === 403) {
      return 'Permiso denegado (HTTP 403): Su usuario en PocketBase no tiene permisos para crear o modificar credenciales.';
    }
    if (err?.status === 401) {
      return 'Sesión expirada (HTTP 401): Por favor vuelva a iniciar sesión en el sistema.';
    }
    if (err?.status === 404) {
      return 'Colección no encontrada (HTTP 404): La tabla "credenciales" no existe en PocketBase.';
    }
    if (err?.data?.data) {
      const details = Object.entries(err.data.data)
        .map(([k, v]: any) => `${k}: ${v?.message || JSON.stringify(v)}`)
        .join('; ');
      if (details) return `Validación fallida en campos (${details})`;
    }
    if (err?.data?.message) return err.data.message;
    if (err?.message && err.message !== 'Something went wrong.') return err.message;
    if (err?.status) return `Error de respuesta PocketBase (Código HTTP ${err.status})`;
    return 'Error al comunicar con la base de datos';
  }

  toggleErrorDetails(): void {
    this.showErrorDetails.update(v => !v);
  }

  downloadTemplate(): void {
    const ws = XLSX.utils.json_to_sheet([
      {
        'DNI': '01224199',
        'NOMBRE_APELLIDOS': 'MAXIMO RAMON QUISPE TURPO',
        'CARGO': 'Sub Director de Licencias',
        'PERIODO': '2026',
        'CELULAR': '990268455',
        'DIRECCION': 'Jr. Lima #994',
        'ESTADO': 'VIGENTE'
      },
      {
        'DNI': '01226573',
        'NOMBRE_APELLIDOS': 'GUILLERMO APAZA POMA',
        'CARGO': 'Área de evaluación Técnica',
        'PERIODO': '2026',
        'CELULAR': '951939695',
        'DIRECCION': 'Jr. Lima #994',
        'ESTADO': 'VIGENTE'
      }
    ]);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Plantilla Credenciales');
    XLSX.writeFile(wb, 'plantilla_importacion_credenciales.xlsx');
  }

  cerrar(): void {
    this.dialogRef.close(this.importResult() !== null);
  }
}
