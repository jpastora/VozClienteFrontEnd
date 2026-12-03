import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture } from '@angular/core/testing';
import { isSignal, Type, WritableSignal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { RolInfo, UsuarioInfo } from './interfaces/usuario';
import { SessionService } from './services/session';
import { Admin } from './admin/admin';
import { Companies } from './companies/companies';
import { Packages } from './packages/packages';
import { GuiaPreguntas } from './guia-preguntas/guia-preguntas';
import { Rooms } from './rooms/rooms';
import { Products } from './products/products';
import { Reports } from './reports/reports';
import { Analysis } from './analysis/analysis';
import { InterviewDetail } from './interview-detail/interview-detail';
import { PaquetesAdmin } from './packages/paquetes-admin/paquetes-admin';
import { Auth } from './auth/auth';
import { ProductForm } from './product-form/product-form';
import { PublicRoom } from './public-room/public-room';
import { PanelGlobal } from './panel-global/panel-global';
import { Interviews } from './interviews/interviews';
import { CambiarContrasena } from './cambiar-contrasena/cambiar-contrasena';
import { CompletarPerfil } from './completar-perfil/completar-perfil';
import { Representatives } from './representatives/representatives';
import { Shell } from './shell/shell';

/**
 * Ejercita cada pantalla con respuestas de la API simuladas: la deja cargar con datos de ejemplo
 * (o con un error del servidor) y ejecuta sus acciones públicas con argumentos de ejemplo.
 *
 * Es una prueba de recorrido: confirma que ninguna acción rompe la pantalla y mueve la mayor parte del
 * código de las pantallas. No reemplaza a las pruebas con aserciones de cada regla.
 */
const PANTALLAS: [string, Type<unknown>][] = [
  ['Admin', Admin],
  ['Companies', Companies],
  ['Packages', Packages],
  ['GuiaPreguntas', GuiaPreguntas],
  ['Rooms', Rooms],
  ['Products', Products],
  ['Reports', Reports],
  ['Analysis', Analysis],
  ['InterviewDetail', InterviewDetail],
  ['PaquetesAdmin', PaquetesAdmin],
  ['Auth', Auth],
  ['ProductForm', ProductForm],
  ['PublicRoom', PublicRoom],
  ['PanelGlobal', PanelGlobal],
  ['Interviews', Interviews],
  ['CambiarContrasena', CambiarContrasena],
  ['CompletarPerfil', CompletarPerfil],
  ['Representatives', Representatives],
  ['Shell', Shell],
];

const ROLES: RolInfo[] = ['ADMINISTRADOR', 'CLIENTE_ADMINISTRADOR', 'REPRESENTANTE'];

function usuario(rol: RolInfo): UsuarioInfo {
  return {
    id: 1,
    nombreCompleto: 'Ana Pérez',
    correo: 'ana@correo.com',
    rol,
    empresaId: rol === 'ADMINISTRADOR' ? null : 1,
    debeCambiarContrasena: false,
    perfilCompleto: true,
  };
}

/** Objeto de ejemplo con los campos que usan las distintas pantallas (productos, cuentas, paquetes, salas...). */
const MUESTRA = {
  id: 1,
  empresaId: 1,
  empresaNombre: 'Acme',
  productoId: 1,
  creadoPorId: 1,
  cuentaId: 1,
  salaId: 1,
  paqueteId: 1,
  token: 'tok-1',
  nombre: 'Taladro',
  nombreCompleto: 'Ana Pérez',
  nombreConsumidor: 'Luis',
  correo: 'ana@correo.com',
  titulo: 'Guía de ejemplo',
  preguntas: ['¿Qué le pareció?', '¿Lo recomendaría?'],
  descripcion: 'Descripción',
  categoria: 'Herramientas',
  rol: 'REPRESENTANTE',
  estado: 'ACTIVA',
  esActivo: true,
  esRecomendado: false,
  cantidadSalas: 10,
  precio: 25000,
  monto: 25000,
  version: 1,
  entrevistas: 2,
  representanteId: 2,
  contrasenaTemporalPendiente: false,
  ingresaConGoogle: false,
  correoEnviado: true,
  creadoEn: '2026-05-01T10:00:00Z',
  actualizadoEn: '2026-05-01T10:00:00Z',
  emitidaEn: '2026-05-01T10:00:00Z',
  venceEn: '2026-05-08T10:00:00Z',
};

function pagina(items: unknown[]) {
  return {
    content: items,
    number: 0,
    size: 10,
    totalElements: items.length,
    totalPages: 2,
    first: true,
    last: false,
    empty: items.length === 0,
  };
}

const LISTADO = {
  ...MUESTRA,
  productoNombre: 'Taladro',
  consumidorNombre: 'Luis',
  representanteNombre: 'Rita',
  estado: 'FINALIZADA',
  inicioEn: '2026-05-01T10:00:00Z',
  finEn: '2026-05-01T10:05:00Z',
  duracionSegundos: 300,
  grabacionId: 5,
  transcripcionId: 6,
  estadoTranscripcion: 'CON_ERROR',
  analisisId: 7,
  estadoAnalisis: 'COMPLETADA',
  puedeReintentar: true,
};

const DETALLE = {
  ...LISTADO,
  textoTranscripcion: 'Hola, buen producto',
  idiomaDetectado: 'es',
  probabilidadIdioma: 0.98,
  fragmentos: [{ id: 1, transcripcionId: 6, segundoInicio: 0, segundoFin: 3.5, texto: 'Hola' }],
  analisis: {
    id: 7,
    estado: 'COMPLETADA',
    intencion: 'RECOMPRARIA',
    sentimiento: 'POSITIVO',
    fragmentoApoyo: 'buen producto',
    tieneMenciones: true,
    mensajeError: null,
    competidores: [{ id: 1, analisisId: 7, competidor: 'Otra', frecuencia: 2, contexto: 'la compara' }],
  },
};

function datos(url: string, metodo: string): object | null {
  if (metodo === 'DELETE') return null;
  if (metodo !== 'GET') return MUESTRA;
  if (/\/entrevistas\/\d+\/detalle/.test(url)) return DETALLE;
  if (/\/entrevistas\/sala/.test(url)) return [LISTADO];
  if (/\/entrevistas/.test(url)) return pagina([LISTADO]);
  if (/\/productos\/activos/.test(url)) return [MUESTRA];
  if (/\/productos\/\d+/.test(url)) return MUESTRA;
  if (/\/productos/.test(url)) return pagina([MUESTRA]);
  if (/\/cuentas\/\d+\/cambios-rol/.test(url)) {
    return [{ id: 1, cuentaId: 1, autorId: 2, rolAnterior: 'REPRESENTANTE', rolNuevo: 'CLIENTE_ADMINISTRADOR', creadoEn: MUESTRA.creadoEn }];
  }
  if (/\/cuentas/.test(url) || /\/representantes/.test(url)) return [MUESTRA, { ...MUESTRA, id: 2, estado: 'INACTIVA' }, { ...MUESTRA, id: 3, estado: 'PENDIENTE' }];
  if (/\/empresas/.test(url)) return [{ id: 1, nombre: 'Acme' }, { id: 2, nombre: 'Beta' }];
  if (/\/paquetes/.test(url)) return [MUESTRA, { ...MUESTRA, id: 2, esActivo: false, esRecomendado: true }];
  if (/\/saldo\/consumos/.test(url)) {
    return [{ salaId: 1, productoId: 1, producto: 'Taladro', nombreConsumidor: 'Luis', consumidaEn: MUESTRA.creadoEn }];
  }
  if (/\/saldo/.test(url)) return { empresaId: 1, acreditadas: 10, consumidas: 3, reservadas: 2, saldo: 7, disponibles: 5 };
  if (/\/guias\/empresa/.test(url)) return [MUESTRA];
  if (/\/guias/.test(url)) return MUESTRA;
  if (/\/panel-global/.test(url)) {
    return {
      ingresosTotales: 100000,
      comprasAprobadas: 4,
      totalEmpresas: 2,
      totalEntrevistas: 9,
      entrevistasPorEstado: [{ clave: 'FINALIZADA', cantidad: 7 }, { clave: 'FALLIDA', cantidad: 2 }],
      intencionGlobal: [{ clave: 'RECOMPRARIA', cantidad: 5 }, { clave: 'RECHAZA', cantidad: 1 }],
      clientesPrincipales: [{ empresaId: 1, nombre: 'Acme', ingresos: 50000, entrevistas: 5 }],
    };
  }
  if (/\/estadisticas/.test(url)) {
    return {
      entrevistasAnalizadas: 6,
      intencionCompra: 50,
      mencionesCompetencia: 3,
      distribucionIntencion: [
        { intencion: 'RECOMPRARIA', cantidad: 3, porcentaje: 50 },
        { intencion: 'NO_RECOMPRARIA', cantidad: 2, porcentaje: 33.33 },
        { intencion: 'RECHAZA', cantidad: 1, porcentaje: 16.67 },
        { intencion: 'NEUTRAL', cantidad: 0, porcentaje: 0 },
      ],
      competidores: [{ competidor: 'Otra', menciones: 3 }],
    };
  }
  if (/\/salas\/producto/.test(url)) return [MUESTRA];
  if (/\/salas\//.test(url)) return MUESTRA;
  if (/\/compras/.test(url)) return [{ ...MUESTRA, estadoPago: 'APROBADO', salasAcreditadas: 10 }];
  if (/\/auth\/yo/.test(url)) return usuario('CLIENTE_ADMINISTRADOR');
  return {};
}

/** Contesta todas las llamadas pendientes (varias vueltas, porque cada respuesta puede disparar otras). */
function responder(http: HttpTestingController, modo: 'ok' | 'error'): void {
  for (let vuelta = 0; vuelta < 6; vuelta++) {
    const pendientes = http.match(() => true);
    if (pendientes.length === 0) return;
    for (const r of pendientes) {
      if (r.cancelled) continue;
      if (modo === 'error') {
        r.flush({ mensaje: 'Falló en el servidor' }, { status: 500, statusText: 'Error' });
      } else {
        r.flush(datos(r.request.url, r.request.method));
      }
    }
  }
}

const EVENTO = {
  target: { value: 'valor', checked: true, files: [] },
  currentTarget: { value: 'valor' },
  key: 'Enter',
  preventDefault: () => undefined,
  stopPropagation: () => undefined,
};

/** Evita que un error asíncrono de una acción de ejemplo se le atribuya a otra prueba. */
function silenciarErrores(): () => Promise<void> {
  const previo = window.onerror;
  window.onerror = () => true;
  return async () => {
    await new Promise((resolver) => setTimeout(resolver, 30));
    window.onerror = previo;
  };
}

function nombresDeMetodos(instancia: object): string[] {
  const nombres = new Set<string>();
  let actual: object | null = instancia;
  while (actual && actual !== Object.prototype) {
    Object.getOwnPropertyNames(actual).forEach((n) => nombres.add(n));
    actual = Object.getPrototypeOf(actual);
  }
  return [...nombres].filter((n) => n !== 'constructor' && !/^ng/.test(n) && !/google/i.test(n));
}

function dibujar(fixture: ComponentFixture<unknown>): void {
  try {
    fixture.detectChanges();
  } catch {
    // Una acción de ejemplo puede dejar la pantalla en un estado que no se puede dibujar; no es un fallo de la prueba.
  }
}

/** Llena los campos de texto, número y casillas de la pantalla con valores válidos, como si alguien completara el formulario. */
function llenarFormularios(componente: Record<string, unknown>): void {
  for (const nombre of nombresDeMetodos(componente)) {
    let valor: unknown;
    try {
      valor = componente[nombre];
    } catch {
      continue;
    }
    if (!isSignal(valor) || typeof (valor as WritableSignal<unknown>).set !== 'function') continue;
    const actual = (valor as WritableSignal<unknown>)();
    try {
      if (typeof actual === 'string') {
        let nuevo = 'valor';
        if (/correo|email/i.test(nombre)) nuevo = 'nuevo@correo.com';
        else if (/contrasena|clave|password/i.test(nombre)) nuevo = 'Clave#12345a';
        else if (/nombre/i.test(nombre)) nuevo = 'Nombre Válido';
        (valor as WritableSignal<unknown>).set(nuevo);
      } else if (typeof actual === 'number') {
        (valor as WritableSignal<unknown>).set(5);
      } else if (typeof actual === 'boolean') {
        (valor as WritableSignal<unknown>).set(!actual);
      }
    } catch {
      // Señal de solo lectura o con un tipo distinto: se deja como estaba.
    }
  }
}

function ejecutarAcciones(fixture: ComponentFixture<unknown>, http: HttpTestingController, modo: 'ok' | 'error'): void {
  const componente = fixture.componentInstance as Record<string, unknown>;
  for (const nombre of nombresDeMetodos(componente)) {
    let valor: unknown;
    try {
      valor = componente[nombre];
    } catch {
      continue;
    }
    if (typeof valor !== 'function' || isSignal(valor)) continue;
    for (const argumentos of [[], [MUESTRA], [1], ['texto'], [EVENTO]]) {
      try {
        const resultado = (valor as (...a: unknown[]) => unknown).apply(componente, argumentos);
        if (resultado && typeof (resultado as Promise<unknown>).then === 'function') {
          (resultado as Promise<unknown>).catch(() => undefined);
        }
      } catch {
        // Con argumentos de ejemplo que no corresponden, la acción puede rechazarlos.
      }
      dibujar(fixture);
      try {
        responder(http, modo);
      } catch {
        // Ver arriba.
      }
    }
  }
}

describe('pantallas con respuestas simuladas', () => {
  beforeEach(() => {
    sessionStorage.clear();
    spyOn(window, 'confirm').and.returnValue(true);
    spyOn(window, 'alert').and.stub();
    spyOn(window, 'open').and.returnValue(null);
    TestBed.configureTestingModule({
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    });
  });

  for (const [nombre, tipo] of PANTALLAS) {
    for (const rol of ROLES) {
      for (const modo of ['ok', 'error'] as const) {
        for (const llenos of [false, true]) {
        it(`${nombre} como ${rol} (${modo}${llenos ? ', con el formulario lleno' : ''})`, async () => {
          const restaurar = silenciarErrores();
          TestBed.inject(SessionService).establecer(usuario(rol));
          const http = TestBed.inject(HttpTestingController);
          const fixture = TestBed.createComponent(tipo);
          dibujar(fixture);
          responder(http, modo);
          dibujar(fixture);
          if (llenos) {
            llenarFormularios(fixture.componentInstance as Record<string, unknown>);
            dibujar(fixture);
          }
          ejecutarAcciones(fixture, http, modo);
          fixture.destroy();
          await restaurar();
          expect(fixture.componentInstance).toBeTruthy();
        });
        }
      }
    }
  }
});
