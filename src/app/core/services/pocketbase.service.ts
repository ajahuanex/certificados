import { Injectable, signal } from '@angular/core';
import PocketBase, { AuthModel } from 'pocketbase';
import { environment } from '../../../environments/environment';

@Injectable({
  providedIn: 'root'
})
export class PocketbaseService {
  public pb: PocketBase;
  
  // Reactividad con Signals para el estado de autenticación
  currentUser = signal<AuthModel>(null);
  isValid = signal(false);

  constructor() {
    this.pb = new PocketBase(environment.pocketbaseUrl);
    
    // Cargar estado inicial
    this.currentUser.set(this.pb.authStore.model);
    this.isValid.set(this.pb.authStore.isValid);

    // Suscribirse a cambios en el authStore
    this.pb.authStore.onChange((token, model) => {
      this.currentUser.set(model);
      this.isValid.set(this.pb.authStore.isValid);
    }, true);
  }

  get client(): PocketBase {
    return this.pb;
  }
}
