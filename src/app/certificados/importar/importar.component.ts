import { Component, inject, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatSnackBar } from '@angular/material/snack-bar';
import { MatSelectModule } from '@angular/material/select';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { FormsModule } from '@angular/forms';
import { MatDividerModule } from '@angular/material/divider';
import { CertificadosService, Evento } from '../../core/services/certificados.service';
import * as XLSX from 'xlsx';

@Component({
  selector: 'app-certificados-importar',
  standalone: true,
  imports: [
    CommonModule,
    MatCardModule,
    MatButtonModule,
    MatIconModule,
    MatProgressBarModule,
    MatSelectModule,
    MatFormFieldModule,
    MatInputModule,
    FormsModule,
    MatDividerModule
  ],
  templateUrl: './importar.component.html',
  styleUrl: './importar.component.scss'
})
export class ImportarComponent {
  private certificadosService = inject(CertificadosService);
  private snackBar = inject(MatSnackBar);

  importProgress = signal<number>(0);
  isImporting = signal<boolean>(false);
  importResult = signal<{ success: number, error: number } | null>(null);
  
  eventos = signal<Evento[]>([]);
  searchTerm = signal<string>('');
  filteredEventos = computed(() => {
    const term = this.searchTerm().toLowerCase();
    return this.eventos().filter(e => e.nombre.toLowerCase().includes(term));
  });
  selectedEventoId = signal<string>('');
  isLoadingEventos = signal<boolean>(false);

  async ngOnInit() {
    await this.loadEventos();
  }

  async loadEventos() {
    this.isLoadingEventos.set(true);
    try {
      const data = await this.certificadosService.getEventos();
      this.eventos.set(data);
      if (data.length > 0) {
        this.selectedEventoId.set(data[0].id);
      }
    } catch (err) {
      console.error('Error loading eventos:', err);
    } finally {
      this.isLoadingEventos.set(false);
    }
  }

  async onFileSelected(event: any) {
    const file = event.target.files[0];
    if (!file) return;

    this.isImporting.set(true);
    this.importProgress.set(0);
    this.importResult.set(null);

    const reader = new FileReader();
    reader.onload = async (e: any) => {
      try {
        const data = new Uint8Array(e.target.result);
        const workbook = XLSX.read(data, { type: 'array' });
        const firstSheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[firstSheetName];
        const jsonData: any[] = XLSX.utils.sheet_to_json(worksheet);

        let successCount = 0;
        let errorCount = 0;
        const total = jsonData.length;
        const eventoId = this.selectedEventoId();

        if (!eventoId) {
          this.snackBar.open('Debe seleccionar un evento antes de importar', 'Cerrar', { duration: 4000 });
          this.isImporting.set(false);
          return;
        }

        for (let i = 0; i < total; i++) {
          const row = jsonData[i];
          try {
            const getVal = (keys: string[]) => {
              const key = keys.find(k => row[k] !== undefined);
              return key ? String(row[key]).trim() : '';
            };

            // 1. Dni Normalization (Pad left with 0s to reach 8 digits)
            let rawDni = getVal(['DNI', 'dni', 'Documento', 'Nro DNI']);
            if (rawDni && rawDni.length < 8 && /^\d+$/.test(rawDni)) {
              rawDni = rawDni.padStart(8, '0');
            }

            // 2. Lógica de nombres: Si no hay apellidos, usa solo nombres
            let nombreCompleto = getVal(['NOMBRE', 'nombre', 'Nombres', 'Nombre Completo', 'Beneficiario']);
            if (!nombreCompleto) {
              const apellidos = getVal(['APELLIDOS', 'apellidos', 'Apellido Paterno', 'Apellido Materno']);
              const nombres = getVal(['NOMBRES', 'nombres', 'Nombre']);
              if (apellidos) {
                nombreCompleto = `${apellidos} ${nombres}`.trim();
              } else {
                nombreCompleto = nombres.trim();
              }
            }

            // 3. Normalización del Tipo de participación
            let tipoRaw = getVal(['TIPO', 'tipo', 'Rol', 'CARGO']).toUpperCase();
            let tipo: any = 'ASISTENTE'; // Valor por defecto
            if (tipoRaw.includes('ORG')) tipo = 'ORGANIZADOR';
            else if (tipoRaw.includes('PON') || tipoRaw.includes('EXP')) tipo = 'PONENTE';

            // 4. Lógica de Numeración (Si está vacío, general código HEX de 6 dígitos + Año)
            let numeroVar = getVal(['NUMERO', 'numero', 'N°', 'Nro', 'CÓDIGO', 'Correlativo']);
            if (!numeroVar || numeroVar === 'S/N') {
              const eventDateVar = row['FECHA'] || row['fecha'] || row['Fecha'] || new Date();
              const eventYear = new Date(this.formatExcelDate(eventDateVar)).getFullYear();
              const hexRandom = Math.floor(Math.random() * 0xFFFFFF).toString(16).toUpperCase().padStart(6, '0');
              numeroVar = `${hexRandom}-${eventYear}`;
            }

            const certificado = {
              dni: rawDni,
              nombre_completo: nombreCompleto,
              fecha: this.formatExcelDate(row['FECHA'] || row['fecha'] || row['Fecha'] || new Date()),
              numero: numeroVar,
              url_externa: getVal(['URL', 'url', 'Enlace', 'Certificado Digital']),
              tipo: tipo,
              evento: eventoId
            };

            if (certificado.dni && certificado.numero && certificado.nombre_completo) {
              await this.certificadosService.createCertificado(certificado);
              successCount++;
            } else {
              console.warn('Fila omitida:', row);
              errorCount++;
            }
          } catch (err) {
            console.error('Error importing row:', row, err);
            errorCount++;
          }
          this.importProgress.set(Math.round(((i + 1) / total) * 100));
        }

        this.importResult.set({ success: successCount, error: errorCount });
        this.snackBar.open(`Importación finalizada: ${successCount} exitosos, ${errorCount} fallidos`, 'Cerrar', { duration: 5000 });
      } catch (err) {
        this.snackBar.open('Error al leer el archivo Excel', 'Cerrar', { duration: 4000 });
      } finally {
        this.isImporting.set(false);
      }
    };
    reader.readAsArrayBuffer(file);
  }

  private formatExcelDate(value: any): string {
    if (!value) return new Date().toISOString();
    
    // If it's a number (Excel serial date)
    if (typeof value === 'number') {
      const date = new Date((value - 25569) * 86400 * 1000);
      return date.toISOString();
    }
    
    // If it's a string, try to parse it
    try {
      const date = new Date(value);
      if (isNaN(date.getTime())) return new Date().toISOString();
      return date.toISOString();
    } catch {
      return new Date().toISOString();
    }
  }

  downloadTemplate() {
    const ws = XLSX.utils.json_to_sheet([
      { 
        'DNI': '12345678', 
        'APELLIDOS': 'PEREZ SOSA', 
        'NOMBRES': 'JUAN ALBERTO', 
        'TIPO': 'ASISTENTE', 
        'NUMERO': 'CERT-2026-001',
        'URL': 'https://ejemplo.com/certificado/001' 
      }
    ]);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Plantilla Certificados');
    XLSX.writeFile(wb, 'plantilla_importacion_certificados.xlsx');
  }
}
