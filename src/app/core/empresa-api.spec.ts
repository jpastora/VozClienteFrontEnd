import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { EmpresaApi } from './empresa-api';

describe('EmpresaApi', () => {
  let api: EmpresaApi;
  let controlador: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    api = TestBed.inject(EmpresaApi);
    controlador = TestBed.inject(HttpTestingController);
  });

  afterEach(() => controlador.verify());

  it('listar pide GET /api/empresas y no avisa cambios', () => {
    api.listar().subscribe();
    const peticion = controlador.expectOne('/api/empresas');
    expect(peticion.request.method).toBe('GET');
    peticion.flush([]);
    expect(api.cambios()).toBe(0);
  });

  it('crear envía el nombre y avisa el cambio al terminar', () => {
    api.crear('Acme').subscribe();
    const peticion = controlador.expectOne('/api/empresas');
    expect(peticion.request.method).toBe('POST');
    expect(peticion.request.body).toEqual({ nombre: 'Acme' });
    expect(api.cambios()).toBe(0);
    peticion.flush({ id: 1, nombre: 'Acme' });
    expect(api.cambios()).toBe(1);
  });

  it('renombrar usa PUT con el id en la ruta y avisa el cambio', () => {
    api.renombrar(5, 'Nuevo').subscribe();
    const peticion = controlador.expectOne('/api/empresas/5');
    expect(peticion.request.method).toBe('PUT');
    expect(peticion.request.body).toEqual({ nombre: 'Nuevo' });
    peticion.flush({ id: 5, nombre: 'Nuevo' });
    expect(api.cambios()).toBe(1);
  });

  it('eliminar usa DELETE y avisa el cambio solo si salió bien', () => {
    api.eliminar(5).subscribe();
    const peticion = controlador.expectOne('/api/empresas/5');
    expect(peticion.request.method).toBe('DELETE');
    peticion.flush(null);
    expect(api.cambios()).toBe(1);
  });

  it('si el back responde 409 al eliminar, no avisa cambio', () => {
    let estado = 0;
    api.eliminar(5).subscribe({ error: (e) => (estado = e.status) });
    controlador.expectOne('/api/empresas/5').flush({ message: 'tiene datos' }, { status: 409, statusText: 'Conflict' });
    expect(estado).toBe(409);
    expect(api.cambios()).toBe(0);
  });
});
