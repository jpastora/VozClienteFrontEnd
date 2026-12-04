import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { UsuarioInfo } from '../interfaces/usuario';
import { SessionService } from '../services/session';
import { CABECERA_EMPRESA, empresaInterceptor } from './empresa.interceptor';

const base: UsuarioInfo = {
  id: 1,
  nombreCompleto: 'Admin',
  correo: 'admin@correo.com',
  rol: 'ADMINISTRADOR',
  empresaId: null,
  debeCambiarContrasena: false,
  perfilCompleto: true,
};

describe('empresaInterceptor (modo soporte)', () => {
  const usuario = signal<UsuarioInfo | null>(null);
  const empresaId = signal<number | null>(null);
  let http: HttpClient;
  let controlador: HttpTestingController;

  beforeEach(() => {
    usuario.set(null);
    empresaId.set(null);
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([empresaInterceptor])),
        provideHttpClientTesting(),
        { provide: SessionService, useValue: { usuario, empresaId } },
      ],
    });
    http = TestBed.inject(HttpClient);
    controlador = TestBed.inject(HttpTestingController);
  });

  afterEach(() => controlador.verify());

  function cabecera(url: string): string | null {
    http.get(url).subscribe();
    const peticion = controlador.expectOne(url);
    const valor = peticion.request.headers.get(CABECERA_EMPRESA);
    peticion.flush([]);
    return valor;
  }

  it('el administrador con una empresa elegida la envía en la cabecera', () => {
    usuario.set(base);
    empresaId.set(7);
    expect(cabecera('/api/productos')).toBe('7');
  });

  it('el administrador sin empresa elegida no envía cabecera', () => {
    usuario.set(base);
    expect(cabecera('/api/productos')).toBeNull();
  });

  it('otros roles nunca envían la cabecera, aunque haya empresa', () => {
    usuario.set({ ...base, rol: 'CLIENTE_ADMINISTRADOR', empresaId: 3 });
    empresaId.set(3);
    expect(cabecera('/api/productos')).toBeNull();
  });

  it('no la agrega a direcciones que no son de la API', () => {
    usuario.set(base);
    empresaId.set(7);
    expect(cabecera('/assets/logo.svg')).toBeNull();
  });
});
