import { test, expect } from '@playwright/test';

// API pública de estudo: https://restful-booker.herokuapp.com
// (os dados dela são resetados periodicamente, por isso cada teste cria o que precisa)
test.use({
  baseURL: 'https://restful-booker.herokuapp.com',
  extraHTTPHeaders: { Accept: 'application/json' },
});

const novaReserva = () => ({
  firstname: 'Antonio',
  lastname: 'Lima',
  totalprice: 150,
  depositpaid: true,
  bookingdates: { checkin: '2026-12-01', checkout: '2026-12-05' },
  additionalneeds: 'Breakfast',
});

async function criarToken(request) {
  const res = await request.post('/auth', {
    data: { username: 'admin', password: 'password123' },
  });
  expect(res.status()).toBe(200);
  const corpo = await res.json();
  expect(corpo.token).toBeTruthy();
  return corpo.token;
}

async function criarReserva(request) {
  const res = await request.post('/booking', { data: novaReserva() });
  expect(res.status()).toBe(200);
  const corpo = await res.json();
  return corpo.bookingid;
}

test.describe('API restful-booker', () => {
  // Estes testes não dependem de navegador, então rodam só uma vez (no chromium)
  test.skip(({ browserName }) => browserName !== 'chromium', 'API: roda só no chromium');

  test.describe('Autenticação', () => {
    test('gera token com credenciais válidas', async ({ request }) => {
      const token = await criarToken(request);
      expect(typeof token).toBe('string');
    });

    test('credenciais inválidas não geram token', async ({ request }) => {
      const res = await request.post('/auth', {
        data: { username: 'admin', password: 'senha-errada' },
      });
      // Particularidade desta API: responde 200 com um motivo, em vez de 401
      expect(res.status()).toBe(200);
      const corpo = await res.json();
      expect(corpo.token).toBeUndefined();
      expect(corpo.reason).toBe('Bad credentials');
    });
  });

  test.describe('Reservas (fluxo normal)', () => {
    test('lista reservas e cada item tem bookingid', async ({ request }) => {
      const res = await request.get('/booking');
      expect(res.status()).toBe(200);
      const lista = await res.json();
      expect(Array.isArray(lista)).toBe(true);
      expect(lista.length).toBeGreaterThan(0);
      expect(lista[0]).toHaveProperty('bookingid');
    });

    test('cria uma reserva e consulta os dados gravados', async ({ request }) => {
      const id = await criarReserva(request);

      const res = await request.get(`/booking/${id}`);
      expect(res.status()).toBe(200);
      const reserva = await res.json();
      expect(reserva).toMatchObject({
        firstname: 'Antonio',
        lastname: 'Lima',
        totalprice: 150,
        depositpaid: true,
      });
      expect(reserva.bookingdates.checkin).toBe('2026-12-01');
    });

    test('atualiza uma reserva com token válido', async ({ request }) => {
      const token = await criarToken(request);
      const id = await criarReserva(request);

      const res = await request.put(`/booking/${id}`, {
        headers: { Cookie: `token=${token}` },
        data: { ...novaReserva(), totalprice: 999 },
      });
      expect(res.status()).toBe(200);
      expect((await res.json()).totalprice).toBe(999);
    });

    test('apaga uma reserva e depois ela não existe mais', async ({ request }) => {
      const token = await criarToken(request);
      const id = await criarReserva(request);

      const apagar = await request.delete(`/booking/${id}`, {
        headers: { Cookie: `token=${token}` },
      });
      // Particularidade desta API: responde 201 (Created) ao apagar
      expect(apagar.status()).toBe(201);

      const consulta = await request.get(`/booking/${id}`);
      expect(consulta.status()).toBe(404);
    });

    test('consultar reserva inexistente retorna 404', async ({ request }) => {
      const res = await request.get('/booking/99999999');
      expect(res.status()).toBe(404);
    });
  });

  test.describe('Autorização (casos negativos)', () => {
    test('não atualiza reserva sem token', async ({ request }) => {
      const id = await criarReserva(request);
      const res = await request.put(`/booking/${id}`, { data: novaReserva() });
      expect(res.status()).toBe(403);
    });

    test('não atualiza reserva com token inválido', async ({ request }) => {
      const id = await criarReserva(request);
      const res = await request.put(`/booking/${id}`, {
        headers: { Cookie: 'token=token-invalido' },
        data: novaReserva(),
      });
      expect(res.status()).toBe(403);
    });

    test('não apaga reserva sem token', async ({ request }) => {
      const id = await criarReserva(request);
      const res = await request.delete(`/booking/${id}`);
      expect(res.status()).toBe(403);

      // Confirma que a reserva continua existindo
      expect((await request.get(`/booking/${id}`)).status()).toBe(200);
    });

    test('não apaga reserva de outro cliente com token inválido', async ({ request }) => {
      const id = await criarReserva(request);
      const res = await request.delete(`/booking/${id}`, {
        headers: { Cookie: 'token=token-de-outro-usuario' },
      });
      expect(res.status()).toBe(403);
      expect((await request.get(`/booking/${id}`)).status()).toBe(200);
    });
  });
});