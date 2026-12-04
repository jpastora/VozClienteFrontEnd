import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Type } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Observable } from 'rxjs';
import { CompraApi } from './compra-api';
import { CuentaApi } from './cuenta-api';
import { GuiaApi } from './guia-api';
import { PanelApi } from './panel-api';
import { PaqueteApi } from './paquete-api';
import { RepresentanteApi } from './representante-api';
import { SaldoApi } from './saldo-api';

type Metodo = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';

interface Caso {
  descripcion: string;
  llamar: () => Observable<unknown>;
  metodo: Metodo;
  url: string;
  cuerpo?: unknown;
}

/**
 * Cada método de los servicios HTTP debe pedir al back-end el verbo y la ruta correctos: si alguien
 * cambia una ruta sin querer, la pantalla deja de hablar con la API aunque compile.
 */
function probar<T>(servicio: Type<T>, nombre: string, casos: (api: T) => Caso[]) {
  describe(nombre, () => {
    let api: T;
    let controlador: HttpTestingController;

    beforeEach(() => {
      TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
      api = TestBed.inject(servicio);
      controlador = TestBed.inject(HttpTestingController);
    });

    afterEach(() => controlador.verify());

    // Los casos dependen de la instancia: se arman al ejecutar cada prueba.
    it('cada método usa el verbo y la ruta de la API', () => {
      for (const caso of casos(api)) {
        caso.llamar().subscribe();
        const peticion = controlador.expectOne((p) => p.url === caso.url && p.method === caso.metodo);
        if (caso.cuerpo !== undefined) {
          expect(peticion.request.body).withContext(caso.descripcion).toEqual(caso.cuerpo);
        }
        peticion.flush(null);
      }
    });
  });
}

probar(SaldoApi, 'SaldoApi', (api) => [
  { descripcion: 'saldo', llamar: () => api.obtener(), metodo: 'GET', url: '/api/saldo' },
  { descripcion: 'consumos', llamar: () => api.consumos(), metodo: 'GET', url: '/api/saldo/consumos' },
]);

probar(PanelApi, 'PanelApi', (api) => [
  { descripcion: 'panel global', llamar: () => api.obtener(), metodo: 'GET', url: '/api/panel-global' },
]);

probar(CompraApi, 'CompraApi', (api) => [
  { descripcion: 'anular', llamar: () => api.anular(4), metodo: 'DELETE', url: '/api/compras/4' },
  { descripcion: 'por empresa', llamar: () => api.listarPorEmpresa(2), metodo: 'GET', url: '/api/compras/empresa/2' },
  { descripcion: 'por paquete', llamar: () => api.listarPorPaquete(3), metodo: 'GET', url: '/api/compras/paquete/3' },
]);

probar(PaqueteApi, 'PaqueteApi', (api) => [
  { descripcion: 'activos', llamar: () => api.listarActivos(), metodo: 'GET', url: '/api/paquetes/activos' },
  { descripcion: 'todos', llamar: () => api.listarTodos(), metodo: 'GET', url: '/api/paquetes' },
  { descripcion: 'activar', llamar: () => api.activar(5), metodo: 'PATCH', url: '/api/paquetes/5/activar' },
  { descripcion: 'desactivar', llamar: () => api.desactivar(5), metodo: 'PATCH', url: '/api/paquetes/5/desactivar' },
  { descripcion: 'recomendar', llamar: () => api.recomendar(5), metodo: 'PATCH', url: '/api/paquetes/5/recomendar' },
  {
    descripcion: 'quitar recomendado',
    llamar: () => api.quitarRecomendado(5),
    metodo: 'PATCH',
    url: '/api/paquetes/5/quitar-recomendado',
  },
  { descripcion: 'eliminar', llamar: () => api.eliminar(5), metodo: 'DELETE', url: '/api/paquetes/5' },
]);

probar(RepresentanteApi, 'RepresentanteApi', (api) => [
  { descripcion: 'listar', llamar: () => api.listar(), metodo: 'GET', url: '/api/representantes' },
  { descripcion: 'activar', llamar: () => api.activar(8), metodo: 'PATCH', url: '/api/representantes/8/activar' },
  { descripcion: 'desactivar', llamar: () => api.desactivar(8), metodo: 'PATCH', url: '/api/representantes/8/desactivar' },
  {
    descripcion: 'reenviar contraseña',
    llamar: () => api.reenviarContrasena(8),
    metodo: 'POST',
    url: '/api/representantes/8/contrasena-temporal',
  },
  { descripcion: 'eliminar', llamar: () => api.eliminar(8), metodo: 'DELETE', url: '/api/representantes/8' },
]);

probar(CuentaApi, 'CuentaApi', (api) => [
  { descripcion: 'eliminar', llamar: () => api.eliminar(6), metodo: 'DELETE', url: '/api/cuentas/6' },
  {
    descripcion: 'reenviar contraseña',
    llamar: () => api.reenviarContrasena(6),
    metodo: 'POST',
    url: '/api/cuentas/6/contrasena-temporal',
  },
  { descripcion: 'historial', llamar: () => api.historial(6), metodo: 'GET', url: '/api/cuentas/6/cambios-rol' },
]);

probar(GuiaApi, 'GuiaApi', (api) => [
  { descripcion: 'por empresa', llamar: () => api.listarPorEmpresa(2), metodo: 'GET', url: '/api/guias/empresa/2' },
  { descripcion: 'obtener', llamar: () => api.obtener(9), metodo: 'GET', url: '/api/guias/9' },
  { descripcion: 'eliminar', llamar: () => api.eliminar(9), metodo: 'DELETE', url: '/api/guias/9' },
]);

describe('CuentaApi.listar', () => {
  let api: CuentaApi;
  let controlador: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    api = TestBed.inject(CuentaApi);
    controlador = TestBed.inject(HttpTestingController);
  });

  afterEach(() => controlador.verify());

  it('sin empresa pide todas las cuentas, sin filtro', () => {
    api.listar().subscribe();
    const peticion = controlador.expectOne('/api/cuentas');
    expect(peticion.request.params.has('empresaId')).toBeFalse();
    peticion.flush([]);
  });

  it('con empresa agrega el filtro empresaId', () => {
    api.listar(7).subscribe();
    const peticion = controlador.expectOne((p) => p.url === '/api/cuentas');
    expect(peticion.request.params.get('empresaId')).toBe('7');
    peticion.flush([]);
  });
});
