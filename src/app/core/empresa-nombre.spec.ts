import { EMPRESA_MAX, errorNombreEmpresa, normalizarEmpresa } from './empresa-nombre';

describe('empresa-nombre', () => {
  it('normaliza espacios', () => {
    expect(normalizarEmpresa('  Coca   Cola ')).toBe('Coca Cola');
  });

  it('exige el nombre', () => {
    expect(errorNombreEmpresa('   ')).toBe('El nombre de la empresa es obligatorio.');
  });

  it('valida el largo mínimo y máximo', () => {
    expect(errorNombreEmpresa('A')).not.toBeNull();
    expect(errorNombreEmpresa('A'.repeat(EMPRESA_MAX + 1))).not.toBeNull();
    expect(errorNombreEmpresa('A'.repeat(EMPRESA_MAX))).toBeNull();
  });

  it('acepta un nombre válido', () => {
    expect(errorNombreEmpresa('Brightcode Labs')).toBeNull();
  });
});
