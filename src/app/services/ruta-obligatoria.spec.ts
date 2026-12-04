import { RUTAS } from '../core/rutas';
import { UsuarioInfo } from '../interfaces/usuario';
import { rutaObligatoria } from './session';

const base: UsuarioInfo = {
  id: 1,
  nombreCompleto: 'Ana Pérez',
  correo: 'ana@correo.com',
  rol: 'CLIENTE_ADMINISTRADOR',
  empresaId: 1,
  debeCambiarContrasena: false,
  perfilCompleto: true,
};

describe('rutaObligatoria', () => {
  it('no obliga nada si la cuenta está en regla', () => {
    expect(rutaObligatoria(base)).toBeNull();
  });

  it('obliga a cambiar la contraseña temporal primero', () => {
    expect(rutaObligatoria({ ...base, debeCambiarContrasena: true, perfilCompleto: false })).toBe(RUTAS.cambiarContrasena);
  });

  it('obliga a completar el perfil tras el primer ingreso con Google', () => {
    expect(rutaObligatoria({ ...base, perfilCompleto: false })).toBe(RUTAS.completarPerfil);
  });
});
