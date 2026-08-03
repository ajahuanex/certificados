import { Injectable, inject } from '@angular/core';
import { PocketbaseService } from './pocketbase.service';
import { RecordModel } from 'pocketbase';

export interface OperadorData {
  dni: string;
  nombre: string;
  email: string;
  perfil: string;
  sede?: string;
  password?: string;
  passwordConfirm?: string;
}

@Injectable({
  providedIn: 'root'
})
export class OperadorService {
  private pbService = inject(PocketbaseService);

  async getOperadores(): Promise<RecordModel[]> {
    return await this.pbService.client.collection('operadores').getFullList({
      sort: 'nombre',
      requestKey: null
    });
  }

  async createOperador(data: OperadorData): Promise<RecordModel> {
    return await this.pbService.client.collection('operadores').create(data);
  }

  async updateOperador(id: string, data: Partial<OperadorData>): Promise<RecordModel> {
    return await this.pbService.client.collection('operadores').update(id, data);
  }

  async deleteOperador(id: string): Promise<boolean> {
    return await this.pbService.client.collection('operadores').delete(id);
  }

  async forcePasswordReset(id: string, password: string): Promise<any> {
    return await this.pbService.client.send('/api/force-password', {
      method: 'POST',
      body: { id, password }
    });
  }
}
