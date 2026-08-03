import { Injectable, inject, signal } from '@angular/core';
import { PocketbaseService } from './pocketbase.service';

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private pbService = inject(PocketbaseService);
  
  // Public signals from pbService
  currentUser = this.pbService.currentUser;
  isValid = this.pbService.isValid;

  // Stubs/Signals for UI compatibility
  clientIp = signal<string | null>(null);
  isImpersonating = signal<boolean>(false);

  async login(identity: string, pass: string) {
    try {
      const authData = await this.pbService.client
        .collection('operadores')
        .authWithPassword(identity, pass);
      return authData;
    } catch (error) {
      console.error('Login error:', error);
      return false;
    }
  }

  logout() {
    this.pbService.client.authStore.clear();
  }

  isLoggedIn(): boolean {
    return this.isValid();
  }

  stopImpersonating() {
    this.isImpersonating.set(false);
  }

  get isAdmin() {
    return (this.currentUser() as any)?.perfil === 'ADMINISTRADOR';
  }
}
