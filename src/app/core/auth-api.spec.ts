import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { UsuarioInfo } from '../interfaces/usuario';
import { AuthApi, RUTAS_AUTH_SIN_SESION, URL_INGRESO, URL_REGISTRO, URL_SESION } from './auth-api';

const sesion: UsuarioInfo = {
  id: 1,
  nombreCompleto: 'Ana Pérez',
  correo: 'ana@correo.com',
  rol: 'CLIENTE_ADMINISTRADOR',
  empresaId: 1,
  debeCambiarContrasena: false,
  perfilCompleto: true,
};

describe('AuthApi', () => {
  let api: AuthApi;
  let controlador: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    api = TestBed.inject(AuthApi);
    controlador = TestBed.inject(HttpTestingController);
  });

  afterEach(() => controlador.verify());

  it('obtenerSesion consulta GET /api/auth/yo', () => {
    let recibida: UsuarioInfo | undefined;
    api.obtenerSesion().subscribe((u) => (recibida = u));
    const peticion = controlador.expectOne(URL_SESION);
    expect(peticion.request.method).toBe('GET');
    peticion.flush(sesion);
    expect(recibida).toEqual(sesion);
  });

  it('ingresar envía correo y contraseña por POST', () => {
    api.ingresar('ana@correo.com', 'Clave#123').subscribe();
    const peticion = controlador.expectOne(URL_INGRESO);
    expect(peticion.request.method).toBe('POST');
    expect(peticion.request.body).toEqual({ correo: 'ana@correo.com', contrasena: 'Clave#123' });
    peticion.flush(sesion);
  });

  it('registrar envía los cuatro datos del alta', () => {
    api.registrar('Ana Pérez', 'ana@correo.com', 'Clave#123', 'Acme').subscribe();
    const peticion = controlador.expectOne(URL_REGISTRO);
    expect(peticion.request.method).toBe('POST');
    expect(peticion.request.body).toEqual({
      nombreCompleto: 'Ana Pérez',
      correo: 'ana@correo.com',
      contrasena: 'Clave#123',
      nombreEmpresa: 'Acme',
    });
    peticion.flush(sesion);
  });

  it('un 401 al ingresar llega como error al llamador', () => {
    let estado = 0;
    api.ingresar('ana@correo.com', 'mala').subscribe({ error: (e) => (estado = e.status) });
    controlador.expectOne(URL_INGRESO).flush({}, { status: 401, statusText: 'Unauthorized' });
    expect(estado).toBe(401);
  });

  it('las rutas sin sesión incluyen consulta, ingreso y registro', () => {
    expect(RUTAS_AUTH_SIN_SESION).toContain(URL_SESION);
    expect(RUTAS_AUTH_SIN_SESION).toContain(URL_INGRESO);
    expect(RUTAS_AUTH_SIN_SESION).toContain(URL_REGISTRO);
  });
});
