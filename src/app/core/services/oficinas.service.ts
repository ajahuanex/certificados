import { Injectable, inject } from '@angular/core';
import { PocketbaseService } from './pocketbase.service';
import { RecordModel } from 'pocketbase';

export interface OficinaData {
  id?: string;
  nombre: string;
  codigo?: string;
  descripcion?: string;
  estado?: 'ACTIVO' | 'INACTIVO';
}

@Injectable({
  providedIn: 'root'
})
export class OficinasService {
  private pbService = inject(PocketbaseService);

  async getOficinas(): Promise<RecordModel[]> {
    try {
      return await this.pbService.pb.collection('oficinas').getFullList({
        sort: 'nombre',
        requestKey: null
      });
    } catch (e: any) {
      console.warn('Colección oficinas no encontrada o vacía (HTTP 404). Retornando lista vacía.');
      return [];
    }
  }

  async getOficinaById(id: string): Promise<RecordModel | null> {
    try {
      return await this.pbService.pb.collection('oficinas').getOne(id, { requestKey: null });
    } catch (e) {
      return null;
    }
  }

  async createOficina(data: OficinaData): Promise<RecordModel> {
    return await this.pbService.pb.collection('oficinas').create({
      nombre: data.nombre.trim(),
      codigo: data.codigo ? data.codigo.trim() : '',
      descripcion: data.descripcion ? data.descripcion.trim() : '',
      estado: data.estado || 'ACTIVO'
    });
  }

  async updateOficina(id: string, data: Partial<OficinaData>): Promise<RecordModel> {
    const payload: any = {};
    if (data.nombre !== undefined) payload.nombre = data.nombre.trim();
    if (data.codigo !== undefined) payload.codigo = data.codigo.trim();
    if (data.descripcion !== undefined) payload.descripcion = data.descripcion.trim();
    if (data.estado !== undefined) payload.estado = data.estado;

    return await this.pbService.pb.collection('oficinas').update(id, payload);
  }

  async deleteOficina(id: string): Promise<boolean> {
    return await this.pbService.pb.collection('oficinas').delete(id);
  }
}
