import { errorContrasena, errorNombre, normalizarNombre } from './contrasena';

describe('contrasena (validaciones de formulario)', () => {
  it('rechaza una contraseña vacía', () => {
    expect(errorContrasena('')).toBe('La contraseña es obligatoria.');
  });

  it('rechaza contraseñas demasiado cortas o largas', () => {
    expect(errorContrasena('Ab1')).not.toBeNull();
    expect(errorContrasena('Abcdefghij1234567890X')).not.toBeNull();
  });

  it('exige mayúscula, minúscula y número', () => {
    expect(errorContrasena('abcdefg1')).not.toBeNull();
    expect(errorContrasena('ABCDEFG1')).not.toBeNull();
    expect(errorContrasena('Abcdefgh')).not.toBeNull();
  });

  it('acepta una contraseña válida', () => {
    expect(errorContrasena('Abcdefg1')).toBeNull();
  });

  it('normaliza espacios del nombre', () => {
    expect(normalizarNombre('  Ana   María  Pérez ')).toBe('Ana María Pérez');
  });

  it('valida el nombre completo', () => {
    expect(errorNombre('')).toBe('El nombre completo es obligatorio.');
    expect(errorNombre('A')).toBe('Entre 2 y 100 caracteres.');
    expect(errorNombre('Ana 123')).not.toBeNull();
    expect(errorNombre('María José Núñez')).toBeNull();
  });
});
