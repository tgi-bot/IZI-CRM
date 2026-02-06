#!/usr/bin/env node
/**
 * Скрипт для наполнения тестовыми транзакциями клиента с номером +7 (911) 026-60-64
 * для тестирования модалки Возврат.
 *
 * Создаёт 300 пополнений (TopUp): 100 наличными, 100 картой, 100 через приложение.
 *
 * Использование:
 *   node scripts/seed-refund-test-transactions.mjs
 *
 * Переменные окружения:
 *   API_URL  - URL GraphQL API (по умолчанию из .env VITE_API_URL или https://api.dev.x.izi.is/graphql)
 *   AUTH_TOKEN - Bearer токен (из localStorage после входа в приложение: authToken)
 *   CLUB_ID  - ID клуба
 *   PHONE    - телефон клиента (по умолчанию 79110266064)
 */

const PHONE_DEFAULT = '79110266064';
const TOP_UP_COUNT_PER_SOURCE = 100;
const AMOUNT_MAJOR = 100;

const TOP_UP_SOURCES = {
  cash: 'CASH',
  card: 'POS_TERMINAL',
  app: 'ACQUIRING',
};

async function graphqlRequest(url, token, query, variables = {}) {
  const res = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(token && { Authorization: `Bearer ${token}` }),
    },
    body: JSON.stringify({ query, variables }),
  });
  const json = await res.json();
  if (json.errors) {
    throw new Error(JSON.stringify(json.errors, null, 2));
  }
  return json.data;
}

async function findPlayerByPhone(apiUrl, token, clubId, phone) {
  const search = phone.replace(/\D/g, '');
  const query = `
    query GetClubPlayers($filters: ClubPlayerFilters!, $limit: Int) {
      clubPlayers(filters: $filters, limit: $limit) {
        items {
          playerId
          player {
            id
            phone
          }
        }
      }
    }
  `;
  const data = await graphqlRequest(apiUrl, token, query, {
    filters: {
      clubId,
      search,
    },
    limit: 10,
  });
  const items = data?.clubPlayers?.items ?? [];
  for (const cp of items) {
    const playerPhone = cp?.player?.phone;
    const phoneDigits = playerPhone ? String(playerPhone).replace(/\D/g, '') : '';
    if (phoneDigits && (phoneDigits.includes(search) || search.includes(phoneDigits))) {
      return cp.playerId;
    }
  }
  return null;
}

async function createTopUp(apiUrl, token, input) {
  const mutation = `
    mutation CreateTopUp($input: CreateTopUpInput!) {
      createTopUp(input: $input) {
        id
      }
    }
  `;
  const data = await graphqlRequest(apiUrl, token, mutation, { input });
  return data?.createTopUp?.id;
}

async function main() {
  const apiUrl =
    process.env.API_URL ||
    process.env.VITE_API_URL ||
    'https://api.dev.x.izi.is/graphql';
  const token = process.env.AUTH_TOKEN;
  const clubId = process.env.CLUB_ID;
  const phone = process.env.PHONE || PHONE_DEFAULT;

  if (!token) {
    console.error(
      'Ошибка: AUTH_TOKEN не задан. Получите токен из localStorage приложения (ключ authToken) после входа.'
    );
    process.exit(1);
  }
  if (!clubId) {
    console.error(
      'Ошибка: CLUB_ID не задан. Укажите ID клуба, например: CLUB_ID=xxx node scripts/seed-refund-test-transactions.mjs'
    );
    process.exit(1);
  }

  console.log('Поиск игрока по телефону...');
  const playerId = await findPlayerByPhone(apiUrl, token, clubId, phone);
  if (!playerId) {
    console.error(
      `Игрок с телефоном ${phone} не найден в клубе. Создайте клиента и добавьте его в клуб.`
    );
    process.exit(1);
  }
  console.log(`Найден игрок: ${playerId}`);

  let created = 0;
  const sources = [
    ['cash', TOP_UP_SOURCES.cash],
    ['card', TOP_UP_SOURCES.card],
    ['app', TOP_UP_SOURCES.app],
  ];

  for (const [label, source] of sources) {
    console.log(`Создание ${TOP_UP_COUNT_PER_SOURCE} пополнений (${label})...`);
    for (let i = 0; i < TOP_UP_COUNT_PER_SOURCE; i++) {
      try {
        await createTopUp(apiUrl, token, {
          clubId,
          playerId,
          amount: { major: AMOUNT_MAJOR },
          source,
        });
        created++;
        if ((i + 1) % 20 === 0) {
          process.stdout.write(`  ${i + 1}/${TOP_UP_COUNT_PER_SOURCE}\r`);
        }
      } catch (err) {
        console.error(`\nОшибка при создании пополнения ${i + 1}:`, err.message);
      }
    }
    console.log(`  Готово: ${TOP_UP_COUNT_PER_SOURCE} пополнений (${label})`);
  }

  console.log(`\nВсего создано ${created} транзакций (пополнения).`);
  console.log(
    '\nДля тестирования возвратов по товарам, тарифам и комбо создайте заказы через интерфейс приложения.'
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
