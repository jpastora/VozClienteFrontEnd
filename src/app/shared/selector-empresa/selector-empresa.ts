import { Component, effect, inject, signal, computed } from '@angular/core';
import { EmpresaApi } from '../../core/empresa-api';
import { EmpresaDTO } from '../../core/models';
import { SessionService } from '../../services/session';

/** Minúsculas y sin tildes, para que "mexico" encuentre "México". */
export function sinTildes(texto: string): string {
  return texto.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();
}

/**
 * Buscador de empresas (autocompletar) para las pantallas que piden elegir una empresa.
 * Tiene el mismo formato que el selector «Empresa que atiendes» del menú lateral; al elegir una
 * empresa se guarda en la sesión y la pantalla muestra de inmediato los datos de esa empresa.
 */
@Component({
  selector: 'vc-selector-empresa',
  styleUrl: './selector-empresa.css',
  templateUrl: './selector-empresa.html',
})
export class SelectorEmpresa {
  private readonly sesion = inject(SessionService);
  private readonly empresaApi = inject(EmpresaApi);

  protected readonly empresas = signal<EmpresaDTO[]>([]);
  protected readonly errorEmpresas = signal(false);

  protected readonly texto = signal('');
  protected readonly listaAbierta = signal(false);
  protected readonly indiceActivo = signal(0);

  /** Empresas que coinciden con lo escrito, ordenadas por nombre. */
  protected readonly opciones = computed(() => {
    const consulta = sinTildes(this.texto().trim());
    return this.empresas().filter((e) => sinTildes(e.nombre).includes(consulta));
  });

  constructor() {
    // Carga la lista al mostrarse y de nuevo cuando se crea o renombra una empresa.
    effect(() => {
      this.empresaApi.cambios();
      this.cargar();
    });
  }

  protected cargar(): void {
    this.errorEmpresas.set(false);
    this.empresaApi.listar().subscribe({
      next: (lista) => this.empresas.set([...lista].sort((a, b) => a.nombre.localeCompare(b.nombre))),
      error: () => this.errorEmpresas.set(true),
    });
  }

  protected abrir(evento: Event): void {
    (evento.target as HTMLInputElement).select();
    this.indiceActivo.set(0);
    this.listaAbierta.set(true);
  }

  protected cerrar(): void {
    this.listaAbierta.set(false);
  }

  protected escribir(evento: Event): void {
    this.texto.set((evento.target as HTMLInputElement).value);
    this.indiceActivo.set(0);
    this.listaAbierta.set(true);
  }

  protected teclado(evento: KeyboardEvent): void {
    const total = this.opciones().length;
    switch (evento.key) {
      case 'ArrowDown':
        evento.preventDefault();
        this.listaAbierta.set(true);
        this.indiceActivo.update((i) => (total ? (i + 1) % total : 0));
        break;
      case 'ArrowUp':
        evento.preventDefault();
        this.listaAbierta.set(true);
        this.indiceActivo.update((i) => (total ? (i - 1 + total) % total : 0));
        break;
      case 'Enter': {
        if (!this.listaAbierta()) return;
        evento.preventDefault();
        const opcion = this.opciones()[this.indiceActivo()];
        if (opcion) this.elegir(opcion);
        break;
      }
      case 'Escape':
        this.cerrar();
        break;
    }
  }

  /** Guarda la empresa en la sesión: la pantalla se muestra sola con sus datos, sin recargar. */
  protected elegir(empresa: EmpresaDTO): void {
    this.cerrar();
    this.sesion.seleccionarEmpresa(empresa.id);
  }
}
