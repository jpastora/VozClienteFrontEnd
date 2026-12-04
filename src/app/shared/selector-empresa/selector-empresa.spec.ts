import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { EmpresaApi } from '../../core/empresa-api';
import { SessionService } from '../../services/session';
import { SelectorEmpresa, sinTildes } from './selector-empresa';

describe('SelectorEmpresa', () => {
  const empresas = [
    { id: 2, nombre: 'México Digital' },
    { id: 1, nombre: 'Coca Cola' },
  ];
  const seleccionar = jasmine.createSpy('seleccionarEmpresa');

  function crear() {
    seleccionar.calls.reset();
    TestBed.configureTestingModule({
      providers: [
        { provide: EmpresaApi, useValue: { cambios: () => 0, listar: () => of(empresas) } },
        { provide: SessionService, useValue: { seleccionarEmpresa: seleccionar } },
      ],
    });
    const fixture = TestBed.createComponent(SelectorEmpresa);
    fixture.detectChanges();
    return fixture;
  }

  const abrir = (f: ReturnType<typeof crear>) => {
    const input = f.nativeElement.querySelector('input') as HTMLInputElement;
    input.dispatchEvent(new Event('focus'));
    f.detectChanges();
    return input;
  };

  it('sinTildes ignora mayúsculas y tildes', () => {
    expect(sinTildes('México')).toBe('mexico');
  });

  it('lista las empresas ordenadas por nombre al abrir', () => {
    const f = crear();
    abrir(f);
    const nombres = [...f.nativeElement.querySelectorAll('li')].map((li) => (li as HTMLElement).textContent!.trim());
    expect(nombres).toEqual(['Coca Cola', 'México Digital']);
  });

  it('filtra al escribir sin importar tildes', () => {
    const f = crear();
    const input = abrir(f);
    input.value = 'mexi';
    input.dispatchEvent(new Event('input'));
    f.detectChanges();
    const items = f.nativeElement.querySelectorAll('li');
    expect(items.length).toBe(1);
    expect(items[0].textContent).toContain('México Digital');
  });

  it('muestra un mensaje si ninguna empresa coincide', () => {
    const f = crear();
    const input = abrir(f);
    input.value = 'zzz';
    input.dispatchEvent(new Event('input'));
    f.detectChanges();
    expect(f.nativeElement.textContent).toContain('Ninguna empresa coincide.');
  });

  it('al elegir una empresa la guarda en la sesión y cierra la lista', () => {
    const f = crear();
    abrir(f);
    (f.nativeElement.querySelector('li') as HTMLElement).click();
    f.detectChanges();
    expect(seleccionar).toHaveBeenCalledOnceWith(1);
    expect(f.nativeElement.querySelector('ul')).toBeNull();
  });

  it('Enter elige la opción activa con el teclado', () => {
    const f = crear();
    const input = abrir(f);
    input.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown' }));
    input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }));
    expect(seleccionar).toHaveBeenCalledOnceWith(2);
  });
});
