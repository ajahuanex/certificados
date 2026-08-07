import { Injectable, inject } from '@angular/core';
import { PocketbaseService } from './pocketbase.service';
import { RecordModel } from 'pocketbase';

export interface DocumentoDesignacionData {
  id?: string;
  numero: string;
  tipo_documento: 'RESOLUCION DIRECTORAL REGIONAL' | 'RESOLUCION' | 'OFICIO' | 'CONTRATO' | 'MEMORANDUM' | 'OTRO';
  fecha_emision: string;
  asunto?: string;
  archivo?: File | string;
  estado?: 'VIGENTE' | 'FINALIZADO' | 'ANULADO';
}

@Injectable({
  providedIn: 'root'
})
export class DocumentosDesignacionService {
  private pbService = inject(PocketbaseService);

  async getDocumentos(): Promise<RecordModel[]> {
    try {
      return await this.pbService.pb.collection('documentos_designacion').getFullList({
        sort: '-fecha_emision',
        requestKey: null
      });
    } catch (e: any) {
      console.warn('Colección documentos_designacion no encontrada o vacía (HTTP 404). Retornando lista vacía.');
      return [];
    }
  }

  async getDocumentoById(id: string): Promise<RecordModel | null> {
    try {
      return await this.pbService.pb.collection('documentos_designacion').getOne(id, { requestKey: null });
    } catch (e) {
      return null;
    }
  }

  async createDocumento(data: DocumentoDesignacionData, file?: File): Promise<RecordModel> {
    const formData = new FormData();
    formData.append('numero', data.numero.trim());
    formData.append('tipo_documento', data.tipo_documento || 'RESOLUCION');
    formData.append('fecha_emision', data.fecha_emision);
    if (data.asunto) formData.append('asunto', data.asunto.trim());
    formData.append('estado', data.estado || 'VIGENTE');

    if (file) {
      formData.append('archivo', file);
    }

    return await this.pbService.pb.collection('documentos_designacion').create(formData);
  }

  async updateDocumento(id: string, data: Partial<DocumentoDesignacionData>, file?: File): Promise<RecordModel> {
    const formData = new FormData();
    if (data.numero !== undefined) formData.append('numero', data.numero.trim());
    if (data.tipo_documento !== undefined) formData.append('tipo_documento', data.tipo_documento);
    if (data.fecha_emision !== undefined) formData.append('fecha_emision', data.fecha_emision);
    if (data.asunto !== undefined) formData.append('asunto', data.asunto.trim());
    if (data.estado !== undefined) formData.append('estado', data.estado);

    if (file) {
      formData.append('archivo', file);
    }

    return await this.pbService.pb.collection('documentos_designacion').update(id, formData);
  }

  async deleteDocumento(id: string): Promise<boolean> {
    return await this.pbService.pb.collection('documentos_designacion').delete(id);
  }

  getFileUrl(record: RecordModel, filename: string): string {
    return this.pbService.pb.files.getURL(record, filename);
  }
}
