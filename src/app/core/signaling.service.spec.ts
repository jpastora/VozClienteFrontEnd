import { SignalingService } from './signaling.service';
import { SenalMensaje } from './models';

/** WebSocket de mentira que permite disparar a mano la apertura, los mensajes y el cierre. */
class WebSocketFalso {
  static readonly OPEN = 1;
  static instancias: WebSocketFalso[] = [];
  readyState = 0;
  enviados: string[] = [];
  onopen: (() => void) | null = null;
  onmessage: ((e: { data: string }) => void) | null = null;
  onclose: ((e: { code: number; reason: string }) => void) | null = null;
  constructor(public url: string) {
    WebSocketFalso.instancias.push(this);
  }
  send(dato: string): void {
    this.enviados.push(dato);
  }
  close(): void {
    this.readyState = 3;
  }
  abrir(): void {
    this.readyState = WebSocketFalso.OPEN;
    this.onopen?.();
  }
  cerrar(code: number, reason = ''): void {
    this.readyState = 3;
    this.onclose?.({ code, reason });
  }
}

describe('SignalingService', () => {
  let original: typeof WebSocket;
  let servicio: SignalingService;

  beforeEach(() => {
    WebSocketFalso.instancias = [];
    original = window.WebSocket;
    (window as unknown as { WebSocket: unknown }).WebSocket = WebSocketFalso;
    servicio = new SignalingService();
  });

  afterEach(() => {
    servicio.desconectar();
    (window as unknown as { WebSocket: unknown }).WebSocket = original;
  });

  it('conecta con el token en la URL y queda conectado al abrir', async () => {
    const promesa = servicio.conectar('a b');
    const ws = WebSocketFalso.instancias[0];
    ws.abrir();
    await promesa;

    expect(ws.url).toContain('token=a%20b');
    expect(servicio.conectado()).toBeTrue();
  });

  it('reenvía los mensajes recibidos e ignora los malformados', async () => {
    const promesa = servicio.conectar('t');
    const ws = WebSocketFalso.instancias[0];
    ws.abrir();
    await promesa;
    const recibidos: SenalMensaje[] = [];
    servicio.mensajes$.subscribe((m) => recibidos.push(m));

    ws.onmessage?.({ data: JSON.stringify({ tipo: 'offer', de: 'representante' }) });
    ws.onmessage?.({ data: 'no es json' });

    expect(recibidos.length).toBe(1);
    expect(recibidos[0].tipo).toBe('offer');
  });

  it('enviar escribe en el socket solo si está abierto', async () => {
    const promesa = servicio.conectar('t');
    const ws = WebSocketFalso.instancias[0];
    servicio.enviar({ tipo: 'join', de: 'consumidor' });
    expect(ws.enviados.length).toBe(0);

    ws.abrir();
    await promesa;
    servicio.enviar({ tipo: 'join', de: 'consumidor' });

    expect(ws.enviados.length).toBe(1);
    expect(JSON.parse(ws.enviados[0]).tipo).toBe('join');
  });

  it('si el servidor rechaza la primera conexión la promesa falla con el motivo', async () => {
    const promesa = servicio.conectar('t');
    WebSocketFalso.instancias[0].cerrar(1008, 'La sala ya está llena.');

    await expectAsync(promesa).toBeRejectedWithError('La sala ya está llena.');
    expect(servicio.conectado()).toBeFalse();
  });

  it('si no se puede conectar la primera vez la promesa falla', async () => {
    const promesa = servicio.conectar('t');
    WebSocketFalso.instancias[0].cerrar(1006);

    await expectAsync(promesa).toBeRejectedWithError(/No se pudo conectar/);
  });

  it('un rechazo posterior emite el motivo sin reintentar', async () => {
    const promesa = servicio.conectar('t');
    const ws = WebSocketFalso.instancias[0];
    ws.abrir();
    await promesa;
    const motivos: string[] = [];
    servicio.rechazo$.subscribe((m) => motivos.push(m));

    ws.cerrar(1008, '');

    expect(motivos).toEqual(['La sala no está disponible.']);
    expect(WebSocketFalso.instancias.length).toBe(1);
  });

  it('una caída posterior programa la reconexión', async () => {
    jasmine.clock().install();
    try {
      const promesa = servicio.conectar('t');
      const ws = WebSocketFalso.instancias[0];
      ws.abrir();
      await promesa;

      ws.cerrar(1006);
      jasmine.clock().tick(3100);

      expect(WebSocketFalso.instancias.length).toBe(2);
    } finally {
      jasmine.clock().uninstall();
    }
  });

  it('manda un ping periódico para mantener viva la conexión', async () => {
    jasmine.clock().install();
    try {
      const promesa = servicio.conectar('t');
      const ws = WebSocketFalso.instancias[0];
      ws.abrir();
      await promesa;

      jasmine.clock().tick(25_100);

      expect(ws.enviados).toContain('ping');
    } finally {
      jasmine.clock().uninstall();
    }
  });

  it('desconectar cierra sin reintentar', async () => {
    const promesa = servicio.conectar('t');
    const ws = WebSocketFalso.instancias[0];
    ws.abrir();
    await promesa;

    servicio.desconectar();
    ws.cerrar(1000);

    expect(servicio.conectado()).toBeFalse();
    expect(WebSocketFalso.instancias.length).toBe(1);
  });
});
