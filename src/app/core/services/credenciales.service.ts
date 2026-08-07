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
  documento_designacion?: string;
  oficina?: string;
}

@Injectable({
  providedIn: 'root'
})
export class CredencialesService {
  private pbService = inject(PocketbaseService);

  // Base URL para el subdominio de verificación de credenciales
  private readonly baseUrl = 'https://certificados.transportespuno.gob.pe';

  async getCredenciales(page: number = 1, perPage: number = 50, filterStr: string = ''): Promise<{ items: RecordModel[]; totalItems: number; totalPages: number }> {
    try {
      const options: any = { requestKey: null, expand: 'documento_designacion,oficina' };
      if (filterStr && filterStr.trim()) {
        options.filter = filterStr.trim();
      }
      const result = await this.pbService.pb.collection('credenciales').getList(page, perPage, options);
      return {
        items: result.items,
        totalItems: result.totalItems,
        totalPages: result.totalPages
      };
    } catch (e: any) {
      console.error('Error al cargar credenciales (reintentando consulta sin parámetros):', e);
      try {
        const fallback = await this.pbService.pb.collection('credenciales').getList(page, perPage, { requestKey: null, expand: 'documento_designacion,oficina' });
        return {
          items: fallback.items,
          totalItems: fallback.totalItems,
          totalPages: fallback.totalPages
        };
      } catch (fallbackErr) {
        return { items: [], totalItems: 0, totalPages: 0 };
      }
    }
  }

  async getAllCredenciales(filterStr: string = ''): Promise<RecordModel[]> {
    try {
      const options: any = { requestKey: null, expand: 'documento_designacion,oficina' };
      if (filterStr && filterStr.trim()) {
        options.filter = filterStr.trim();
      }
      return await this.pbService.pb.collection('credenciales').getFullList(options);
    } catch (e: any) {
      try {
        return await this.pbService.pb.collection('credenciales').getFullList({ requestKey: null, expand: 'documento_designacion,oficina' });
      } catch (err) {
        return [];
      }
    }
  }

  async findExistingCredencial(dni: string, periodo: string, cargo?: string, uuid?: string): Promise<RecordModel | null> {
    if (uuid) {
      try {
        const byUuid = await this.pbService.pb.collection('credenciales').getFirstListItem(`codigo_uuid = "${uuid}"`, { requestKey: null, expand: 'documento_designacion,oficina' });
        if (byUuid) return byUuid;
      } catch {}
    }

    if (dni && periodo && cargo) {
      try {
        const byDniPeriodoCargo = await this.pbService.pb.collection('credenciales').getFirstListItem(
          `dni = "${dni}" && periodo = "${periodo}" && cargo = "${cargo}"`,
          { requestKey: null, expand: 'documento_designacion,oficina' }
        );
        if (byDniPeriodoCargo) return byDniPeriodoCargo;
      } catch {}
    }

    if (dni && periodo) {
      try {
        const byDniPeriodo = await this.pbService.pb.collection('credenciales').getFirstListItem(
          `dni = "${dni}" && periodo = "${periodo}"`,
          { requestKey: null, expand: 'documento_designacion,oficina' }
        );
        if (byDniPeriodo) return byDniPeriodo;
      } catch {}
    }

    return null;
  }

  async getCredencialByUuidOrId(uuidOrId: string): Promise<RecordModel | null> {
    try {
      // Primero intentar buscar por codigo_uuid
      const result = await this.pbService.pb.collection('credenciales').getFirstListItem(`codigo_uuid = "${uuidOrId}"`, {
        requestKey: null,
        expand: 'documento_designacion,oficina'
      });
      return result;
    } catch (e) {
      try {
        // Si falla, buscar por ID de PocketBase
        return await this.pbService.pb.collection('credenciales').getOne(uuidOrId, { requestKey: null, expand: 'documento_designacion,oficina' });
      } catch (err) {
        return null;
      }
    }
  }

  async getCredencialByDni(dni: string): Promise<RecordModel[]> {
    return await this.pbService.pb.collection('credenciales').getFullList({
      filter: `dni = "${dni}"`,
      sort: '-created',
      requestKey: null,
      expand: 'documento_designacion,oficina'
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
    if (data.documento_designacion !== undefined) formData.append('documento_designacion', data.documento_designacion);
    if (data.oficina !== undefined) formData.append('oficina', data.oficina);

    if (fotoFile) {
      formData.append('foto', fotoFile);
    }

    try {
      return await this.pbService.pb.collection('credenciales').create(formData, { expand: 'documento_designacion,oficina' });
    } catch (err: any) {
      if (err?.status === 404) {
        const ok = await this.ensureCredencialesCollection();
        if (ok) {
          return await this.pbService.pb.collection('credenciales').create(formData, { expand: 'documento_designacion,oficina' });
        }
      }
      throw err;
    }
  }

  async updateCredencial(id: string, data: Partial<CredencialData>, fotoFile?: File): Promise<RecordModel> {
    // If a photo is provided, use FormData to send multipart data
    if (fotoFile) {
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
      if (data.documento_designacion !== undefined) formData.append('documento_designacion', data.documento_designacion);
      if (data.oficina !== undefined) formData.append('oficina', data.oficina);
      formData.append('foto', fotoFile);
      try {
        return await this.pbService.pb.collection('credenciales').update(id, formData, { expand: 'documento_designacion,oficina' });
      } catch (err: any) {
        if (err?.status === 404) {
          const ok = await this.ensureCredencialesCollection();
          if (ok) {
            return await this.pbService.pb.collection('credenciales').update(id, formData, { expand: 'documento_designacion,oficina' });
          }
        }
        throw err;
      }
    }

    // No photo: use JSON payload
    const payload: any = {};
    if (data.dni !== undefined) payload.dni = data.dni.trim();
    if (data.nombre_apellidos !== undefined) payload.nombre_apellidos = data.nombre_apellidos.trim();
    if (data.cargo !== undefined) payload.cargo = data.cargo.trim();
    if (data.periodo !== undefined) payload.periodo = data.periodo.trim();
    if (data.celular !== undefined) payload.celular = data.celular.trim();
    if (data.direccion !== undefined) payload.direccion = data.direccion.trim();
    if (data.estado !== undefined) payload.estado = data.estado;
    if (data.fecha_emision !== undefined) payload.fecha_emision = data.fecha_emision;
    if (data.fecha_vencimiento !== undefined) payload.fecha_vencimiento = data.fecha_vencimiento;
    if (data.observaciones !== undefined) payload.observaciones = data.observaciones;
    if (data.documento_designacion !== undefined) payload.documento_designacion = data.documento_designacion;
    if (data.oficina !== undefined) payload.oficina = data.oficina;
    try {
      return await this.pbService.pb.collection('credenciales').update(id, payload, { expand: 'documento_designacion,oficina' });
    } catch (err: any) {
      if (err?.status === 404) {
        const ok = await this.ensureCredencialesCollection();
        if (ok) {
          return await this.pbService.pb.collection('credenciales').update(id, payload, { expand: 'documento_designacion,oficina' });
        }
      }
      throw err;
    }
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

  async ensureCredencialesCollection(): Promise<boolean> {
    try {
      await this.pbService.pb.collection('credenciales').getList(1, 1, { requestKey: null });
      return true;
    } catch (e: any) {
      try {
        await this.pbService.pb.send('/api/ensure-collections', { method: 'POST' });
        return true;
      } catch (err: any) {
        console.error('Error al invocar /api/ensure-collections backend hook:', err);
        return false;
      }
    }
  }

  getFileUrl(record: RecordModel, filename: string): string {
    return this.pbService.pb.files.getURL(record, filename);
  }
}
