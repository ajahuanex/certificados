import { Injectable, inject } from '@angular/core';
import { PocketbaseService } from './pocketbase.service';
import { RecordModel } from 'pocketbase';
import QRCode from 'qrcode';

export interface CredencialData {
  id?: string;
  dni: string;
  nombre_apellidos: string;
  cargo: string;
  periodo: string;
  celular?: string;
  direccion?: string;
  codigo_uuid?: string;
  foto?: File | string;
  estado?: 'VIGENTE' | 'EXPIRADO' | 'SUSPENDIDO' | 'INACTIVO';
  fecha_emision?: string;
  fecha_vencimiento?: string;
  observaciones?: string;
}

@Injectable({
  providedIn: 'root'
})
export class CredencialesService {
  private pbService = inject(PocketbaseService);

  // Base URL para el subdominio de verificación de credenciales
  private readonly baseUrl = 'https://certificados.transportespuno.gob.pe';

  async getCredenciales(page: number = 1, perPage: number = 50, filterStr: string = ''): Promise<{ items: RecordModel[]; totalItems: number; totalPages: number }> {
    const result = await this.pbService.pb.collection('credenciales').getList(page, perPage, {
      filter: filterStr,
      sort: '-created',
      requestKey: null
    });
    return {
      items: result.items,
      totalItems: result.totalItems,
      totalPages: result.totalPages
    };
  }

  async getCredencialByUuidOrId(uuidOrId: string): Promise<RecordModel | null> {
    try {
      // Primero intentar buscar por codigo_uuid
      const result = await this.pbService.pb.collection('credenciales').getFirstListItem(`codigo_uuid = "${uuidOrId}"`, {
        requestKey: null
      });
      return result;
    } catch (e) {
      try {
        // Si falla, buscar por ID de PocketBase
        return await this.pbService.pb.collection('credenciales').getOne(uuidOrId, { requestKey: null });
      } catch (err) {
        return null;
      }
    }
  }

  async getCredencialByDni(dni: string): Promise<RecordModel[]> {
    return await this.pbService.pb.collection('credenciales').getFullList({
      filter: `dni = "${dni}"`,
      sort: '-created',
      requestKey: null
    });
  }

  async createCredencial(data: CredencialData, fotoFile?: File): Promise<RecordModel> {
    const formData = new FormData();
    formData.append('dni', data.dni.trim());
    formData.append('nombre_apellidos', data.nombre_apellidos.trim());
    formData.append('cargo', data.cargo.trim());
    formData.append('periodo', data.periodo.trim());
    formData.append('celular', data.celular ? data.celular.trim() : '');
    formData.append('direccion', data.direccion ? data.direccion.trim() : '');
    
    // Generar un UUID v4 si no fue provisto
    const uuid = data.codigo_uuid || crypto.randomUUID();
    formData.append('codigo_uuid', uuid);

    formData.append('estado', data.estado || 'VIGENTE');
    if (data.fecha_emision) formData.append('fecha_emision', data.fecha_emision);
    if (data.fecha_vencimiento) formData.append('fecha_vencimiento', data.fecha_vencimiento);
    if (data.observaciones) formData.append('observaciones', data.observaciones);

    if (fotoFile) {
      formData.append('foto', fotoFile);
    }

    return await this.pbService.pb.collection('credenciales').create(formData);
  }

  async updateCredencial(id: string, data: Partial<CredencialData>, fotoFile?: File): Promise<RecordModel> {
    const formData = new FormData();
    if (data.dni !== undefined) formData.append('dni', data.dni.trim());
    if (data.nombre_apellidos !== undefined) formData.append('nombre_apellidos', data.nombre_apellidos.trim());
    if (data.cargo !== undefined) formData.append('cargo', data.cargo.trim());
    if (data.periodo !== undefined) formData.append('periodo', data.periodo.trim());
    if (data.celular !== undefined) formData.append('celular', data.celular.trim());
    if (data.direccion !== undefined) formData.append('direccion', data.direccion.trim());
    if (data.estado !== undefined) formData.append('estado', data.estado);
    if (data.fecha_emision !== undefined) formData.append('fecha_emision', data.fecha_emision);
    if (data.fecha_vencimiento !== undefined) formData.append('fecha_vencimiento', data.fecha_vencimiento);
    if (data.observaciones !== undefined) formData.append('observaciones', data.observaciones);

    if (fotoFile) {
      formData.append('foto', fotoFile);
    }

    return await this.pbService.pb.collection('credenciales').update(id, formData);
  }

  async deleteCredencial(id: string): Promise<boolean> {
    return await this.pbService.pb.collection('credenciales').delete(id);
  }

  getVerificationUrl(uuid: string): string {
    return `${this.baseUrl}/credencial/${uuid}`;
  }

  async generateQrDataUrl(uuid: string): Promise<string> {
    const url = this.getVerificationUrl(uuid);
    return await QRCode.toDataURL(url, {
      width: 300,
      margin: 1,
      color: {
        dark: '#002B49',
        light: '#FFFFFF'
      }
    });
  }

  getFileUrl(record: RecordModel, filename: string): string {
    return this.pbService.pb.files.getURL(record, filename);
  }
}
