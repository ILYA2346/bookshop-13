const ERROR_MSG = 'Срочно обратитесь к администратору! admin@email.info';
/////////////////////////////////////////////////////////////
require('dotenv').config();

const path = require('path');
const fs = require('fs');

const CORE_DIR = path.join(__dirname);
const VIEWS_DIR = path.join(__dirname, '..', 'views');
const ADMIN_DIR = CORE_DIR + '/admin';
const ERROR_LOG = ADMIN_DIR + '/error.log';

const STATIC_PATHS = ['/styles', '/images', '/css', '/admin', '/.well-known'];

// Пути, доступные без авторизации
const PUBLIC_PATHS = [
    '/',
    '/catalog',
    '/basket',
    '/add_item_to_basket',
    '/remove_item_from_basket',
    '/create_order',
    '/save_order',
    '/admin/login',
    '/admin/logout',
    '/admin/save_user',
    '/admin'
];

module.paths.push(CORE_DIR);
module.paths.push(VIEWS_DIR);
module.paths.push(ADMIN_DIR);

global.errors_log = function(msg, file, line) {
    const timestamp = new Date().toISOString();
    const logMessage = `[${timestamp}] ${msg} в файле ${file} на строке ${line}\n`;
    const logDir = path.dirname(ERROR_LOG);
    if (!fs.existsSync(logDir)) fs.mkdirSync(logDir, { recursive: true });
    fs.appendFileSync(ERROR_LOG, logMessage, 'utf8');
    console.error(ERROR_MSG);
};

process.on('uncaughtException', (err) => {
    console.log(err);
    errors_log(err.message, err.fileName || 'unknown', err.lineNumber || 'unknown');
    console.error(ERROR_MSG);
    process.exit(1);
});

process.on('unhandledRejection', (reason, promise) => {
    errors_log(String(reason), 'unhandledRejection', '');
    console.error(ERROR_MSG);
});

global.DB_PATH = path.join(__dirname, '..', 'db');

global.Cleaner = require('Cleaner');
global.Eshop = require('Eshop');
global.Book = require('Book');
global.Basket = require('Basket');
global.Order = require('Order');
global.User = require('User');

module.exports = function(fastify) {
    fastify.register(require('@fastify/cookie'));
    fastify.register(require('@fastify/formbody'));

    // JWT
    const jwt = require('@fastify/jwt');
    fastify.register(jwt, {
        secret: process.env.JWT_SECRET || 'eshop-super-secret-key-change-me'
    });

    // Статика
    fastify.register(require('@fastify/static'), {
        root: path.join(__dirname, '..', 'assets'),
        prefix: '/',
        decorateReply: false
    });

    // Шаблонизатор
    const EJS = require('ejs');
    fastify.register(require('@fastify/view'), {
        engine: { ejs: EJS },
        root: VIEWS_DIR,
        viewExt: 'ejs',
        layout: 'main.ejs'
    });

    const DB_CONFIG = {
        HOST: '',
        USER: '',
        PASS: '',
        NAME: 'eshop'
    };

    // Инициализация Eshop и передача jwt
    fastify.ready((err) => {
        if (err) throw err;
        Eshop.init(DB_CONFIG, fastify.jwt);
        console.log('Система инициализирована');
    });

    // Хук: корзина + проверка авторизации
    fastify.addHook('preHandler', (request, reply, done) => {
        const url = request.url.split('?')[0];

        // Статика — пропускаем
        const isStatic = STATIC_PATHS.some(p => url.startsWith(p) && p !== '/admin');
        if (isStatic) return done();

        // Корзина
        Basket.init(request, reply);

        // Публичные маршруты — пропускаем проверку
        const isPublic = PUBLIC_PATHS.some(p => url === p || url.startsWith(p + '/'));
        // Разрешаем публичные POST-маршруты формы
        if (url === '/admin/save_user' || url === '/admin/login' || url === '/admin/logout') {
            return done();
        }

        // Защищённые админские маршруты
        const isProtectedAdmin = url.startsWith('/admin') &&
            url !== '/admin' && url !== '/admin/login' && url !== '/admin/logout';

        if (isProtectedAdmin) {
            if (!Eshop.isAdmin(request)) {
                return reply.redirect('/admin/login');
            }
        }

        done();
    });
};
