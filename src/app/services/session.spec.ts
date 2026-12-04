import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { of, throwError } from 'rxjs';
import { AuthApi } from '../core/auth-api';
import { RUTAS } from '../core/rutas';
import { UsuarioInfo } from '../interfaces/usuario';
import { rutaInicio, SessionService } from './session';

const cliente: UsuarioInfo = {
  id: 1,
  nombreCompleto: 'Ana Pérez',
  correo: 'ana@correo.com',
  rol: 'CLIENTE_ADMINISTRADOR',
  empresaId: 4,
  debeCambiarContrasena: false,
  perfilCompleto: true,
};
const admin: UsuarioInfo = { ...cliente, id: 9, rol: 'ADMINISTRADOR', empresaId: null };

describe('rutaInicio', () => {
  it('cada perfil aterriza en su pantalla', () => {
    expect(rutaInicio('ADMINISTRADOR')).toBe(RUTAS.panelGlobal);
    expect(rutaInicio('REPRESENTANTE')).toBe(RUTAS.salas);
    expect(rutaInicio('CLIENTE_ADMINISTRADOR')).toBe(RUTAS.inicio);
  });
});

describe('SessionService', () => {
  let authApi: jasmine.SpyObj<AuthApi>;
  let sesion: SessionService;
  let navegar: jasmine.Spy;

  beforeEach(() => {
    sessionStorage.clear();
    authApi = jasmine.createSpyObj<AuthApi>('AuthApi', ['obtenerSesion', 'ingresar', 'salir']);
    TestBed.configureTestingModule({
      providers: [provideRouter([]), { provide: AuthApi, useValue: authApi }],
    });
    navegar = spyOn(TestBed.inject(Router), 'navigateByUrl').and.resolveTo(true);
    sesion = TestBed.inject(SessionService);
  });

  afterEach(() => sessionStorage.clear());

  it('arranca sin usuario', () => {
    expect(sesion.usuario()).toBeNull();
    expect(sesion.autenticado()).toBeFalse();
    expect(sesion.empresaId()).toBeNull();
  });

  it('cargar deja al usuario que informa el back-end', async () => {
    authApi.obtenerSesion.and.returnValue(of(cliente));
    await sesion.cargar();
    expect(sesion.usuario()).toEqual(cliente);
    expect(sesion.autenticado()).toBeTrue();
  });

  it('cargar sin sesión (401) deja la app sin usuario', async () => {
    authApi.obtenerSesion.and.returnValue(throwError(() => ({ status: 401 })));
    await sesion.cargar();
    expect(sesion.usuario()).toBeNull();
  });

  it('un cliente trabaja siempre con la empresa de su cuenta', () => {
    sesion.establecer(cliente);
    sesion.seleccionarEmpresa(99);
    expect(sesion.empresaId()).toBe(4);
  });

  it('el administrador trabaja con la empresa que eligió', () => {
    sesion.establecer(admin);
    expect(sesion.empresaId()).toBeNull();
    sesion.seleccionarEmpresa(12);
    expect(sesion.empresaId()).toBe(12);
    expect(sessionStorage.getItem('vc_empresa_atendida')).toBe('12');
  });

  it('quitar la selección borra también lo guardado en la pestaña', () => {
    sesion.establecer(admin);
    sesion.seleccionarEmpresa(12);
    sesion.seleccionarEmpresa(null);
    expect(sesion.empresaId()).toBeNull();
    expect(sessionStorage.getItem('vc_empresa_atendida')).toBeNull();
  });

  it('establecer(null) limpia la sesión y la empresa elegida', () => {
    sesion.establecer(admin);
    sesion.seleccionarEmpresa(12);
    sesion.establecer(null);
    expect(sesion.usuario()).toBeNull();
    expect(sesion.empresaId()).toBeNull();
  });

  it('ingresar con contraseña abre la sesión y navega al inicio del perfil', async () => {
    authApi.ingresar.and.returnValue(of(cliente));
    await sesion.ingresarConContrasena('ana@correo.com', 'Clave#123');
    expect(authApi.ingresar).toHaveBeenCalledWith('ana@correo.com', 'Clave#123');
    expect(sesion.usuario()).toEqual(cliente);
    expect(navegar).toHaveBeenCalledWith(RUTAS.inicio);
  });

  it('con contraseña temporal navega al cambio de contraseña', async () => {
    authApi.ingresar.and.returnValue(of({ ...cliente, debeCambiarContrasena: true }));
    await sesion.ingresarConContrasena('ana@correo.com', 'Temporal1');
    expect(navegar).toHaveBeenCalledWith(RUTAS.cambiarContrasena);
  });

  it('salir limpia la sesión y vuelve al ingreso', async () => {
    sesion.establecer(admin);
    sesion.seleccionarEmpresa(12);
    authApi.salir.and.returnValue(of(void 0));
    await sesion.salir();
    expect(sesion.usuario()).toBeNull();
    expect(sesion.empresaId()).toBeNull();
    expect(navegar).toHaveBeenCalledWith(RUTAS.ingreso);
  });

  it('salir limpia la sesión aunque el back-end no responda', async () => {
    sesion.establecer(cliente);
    authApi.salir.and.returnValue(throwError(() => new Error('sin red')));
    await sesion.salir();
    expect(sesion.usuario()).toBeNull();
    expect(navegar).toHaveBeenCalledWith(RUTAS.ingreso);
  });
});
