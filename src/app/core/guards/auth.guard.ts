import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from '../services/auth.service';

export const authGuard: CanActivateFn = (route, state) => {
  const authService = inject(AuthService);
  const router = inject(Router);

  if (authService.isLoggedIn()) {
    const user = authService.currentUser() as any;
    // Un usuario con perfil VERIFICADOR solo puede ver fotos en consultas, no el panel de administración
    if (user?.perfil === 'VERIFICADOR') {
      return router.parseUrl('/');
    }
    return true;
  }

  return router.parseUrl('/login');
};
