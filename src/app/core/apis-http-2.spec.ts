import { HttpErrorResponse, HttpRequest, provideHttpClient, withInterceptors, HttpClient, HttpContext } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { UsuarioInfo } from '../interfaces/usuario';
import { SessionService } from '../services/session';
import { EntrevistaApi } from './entrevista-api';
import { EstadisticasApi } from './estadisticas-api';
import { GrabacionApi } from './grabacion-api';
import { ProductoApi } from './producto-api';
import { RUTAS } from './rutas';
import { SalaApi } from './sala-api';
import { PETICION_PUBLICA, sesionInterceptor } from './sesion.interceptor';

function preparar() {
  TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
  return TestBed.inject(HttpTestingController);
}

describe('ProductoApi', () => {
  it('listarPaginado envía la página y solo los filtros con valor', () => {
    const http = preparar();
    const api = TestBed.inject(ProductoApi);
    api.listarPaginado(2, '  bot  ', 'ACTIVO').subscribe();
    const p = http.expectOne((r) => r.url === '/api/productos');
    expect(p.request.params.get('page')).toBe('2');
    expect(p.request.params.get('nombre')).toBe('bot');
    expect(p.request.params.get('estado')).toBe('ACTIVO');
    p.flush({ content: [], totalPages: 0 });
    http.verify();
  });

  it('sin filtros no manda nombre ni estado', () => {
    const http = preparar();
    TestBed.inject(ProductoApi).listarPaginado().subscribe();
    const p = http.expectOne((r) => r.url === '/api/productos');
    expect(p.request.params.has('nombre')).toBeFalse();
    expect(p.request.params.has('estado')).toBeFalse();
    p.flush({ content: [], totalPages: 0 });
    http.verify();
  });

  it('listar junta todas las páginas en una sola lista', () => {
    const http = preparar();
    let resultado: unknown[] = [];
    TestBed.inject(ProductoApi).listar().subscribe((r) => (resultado = r));
    http.expectOne((r) => r.params.get('page') === '0').flush({ content: [{ id: 1 }], totalPages: 2 });
    http.expectOne((r) => r.params.get('page') === '1').flush({ content: [{ id: 2 }], totalPages: 2 });
    expect(resultado.length).toBe(2);
    http.verify();
  });

  it('listar propaga el error si una página falla', () => {
    const http = preparar();
    let estado = 0;
    TestBed.inject(ProductoApi).listar().subscribe({ error: (e) => (estado = e.status) });
    http.expectOne((r) => r.params.get('page') === '0').flush({}, { status: 500, statusText: 'Error' });
    expect(estado).toBe(500);
    http.verify();
  });

  it('los demás métodos usan el verbo y la ruta correctos', () => {
    const http = preparar();
    const api = TestBed.inject(ProductoApi);
    api.obtener(3).subscribe();
    http.expectOne({ method: 'GET', url: '/api/productos/3' }).flush({});
    api.desactivar(3).subscribe();
    http.expectOne({ method: 'PATCH', url: '/api/productos/3/desactivar' }).flush(null);
    api.eliminar(3).subscribe();
    http.expectOne({ method: 'DELETE', url: '/api/productos/3' }).flush(null);
    http.verify();
  });
});

describe('SalaApi', () => {
  it('obtener y responder son públicas y codifican el token', () => {
    const http = preparar();
    const api = TestBed.inject(SalaApi);
    api.obtener('a b').subscribe();
    const g = http.expectOne('/api/salas/a%20b');
    expect(g.request.context.get(PETICION_PUBLICA)).toBeTrue();
    g.flush({});
    api.responder('tok', 'Ana').subscribe();
    const p = http.expectOne((r) => r.url === '/api/salas/tok/responder');
    expect(p.request.method).toBe('PATCH');
    expect(p.request.params.get('nombreConsumidor')).toBe('Ana');
    expect(p.request.context.get(PETICION_PUBLICA)).toBeTrue();
    p.flush({});
    http.verify();
  });

  it('crear, listar por producto y eliminar usan la ruta correcta', () => {
    const http = preparar();
    const api = TestBed.inject(SalaApi);
    api.crear(4, 9).subscribe();
    const c = http.expectOne({ method: 'POST', url: '/api/salas' });
    expect(c.request.body).toEqual({ productoId: 4, creadoPorId: 9 });
    c.flush({});
    api.listarPorProducto(4).subscribe();
    http.expectOne({ method: 'GET', url: '/api/salas/producto/4' }).flush([]);
    api.eliminar('tok').subscribe();
    http.expectOne({ method: 'DELETE', url: '/api/salas/tok' }).flush(null);
    http.verify();
  });
});

describe('EstadisticasApi', () => {
  it('envía solo los filtros indicados', () => {
    const http = preparar();
    const api = TestBed.inject(EstadisticasApi);
    api.obtener({ productoId: 5, desde: '2026-01-01' }).subscribe();
    const p = http.expectOne((r) => r.url === '/api/estadisticas');
    expect(p.request.params.get('productoId')).toBe('5');
    expect(p.request.params.get('desde')).toBe('2026-01-01');
    expect(p.request.params.has('hasta')).toBeFalse();
    p.flush({});
    http.verify();
  });

  it('sin filtros no manda parámetros', () => {
    const http = preparar();
    TestBed.inject(EstadisticasApi).obtener().subscribe();
    const p = http.expectOne((r) => r.url === '/api/estadisticas');
    expect(p.request.params.keys().length).toBe(0);
    p.flush({});
    http.verify();
  });
});

describe('EntrevistaApi', () => {
  it('listarDetalladas envía página y filtros solo si existen', () => {
    const http = preparar();
    const api = TestBed.inject(EntrevistaApi);
    api.listarDetalladas(1, 7, 'FINALIZADA').subscribe();
    const a = http.expectOne((r) => r.url === '/api/entrevistas/listado');
    expect(a.request.params.get('page')).toBe('1');
    expect(a.request.params.get('productoId')).toBe('7');
    expect(a.request.params.get('estado')).toBe('FINALIZADA');
    a.flush({});
    api.listar().subscribe();
    const b = http.expectOne((r) => r.url === '/api/entrevistas/listado');
    expect(b.request.params.get('page')).toBe('0');
    expect(b.request.params.has('estado')).toBeFalse();
    b.flush({});
    http.verify();
  });

  it('iniciar, finalizar, reportar fallo, detalle, por sala y eliminar', () => {
    const http = preparar();
    const api = TestBed.inject(EntrevistaApi);
    api.iniciar(1, 2).subscribe();
    const i = http.expectOne({ method: 'POST', url: '/api/entrevistas' });
    expect(i.request.body).toEqual({ salaId: 1, representanteId: 2 });
    i.flush({});
    api.finalizar(5).subscribe();
    http.expectOne({ method: 'PATCH', url: '/api/entrevistas/5/finalizar' }).flush({});
    api.reportarFallo(5).subscribe();
    http.expectOne({ method: 'PATCH', url: '/api/entrevistas/5/fallo' }).flush({});
    api.obtenerDetalle(5).subscribe();
    http.expectOne({ method: 'GET', url: '/api/entrevistas/5/detalle' }).flush({});
    api.obtenerPorSala(3).subscribe();
    http.expectOne({ method: 'GET', url: '/api/entrevistas/sala/3' }).flush([]);
    api.eliminar(5).subscribe();
    http.expectOne({ method: 'DELETE', url: '/api/entrevistas/5' }).flush(null);
    http.verify();
  });
});

describe('GrabacionApi', () => {
  it('iniciar y finalizar usan la ruta de la entrevista', () => {
    const http = preparar();
    const api = TestBed.inject(GrabacionApi);
    api.iniciar(8).subscribe();
    http.expectOne({ method: 'POST', url: '/api/v1/grabaciones/8/iniciar' }).flush({});
    api.finalizar(8, 120, true, false).subscribe();
    const f = http.expectOne({ method: 'POST', url: '/api/v1/grabaciones/8/finalizar' });
    expect(f.request.body).toEqual({ duracionSegundos: 120, tieneAudioCliente: true, esParcial: false });
    f.flush({});
    http.verify();
  });

  it('enviarFragmento arma el formulario con canal, secuencia y hash opcional', () => {
    const http = preparar();
    const api = TestBed.inject(GrabacionApi);
    api.enviarFragmento(8, 'CLIENTE', 3, new Blob(['x']), 'abc').subscribe();
    const p = http.expectOne('/api/v1/grabaciones/8/fragmentos');
    const form = p.request.body as FormData;
    expect(form.get('canal')).toBe('CLIENTE');
    expect(form.get('secuencia')).toBe('3');
    expect(form.get('hashSha256')).toBe('abc');
    expect((form.get('fragmento') as File).name).toBe('cliente_3.webm');
    p.flush({});
    api.enviarFragmento(8, 'REPRESENTANTE', 4, new Blob(['x'])).subscribe();
    const q = http.expectOne('/api/v1/grabaciones/8/fragmentos');
    expect((q.request.body as FormData).has('hashSha256')).toBeFalse();
    q.flush({});
    http.verify();
  });

  it('subir envía el archivo completo con sus datos', () => {
    const http = preparar();
    const api = TestBed.inject(GrabacionApi);
    api
      .subir(8, { blob: new Blob(['x']), duracionSegundos: 60, tieneAudioCliente: false, inesperado: false } as never, true)
      .subscribe();
    const p = http.expectOne('/api/v1/grabaciones');
    const form = p.request.body as FormData;
    expect(form.get('entrevistaId')).toBe('8');
    expect(form.get('duracionSegundos')).toBe('60');
    expect(form.get('tieneAudioCliente')).toBe('false');
    expect(form.get('esParcial')).toBe('true');
    p.flush({});
    http.verify();
  });
});

describe('sesionInterceptor', () => {
  const usuario = signal<UsuarioInfo | null>(null);
  let establecer: jasmine.Spy;
  let navegar: jasmine.Spy;

  beforeEach(() => {
    usuario.set({ id: 1, nombreCompleto: 'A', correo: 'a@a.com', rol: 'REPRESENTANTE', empresaId: 1, debeCambiarContrasena: false, perfilCompleto: true });
    establecer = jasmine.createSpy('establecer');
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        provideHttpClient(withInterceptors([sesionInterceptor])),
        provideHttpClientTesting(),
        { provide: SessionService, useValue: { autenticado: () => usuario() !== null, establecer } },
      ],
    });
    navegar = spyOn(TestBed.inject(Router), 'navigate').and.resolveTo(true);
  });

  function responder401(url: string, contexto?: HttpContext) {
    const http = TestBed.inject(HttpClient);
    const ctl = TestBed.inject(HttpTestingController);
    let error: HttpErrorResponse | undefined;
    http.get(url, { context: contexto }).subscribe({ error: (e) => (error = e) });
    ctl.expectOne(url).flush({}, { status: 401, statusText: 'Unauthorized' });
    ctl.verify();
    return error;
  }

  it('un 401 con sesión la limpia y lleva al ingreso avisando que expiró', () => {
    const error = responder401('/api/productos');
    expect(error?.status).toBe(401);
    expect(establecer).toHaveBeenCalledWith(null);
    expect(navegar).toHaveBeenCalledWith([RUTAS.ingreso], { queryParams: { error: 'sesion_expirada' } });
  });

  it('un 401 sin sesión previa lleva al ingreso sin mensaje de expiración', () => {
    usuario.set(null);
    responder401('/api/productos');
    expect(navegar).toHaveBeenCalledWith([RUTAS.ingreso], { queryParams: {} });
  });

  it('un 401 de una petición pública no toca la sesión', () => {
    responder401('/api/salas/x', new HttpContext().set(PETICION_PUBLICA, true));
    expect(establecer).not.toHaveBeenCalled();
    expect(navegar).not.toHaveBeenCalled();
  });

  it('un 401 de las rutas de ingreso es normal y no cierra nada', () => {
    responder401('/api/auth/ingresar');
    expect(establecer).not.toHaveBeenCalled();
  });

  it('los errores que no son 401 pasan sin tocar la sesión', () => {
    const http = TestBed.inject(HttpClient);
    const ctl = TestBed.inject(HttpTestingController);
    let estado = 0;
    http.get('/api/productos').subscribe({ error: (e) => (estado = e.status) });
    ctl.expectOne('/api/productos').flush({}, { status: 500, statusText: 'Error' });
    expect(estado).toBe(500);
    expect(establecer).not.toHaveBeenCalled();
  });

  it('PETICION_PUBLICA vale falso por defecto', () => {
    expect(new HttpRequest('GET', '/x').context.get(PETICION_PUBLICA)).toBeFalse();
  });
});
