import { Injectable, inject } from '@angular/core';
import { PocketbaseService } from './pocketbase.service';
import { RecordModel } from 'pocketbase';

export interface Evento {
  id: string;
  nombre: string;
  descripcion?: string;
  fecha_evento: string;
  organizador?: string;
  horas_cronologicas?: number;
}

export interface CertificadoData {
  dni: string;
  nombre_completo: string;
  actividad?: string;
  fecha: string;
  numero: string;
  archivo?: File;
  url_externa?: string;
  tipo?: 'ASISTENTE' | 'ORGANIZADOR' | 'PONENTE';
  evento: string; // Relation ID
}

@Injectable({
  providedIn: 'root'
})
export class CertificadosService {
  private pbService = inject(PocketbaseService);

  async getEventos(): Promise<Evento[]> {
    return await this.pbService.pb.collection('eventos').getFullList({
      sort: '-fecha_evento',
      requestKey: null
    });
  }

  async createEvento(data: Partial<Evento>): Promise<Evento> {
    return await this.pbService.pb.collection('eventos').create(data);
  }

  async updateEvento(id: string, data: Partial<Evento>): Promise<Evento> {
    return await this.pbService.pb.collection('eventos').update(id, data);
  }

  async deleteEvento(id: string): Promise<boolean> {
    return await this.pbService.pb.collection('eventos').delete(id);
  }

  async getCertificados(page: number = 1, perPage: number = 50, filterStr: string = ''): Promise<{ items: RecordModel[]; totalItems: number; totalPages: number }> {
    try {
      const options: any = { requestKey: null, expand: 'evento', sort: '-created' };
      if (filterStr && filterStr.trim()) {
        options.filter = filterStr.trim();
      }
      const result = await this.pbService.pb.collection('certificados').getList(page, perPage, options);
      return {
        items: result.items,
        totalItems: result.totalItems,
        totalPages: result.totalPages
      };
    } catch (e: any) {
      console.error('Error al cargar certificados:', e);
      return { items: [], totalItems: 0, totalPages: 0 };
    }
  }

  async getCertificadosByDni(dni: string): Promise<RecordModel[]> {
    return await this.pbService.pb.collection('certificados').getFullList({
      filter: `dni = "${dni}"`,
      sort: '-fecha',
      expand: 'evento',
      requestKey: null
    });
  }

  async createCertificado(data: CertificadoData): Promise<RecordModel> {
    const formData = new FormData();
    formData.append('dni', data.dni);
    formData.append('nombre_completo', data.nombre_completo);
    formData.append('actividad', data.actividad || '');
    formData.append('fecha', data.fecha);
    formData.append('numero', data.numero);
    formData.append('evento', data.evento);
    if (data.tipo) {
      formData.append('tipo', data.tipo);
    }
    if (data.archivo) {
      formData.append('archivo', data.archivo);
    }
    if (data.url_externa) {
      formData.append('url_externa', data.url_externa);
    }
    return await this.pbService.pb.collection('certificados').create(formData);
  }

  async updateCertificado(id: string, data: CertificadoData): Promise<RecordModel> {
    const formData = new FormData();
    formData.append('dni', data.dni);
    formData.append('nombre_completo', data.nombre_completo);
    formData.append('actividad', data.actividad || '');
    formData.append('fecha', data.fecha);
    formData.append('numero', data.numero);
    formData.append('evento', data.evento);
    if (data.tipo) {
      formData.append('tipo', data.tipo);
    }
    if (data.archivo) {
      formData.append('archivo', data.archivo);
    }
    if (data.url_externa) {
      formData.append('url_externa', data.url_externa);
    }
    return await this.pbService.pb.collection('certificados').update(id, formData);
  }

  async deleteCertificado(id: string): Promise<boolean> {
    return await this.pbService.pb.collection('certificados').delete(id);
  }
}
