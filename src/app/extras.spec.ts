import { Component, signal } from '@angular/core';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { MediaStreamDirective } from './videollamada/media-stream.directive';
import { UiDemo } from './ui-demo/ui-demo';
import { ProductDetail } from './product-detail/product-detail';
import { HomeDemoComponent } from './home/home-demo/home-demo.component';
import { HomeNavComponent } from './home/home-nav/home-nav.component';
import { HomePasosComponent } from './home/home-pasos/home-pasos.component';
import { HomeFuncionalidadesComponent } from './home/home-funcionalidades/home-funcionalidades.component';
import { ENLACES_SECCION, FUNCIONALIDADES, PASOS, TRANSCRIPCION_DEMO } from './home/home-contenido';
import { SessionService } from './services/session';

@Component({
  imports: [MediaStreamDirective],
  template: '<video [mediaStream]="flujo()"></video>',
})
class AnfitrionVideo {
  flujo = signal<MediaStream | null>(null);
}

describe('componentes con entradas obligatorias', () => {
  beforeEach(() => {
    sessionStorage.clear();
    TestBed.configureTestingModule({
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    });
  });

  it('UiDemo se dibuja', () => {
    const fixture = TestBed.createComponent(UiDemo);
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent.length).toBeGreaterThan(0);
  });

  it('MediaStreamDirective asigna el flujo al video', () => {
    const fixture = TestBed.createComponent(AnfitrionVideo);
    fixture.detectChanges();
    const video: HTMLVideoElement = fixture.nativeElement.querySelector('video');
    spyOn(video, 'play').and.returnValue(Promise.resolve());
    const flujo = new MediaStream();

    fixture.componentInstance.flujo.set(flujo);
    fixture.detectChanges();
    expect(video.srcObject).toBe(flujo);

    fixture.componentInstance.flujo.set(null);
    fixture.detectChanges();
    expect(video.srcObject).toBeNull();
  });

  it('HomeDemo muestra las líneas de la transcripción', () => {
    const fixture = TestBed.createComponent(HomeDemoComponent);
    fixture.componentRef.setInput('lineas', TRANSCRIPCION_DEMO);
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain(TRANSCRIPCION_DEMO[0].texto.slice(0, 10));
  });

  it('HomeNav muestra los enlaces de sección con y sin sesión', () => {
    const fixture = TestBed.createComponent(HomeNavComponent);
    fixture.componentRef.setInput('enlaces', ENLACES_SECCION);
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain(ENLACES_SECCION[0].texto);

    fixture.componentRef.setInput('conSesion', true);
    fixture.detectChanges();
    window.dispatchEvent(new Event('scroll'));
    fixture.detectChanges();
    expect(fixture.componentInstance).toBeTruthy();
  });

  it('HomePasos y HomeFuncionalidades muestran su contenido', () => {
    const pasos = TestBed.createComponent(HomePasosComponent);
    pasos.componentRef.setInput('pasos', PASOS);
    pasos.detectChanges();
    expect(pasos.nativeElement.textContent).toContain(PASOS[0].titulo);

    const funcionalidades = TestBed.createComponent(HomeFuncionalidadesComponent);
    funcionalidades.componentRef.setInput('funcionalidades', FUNCIONALIDADES);
    funcionalidades.detectChanges();
    expect(funcionalidades.nativeElement.textContent).toContain(FUNCIONALIDADES[0].titulo);
  });

  it('ProductDetail se crea con un id de producto', () => {
    TestBed.inject(SessionService).establecer({
      id: 1,
      nombreCompleto: 'Ana',
      correo: 'a@b.c',
      rol: 'CLIENTE_ADMINISTRADOR',
      empresaId: 1,
      debeCambiarContrasena: false,
      perfilCompleto: true,
    });
    const fixture = TestBed.createComponent(ProductDetail);
    fixture.componentRef.setInput('id', '3');
    fixture.detectChanges();
    expect(fixture.componentInstance).toBeTruthy();
  });
});
