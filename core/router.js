const msgs = require('./messages');

module.exports = function(fastify) {

    // ----- Публичные -----
    fastify.get('/', (request, reply) => reply.redirect('/catalog'));

    fastify.get('/catalog', (request, reply) => {
        try {
            const books = Eshop.getItemsFromCatalog();
            let message = books.length === 0 ? msgs.CATALOG_SHOW_EMPTY : '';
            reply.view('catalog', {
                books,
                message,
                basketCount: Basket.size(),
                isAdmin: Eshop.isAdmin(request)
            });
        } catch (err) {
            console.error('CATALOG ERROR:', err);
            errors_log(err.message, __filename, err.lineNumber || 'unknown');
            reply.view('catalog', {
                books: [],
                message: msgs.CATALOG_SHOW_ERROR,
                basketCount: 0,
                isAdmin: false
            });
        }
    });

    fastify.get('/basket', (request, reply) => {
        try {
            const items = Eshop.getItemsFromBasket();
            let message = items.length === 0 ? msgs.BASKET_SHOW_EMPTY : '';
            const total = items.reduce((s, i) => s + i.price * i.quantity, 0);
            reply.view('basket', {
                items,
                message,
                total,
                basketCount: Basket.size(),
                isAdmin: Eshop.isAdmin(request)
            });
        } catch (err) {
            console.error('BASKET ERROR:', err);
            errors_log(err.message, __filename, err.lineNumber || 'unknown');
            reply.view('basket', {
                items: [],
                message: msgs.BASKET_SHOW_ERROR,
                total: 0,
                basketCount: 0,
                isAdmin: false
            });
        }
    });

    // ----- Админ: форма добавления книги -----
    fastify.get('/admin/add_item_to_catalog', (request, reply) => {
        reply.view('add_item_to_catalog', {
            isAdmin: Eshop.isAdmin(request),
            basketCount: Basket.size()
        });
    });

    fastify.post('/admin/save_item_to_catalog', (request, reply) => {
        try {
            const book = new Book(request.body);
            Eshop.addItemToCatalog(book);
            reply.header('Refresh', '3; url=/admin/add_item_to_catalog');
            reply.send(msgs.CATALOG_ITEM_ADD_OK);
        } catch (err) {
            console.error('SAVE_ITEM ERROR:', err);
            errors_log(err.message, __filename, err.lineNumber || 'unknown');
            reply.status(500).send(msgs.CATALOG_ITEM_ADD_ERROR);
        }
    });

    // ----- Корзина: действия -----
    fastify.get('/add_item_to_basket', (request, reply) => {
        try {
            if (Eshop.addItemToBasket(request.query.id)) {
                reply.header('Refresh', '3; url=/catalog');
                reply.send(msgs.BASKET_ITEM_ADD_OK);
            } else {
                reply.status(400).send(msgs.BASKET_ITEM_ADD_ERROR);
            }
        } catch (err) {
            console.error('ADD_TO_BASKET ERROR:', err);
            errors_log(err.message, __filename, err.lineNumber || 'unknown');
            reply.status(500).send(msgs.BASKET_ITEM_ADD_ERROR);
        }
    });

    fastify.get('/remove_item_from_basket', (request, reply) => {
        try {
            if (Eshop.removeItemFromBasket(Cleaner.int(request.query.id))) {
                reply.header('Refresh', '3; url=/basket');
                reply.send(msgs.BASKET_ITEM_REMOVED_OK);
            } else {
                reply.status(400).send(msgs.BASKET_ITEM_REMOVED_ERROR);
            }
        } catch (err) {
            console.error('REMOVE_FROM_BASKET ERROR:', err);
            errors_log(err.message, __filename, err.lineNumber || 'unknown');
            reply.status(500).send(msgs.BASKET_ITEM_REMOVED_ERROR);
        }
    });

    // ----- Оформление заказа -----
    fastify.get('/create_order', (request, reply) => {
        try {
            if (Basket.size() === 0) {
                reply.header('Refresh', '3; url=/catalog');
                return reply.send('Корзина пуста! Через 3 секунды вы будете перенаправлены в каталог.');
            }
            reply.view('create_order', {
                isAdmin: Eshop.isAdmin(request),
                basketCount: Basket.size()
            });
        } catch (err) {
            console.error('CREATE_ORDER ERROR:', err);
            errors_log(err.message, __filename, err.lineNumber || 'unknown');
            reply.status(500).send(msgs.ORDER_SAVED_ERROR);
        }
    });

    fastify.post('/save_order', (request, reply) => {
        try {
            const orderData = {
                customer: Cleaner.str(request.body.customer),
                email: Cleaner.str(request.body.email),
                phone: Cleaner.str(request.body.phone),
                address: Cleaner.str(request.body.address)
            };
            if (!orderData.customer || !orderData.email || !orderData.phone || !orderData.address) {
                return reply.status(400).send('Все поля обязательны для заполнения');
            }
            Eshop.saveOrder(orderData);
            reply.header('Refresh', '3; url=/catalog');
            reply.send(msgs.ORDER_SAVED_OK);
        } catch (err) {
            console.error('SAVE_ORDER ERROR:', err);
            errors_log(err.message, __filename, err.lineNumber || 'unknown');
            reply.status(500).send(msgs.ORDER_SAVED_ERROR);
        }
    });

    // ----- Админ: список заказов (защищён хуком) -----
    fastify.get('/admin/orders', (request, reply) => {
        try {
            const orders = Eshop.getOrders();
            reply.view('orders', {
                orders,
                isAdmin: Eshop.isAdmin(request),
                basketCount: Basket.size()
            });
        } catch (err) {
            console.error('ADMIN_ORDERS ERROR:', err);
            errors_log(err.message, __filename, err.lineNumber || 'unknown');
            reply.view('orders', {
                orders: [],
                isAdmin: Eshop.isAdmin(request),
                basketCount: Basket.size()
            });
        }
    });

    // ----- Форма логина -----
    fastify.get('/admin/login', (request, reply) => {
        if (Eshop.isAdmin(request)) return reply.redirect('/admin');
        reply.view('login', { isAdmin: false, basketCount: Basket.size(), error: '' });
    });

    // ----- Процесс логина -----
    fastify.post('/admin/login', (request, reply) => {
        try {
            const login = Cleaner.str(request.body.login);
            const password = request.body.password || '';
            const user = new User({ login, password });

            if (Eshop.logIn(request, reply, user)) {
                return reply.redirect('/admin');
            }
            reply.status(401).view('login', {
                isAdmin: false,
                basketCount: Basket.size(),
                error: 'Неверный логин или пароль'
            });
        } catch (err) {
            console.error('LOGIN ERROR:', err);
            errors_log(err.message, __filename, err.lineNumber || 'unknown');
            reply.status(500).view('login', {
                isAdmin: false,
                basketCount: Basket.size(),
                error: 'Внутренняя ошибка'
            });
        }
    });

    // ----- Выход -----
    fastify.get('/admin/logout', (request, reply) => {
        Eshop.logOut(reply);
        reply.redirect('/catalog');
    });

    fastify.post('/admin/logout', (request, reply) => {
        Eshop.logOut(reply);
        reply.redirect('/catalog');
    });

    // ----- Регистрация администратора /admin/save_user -----
    fastify.get('/admin/save_user', (request, reply) => {
        reply.view('save_user', {
            isAdmin: Eshop.isAdmin(request),
            basketCount: Basket.size(),
            error: '',
            success: ''
        });
    });

    fastify.post('/admin/save_user', (request, reply) => {
        try {
            const user = new User({
                login: Cleaner.str(request.body.login),
                password: request.body.password || '',
                email: Cleaner.str(request.body.email)
            });
            if (!user.login || !user.password || !user.email) {
                return reply.status(400).view('save_user', {
                    isAdmin: Eshop.isAdmin(request),
                    basketCount: Basket.size(),
                    error: 'Все поля обязательны',
                    success: ''
                });
            }
            Eshop.userAdd(user);
            reply.view('save_user', {
                isAdmin: Eshop.isAdmin(request),
                basketCount: Basket.size(),
                error: '',
                success: 'Пользователь успешно создан. <a href="/admin/login">Войти</a>'
            });
        } catch (err) {
            console.error('SAVE_USER ERROR:', err);
            errors_log(err.message, __filename, err.lineNumber || 'unknown');
            reply.status(500).view('save_user', {
                isAdmin: Eshop.isAdmin(request),
                basketCount: Basket.size(),
                error: err.message,
                success: ''
            });
        }
    });

    // ----- Админка (главная, защищена хуком) -----
    fastify.get('/admin', (request, reply) => {
        reply.view('admin', {
            isAdmin: Eshop.isAdmin(request),
            basketCount: Basket.size()
        });
    });

    // 404
    fastify.setNotFoundHandler((request, reply) => {
        reply.status(404).send('404 - Страница не найдена');
    });
};
