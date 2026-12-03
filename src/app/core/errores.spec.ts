import { HttpErrorResponse } from '@angular/common/http';
import { mensajeServidor } from './errores';

describe('mensajeServidor', () => {
  it('devuelve el mensaje del back-end', () => {
    const err = new HttpErrorResponse({ status: 409, error: { mensaje: ' No se puede eliminar. ' } });
    expect(mensajeServidor(err)).toBe('No se puede eliminar.');
  });

  it('devuelve nulo si no hay mensaje', () => {
    expect(mensajeServidor(new HttpErrorResponse({ status: 500, error: null }))).toBeNull();
    expect(mensajeServidor(new HttpErrorResponse({ status: 500, error: { mensaje: '  ' } }))).toBeNull();
    expect(mensajeServidor(new HttpErrorResponse({ status: 500, error: { mensaje: 5 } }))).toBeNull();
  });
});
