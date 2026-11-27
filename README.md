# Bookshop — интернет-магазин книг

Итоговый проект Практикума: Fastify + EJS + SQLite (better-sqlite3) + JWT-аутентификация.

## Структура

```
bookshop/
├── app.js                  # точка входа: fastify + init + router
├── package.json
├── .env                    # PORT, JWT_SECRET
├── assets/
│   └── styles/main.css
├── core/
│   ├── init.js             # globals, плагины, JWT, хук авторизации
│   ├── Cleaner.js
│   ├── Book.js
│   ├── Order.js
│   ├── User.js
│   ├── Basket.js
│   ├── db.js               # таблицы catalog / orders / ordered_items / admins
│   ├── Eshop.js            # бизнес-логика + методы пользователя
│   ├── messages.js
│   ├── create_admin.js     # скрипт создания первого админа
│   └── admin/
│       ├── router.js       # все маршруты
│       └── error.log       # создаётся автоматически
├── db/                     # файл базы eshop.db создаётся автоматически
└── views/
    ├── main.ejs
    ├── catalog.ejs
    ├── basket.ejs
    ├── create_order.ejs
    ├── add_item_to_catalog.ejs
    ├── orders.ejs
    ├── admin.ejs
    ├── login.ejs
    └── save_user.ejs
```

## Запуск

```bash
npm install
node core/create_admin.js   # создаёт админа admin / admin123 (один раз)
npm start                   # сервер на http://localhost:3000
```

## Проверка

1. Откройте `http://localhost:3000` — редирект на `/catalog`.
2. Без логина `/admin` и `/admin/orders` перекидывают на `/admin/login`.
3. Войдите `admin / admin123` → попадаете в админку.
4. `/admin/logout` — выход, снова каталог.
5. `/admin/save_user` — регистрация нового пользователя (пароль хранится bcrypt-хэшем).
6. JWT живёт 2 часа в httpOnly-cookie `token`.

## Зависимости

Если `bcrypt` не устанавливается (нет инструментов сборки), замените на
`bcryptjs`: `npm i bcryptjs` и в `core/Eshop.js` поменяйте `require('bcrypt')`
на `require('bcryptjs')` — API идентичен.
