import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ActivatedRouteSnapshot, CanActivateFn, provideRouter, Router, RouterStateSnapshot, UrlTree } from '@angular/router';
import { RUTAS } from '../core/rutas';
import { UsuarioInfo } from '../interfaces/usuario';
import { SessionService } from '../services/session';
import {
  autenticadoGuard,
  cambioContrasenaGuard,
  invitadoGuard,
  perfilGuard,
  roleGuard,
} from './role';

const enRegla: UsuarioInfo = {
  id: 1,
  nombreCompleto: 'Ana Pérez',
  correo: 'ana@correo.com',
  rol: 'CLIENTE_ADMINISTRADOR',
  empresaId: 1,
  debeCambiarContrasena: false,
  perfilCompleto: true,
};

describe('guardas de ruta', () => {
  const usuario = signal<UsuarioInfo | null>(null);

  beforeEach(() => {
    usuario.set(null);
    TestBed.configureTestingModule({
      providers: [provideRouter([]), { provide: SessionService, useValue: { usuario: usuario.asReadonly() } }],
    });
  });

  /** Ejecuta la guarda dentro del inyector y devuelve true o la URL a la que redirige. */
  function resultado(guarda: CanActivateFn): true | string {
    const salida = TestBed.runInInjectionContext(() =>
      guarda({} as ActivatedRouteSnapshot, {} as RouterStateSnapshot),
    );
    return salida === true ? true : TestBed.inject(Router).serializeUrl(salida as UrlTree);
  }

  describe('autenticadoGuard', () => {
    it('sin sesión lleva al ingreso', () => {
      expect(resultado(autenticadoGuard)).toBe(RUTAS.ingreso);
    });

    it('deja pasar a una cuenta en regla', () => {
      usuario.set(enRegla);
      expect(resultado(autenticadoGuard)).toBe(true);
    });

    it('con contraseña temporal obliga a cambiarla', () => {
      usuario.set({ ...enRegla, debeCambiarContrasena: true });
      expect(resultado(autenticadoGuard)).toBe(RUTAS.cambiarContrasena);
    });

    it('con el perfil incompleto obliga a completarlo', () => {
      usuario.set({ ...enRegla, perfilCompleto: false });
      expect(resultado(autenticadoGuard)).toBe(RUTAS.completarPerfil);
    });
  });

  describe('cambioContrasenaGuard', () => {
    it('sin sesión lleva al ingreso', () => {
      expect(resultado(cambioContrasenaGuard)).toBe(RUTAS.ingreso);
    });

    it('permite la pantalla mientras la contraseña sea temporal', () => {
      usuario.set({ ...enRegla, debeCambiarContrasena: true });
      expect(resultado(cambioContrasenaGuard)).toBe(true);
    });

    it('si ya no es temporal lleva al inicio de su perfil', () => {
      usuario.set(enRegla);
      expect(resultado(cambioContrasenaGuard)).toBe(RUTAS.inicio);
    });
  });

  describe('perfilGuard', () => {
    it('sin sesión lleva al ingreso', () => {
      expect(resultado(perfilGuard)).toBe(RUTAS.ingreso);
    });

    it('antes de completar el perfil resuelve primero la contraseña temporal', () => {
      usuario.set({ ...enRegla, debeCambiarContrasena: true, perfilCompleto: false });
      expect(resultado(perfilGuard)).toBe(RUTAS.cambiarContrasena);
    });

    it('permite la pantalla mientras falte completar el perfil', () => {
      usuario.set({ ...enRegla, perfilCompleto: false });
      expect(resultado(perfilGuard)).toBe(true);
    });

    it('con el perfil completo lleva al inicio de su perfil', () => {
      usuario.set({ ...enRegla, rol: 'REPRESENTANTE' });
      expect(resultado(perfilGuard)).toBe(RUTAS.salas);
    });
  });

  describe('roleGuard', () => {
    it('sin sesión lleva al ingreso', () => {
      expect(resultado(roleGuard('ADMINISTRADOR'))).toBe(RUTAS.ingreso);
    });

    it('permite la ruta al rol indicado', () => {
      usuario.set(enRegla);
      expect(resultado(roleGuard('CLIENTE_ADMINISTRADOR', 'ADMINISTRADOR'))).toBe(true);
    });

    it('a otro rol lo lleva al inicio de su propio perfil', () => {
      usuario.set({ ...enRegla, rol: 'REPRESENTANTE' });
      expect(resultado(roleGuard('ADMINISTRADOR'))).toBe(RUTAS.salas);
    });

    it('el administrador de la plataforma sin permiso aterriza en el panel global', () => {
      usuario.set({ ...enRegla, rol: 'ADMINISTRADOR', empresaId: null });
      expect(resultado(roleGuard('REPRESENTANTE'))).toBe(RUTAS.panelGlobal);
    });

    it('antes de validar el rol exige resolver la pantalla obligatoria', () => {
      usuario.set({ ...enRegla, debeCambiarContrasena: true });
      expect(resultado(roleGuard('CLIENTE_ADMINISTRADOR'))).toBe(RUTAS.cambiarContrasena);
    });
  });

  describe('invitadoGuard', () => {
    it('sin sesión muestra la pantalla de ingreso', () => {
      expect(resultado(invitadoGuard)).toBe(true);
    });

    it('con sesión lleva al inicio del perfil', () => {
      usuario.set(enRegla);
      expect(resultado(invitadoGuard)).toBe(RUTAS.inicio);
    });

    it('con sesión pero con una pantalla obligatoria pendiente lleva a ella', () => {
      usuario.set({ ...enRegla, perfilCompleto: false });
      expect(resultado(invitadoGuard)).toBe(RUTAS.completarPerfil);
    });
  });
});
