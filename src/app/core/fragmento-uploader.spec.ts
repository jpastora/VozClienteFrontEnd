import { FragmentoUploader, FragmentoEnCola } from './fragmento-uploader';
import { CanalGrabacion, FragmentoAck } from './models';

function fragmento(secuencia: number): FragmentoEnCola {
  return { secuencia, blob: new Blob(['x']), hash: Promise.resolve('hash') };
}

function ack(canal: CanalGrabacion, ultima: number): FragmentoAck {
  return { entrevistaId: 1, canal, ultimaSecuencia: ultima, bytesConfirmados: 10 };
}

describe('FragmentoUploader', () => {
  it('envía los fragmentos en orden y confirma la cola', async () => {
    const enviados: [CanalGrabacion, number, string | undefined][] = [];
    const uploader = new FragmentoUploader({
      preparar: async () => undefined,
      enviar: async (canal, secuencia, _blob, hash) => {
        enviados.push([canal, secuencia, hash]);
        return ack(canal, secuencia);
      },
    });
    uploader.iniciar();
    uploader.encolar('CLIENTE', fragmento(0));
    uploader.encolar('CLIENTE', fragmento(1));
    uploader.encolar('REPRESENTANTE', fragmento(0));

    expect(await uploader.vaciar(3000)).toBeTrue();

    expect(enviados.length).toBe(3);
    expect(enviados.filter((e) => e[0] === 'CLIENTE').map((e) => e[1])).toEqual([0, 1]);
    expect(enviados[0][2]).toBe('hash');
    expect(uploader.estado()).toBe('ok');
    expect(uploader.ultimaConfirmacion()).not.toBeNull();
    expect(uploader.detenido()).toBeFalse();
  });

  it('un error del servidor lo deja sin conexión y reintenta cuando se le pide', async () => {
    let llamadas = 0;
    const uploader = new FragmentoUploader({
      preparar: async () => undefined,
      enviar: async (canal, secuencia) => {
        llamadas++;
        if (llamadas === 1) throw { status: 503 };
        return ack(canal, secuencia);
      },
    });
    uploader.encolar('CLIENTE', fragmento(0));
    await new Promise((r) => setTimeout(r, 50));
    expect(uploader.estado()).toBe('sin-conexion');

    expect(await uploader.vaciar(3000)).toBeTrue();
    expect(uploader.estado()).toBe('ok');
  });

  it('si no se puede preparar la grabación reintenta hasta lograrlo', async () => {
    let intentos = 0;
    const uploader = new FragmentoUploader({
      preparar: async () => {
        intentos++;
        if (intentos === 1) throw { status: 0 };
        return undefined;
      },
      enviar: async (canal, secuencia) => ack(canal, secuencia),
    });
    uploader.iniciar();
    uploader.encolar('CLIENTE', fragmento(0));

    expect(await uploader.vaciar(3000)).toBeTrue();
    expect(intentos).toBe(2);
  });

  it('un 400 o 404 lo detiene como rechazada', async () => {
    for (const [status, texto] of [[400, 'rechazó'], [404, 'Error 404']] as const) {
      const uploader = new FragmentoUploader({
        preparar: async () => undefined,
        enviar: async () => {
          throw { status };
        },
      });
      uploader.encolar('CLIENTE', fragmento(0));
      expect(await uploader.vaciar(1000)).toBeFalse();
      expect(uploader.estado()).toBe('rechazada');
      expect(uploader.detalleError()).toContain(texto);
      expect(uploader.detenido()).toBeTrue();
      uploader.reintentarYa();
    }
  });

  it('un 409 sin secuencia esperada indica que la grabación ya se cerró', async () => {
    const uploader = new FragmentoUploader({
      preparar: async () => undefined,
      enviar: async () => {
        throw { status: 409, error: {} };
      },
    });
    uploader.encolar('CLIENTE', fragmento(0));

    await uploader.vaciar(1000);

    expect(uploader.estado()).toBe('cerrada');
  });

  it('un 409 con la secuencia esperada descarta lo ya confirmado y sigue', async () => {
    let llamadas = 0;
    const uploader = new FragmentoUploader({
      preparar: async () => undefined,
      enviar: async (canal, secuencia) => {
        llamadas++;
        if (llamadas === 1) throw { status: 409, error: { secuenciaEsperada: 1 } };
        return ack(canal, secuencia);
      },
    });
    uploader.encolar('CLIENTE', fragmento(0));
    uploader.encolar('CLIENTE', fragmento(1));

    expect(await uploader.vaciar(3000)).toBeTrue();
    expect(uploader.estado()).toBe('ok');
  });

  it('un 409 que pide un fragmento que ya no está se rechaza', async () => {
    const uploader = new FragmentoUploader({
      preparar: async () => undefined,
      enviar: async () => {
        throw { status: 409, error: { secuenciaEsperada: 0 } };
      },
    });
    uploader.encolar('CLIENTE', fragmento(3));

    await uploader.vaciar(1000);

    expect(uploader.estado()).toBe('rechazada');
    expect(uploader.detalleError()).toContain('ya no está disponible');
  });

  it('cancelar vacía la cola y detiene el envío', () => {
    const uploader = new FragmentoUploader({
      preparar: () => new Promise(() => undefined),
      enviar: async (canal, secuencia) => ack(canal, secuencia),
    });
    uploader.encolar('CLIENTE', fragmento(0));
    expect(uploader.pendientes()).toBe(1);

    uploader.cancelar();

    expect(uploader.pendientes()).toBe(0);
    expect(uploader.estado()).toBe('rechazada');
  });
});
