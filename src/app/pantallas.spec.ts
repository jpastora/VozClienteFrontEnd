import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { Type } from '@angular/core';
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
import { LogoComponent } from './shared/logo/logo.component';
import { HomeComponent } from './home/home.component';
import { HomePaquetesComponent } from './home/home-paquetes/home-paquetes.component';

/**
 * Prueba de humo de las pantallas: cada una debe poder crearse y dibujarse con cada perfil
 * (administrador de la plataforma, cliente-administrador y representante) sin lanzar errores.
 * Las llamadas a la API quedan sin responder: aquí solo se verifica el arranque de la pantalla.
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
  ['LogoComponent', LogoComponent],
  ['HomeComponent', HomeComponent],
  ['HomePaquetesComponent', HomePaquetesComponent],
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

describe('pantallas (prueba de humo)', () => {
  beforeEach(() => {
    sessionStorage.clear();
    TestBed.configureTestingModule({
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    });
  });

  for (const [nombre, tipo] of PANTALLAS) {
    for (const rol of ROLES) {
      it(`${nombre} se crea y se dibuja como ${rol}`, () => {
        TestBed.inject(SessionService).establecer(usuario(rol));
        const fixture = TestBed.createComponent(tipo);
        fixture.detectChanges();
        expect(fixture.componentInstance).toBeTruthy();
      });
    }
  }
});
