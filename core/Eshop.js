const path = require('path');
const db = require(path.join(global.DB_PATH, 'db'));
const bcrypt = require('bcrypt');

class Eshop {
    static #jwt = null;

    static init(DB_CONFIG, jwtInstance = null) {
        db.init(path.join(global.DB_PATH, DB_CONFIG.NAME + '.db'));
        Eshop.#jwt = jwtInstance;
    }

    // ================== КАТАЛОГ ==================

    static addItemToCatalog(book) {
        const title = Cleaner.str(book.title);
        const author = Cleaner.str(book.author);
        const price = Cleaner.uint(book.price);
        const pubyear = Cleaner.uint(book.pubyear);
        return db.addItemToCatalog(title, author, price, pubyear);
    }

    static getItemsFromCatalog() {
        const rows = db.getCatalog();
        return rows.map(row => new Book(row));
    }

    // ================== КОРЗИНА ==================

    static addItemToBasket(id) {
        id = Cleaner.uint(id);
        if (!id) return false;
        Basket.add(id);
        return true;
    }

    static getItemsFromBasket() {
        const basket = Basket.get();
        const ids = Object.keys(basket).map(id => parseInt(id));
        if (ids.length === 0) return [];
        const items = db.getItemsForBasket(ids);
        return items.map(item => {
            const id = String(item.id);
            item.quantity = basket[id] || 0;
            return item;
        });
    }

    static removeItemFromBasket(id) {
        id = Cleaner.uint(id);
        if (!id) return false;
        Basket.remove(id);
        return true;
    }

    // ================== ЗАКАЗЫ ==================

    static saveOrder(orderData) {
        const order_id = Basket.getOrderId();
        db.saveOrder(
            order_id,
            orderData.customer,
            orderData.email,
            orderData.phone,
            orderData.address
        );
        const basket = Basket.get();
        for (const [item_id, quantity] of Object.entries(basket)) {
            db.saveOrderedItems(order_id, parseInt(item_id), quantity);
        }
        Basket.clear();
        return order_id;
    }

    static getOrders() {
        const ordersData = db.getOrders();
        const orders = [];
        for (const orderData of ordersData) {
            const items = db.getOrderedItems(orderData.order_id);
            const order = new Order(orderData);
            order.items = items.map(item => new Book(item));
            order.total = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
            orders.push(order);
        }
        return orders;
    }

    // ================== ПОЛЬЗОВАТЕЛИ ==================

    /**
     * Добавление пользователя (с хэшированием пароля)
     * @param {User} user
     * @returns {number} id созданного пользователя
     */
    static userAdd(user) {
        const login = Cleaner.str(user.login);
        const email = Cleaner.str(user.email);
        const password = user.password ? Eshop.createHash(user.password) : '';
        if (!login || !email || !password) {
            throw new Error('userAdd: login, email и password обязательны');
        }
        if (Eshop.userCheck({ login })) {
            throw new Error('userAdd: пользователь с таким логином уже существует');
        }
        return db.saveAdmin(login, password, email);
    }

    /**
     * Проверяет, существует ли пользователь по логину
     * @param {User|{login:string}} user
     * @returns {boolean}
     */
    static userCheck(user) {
        const login = Cleaner.str(user && user.login);
        if (!login) return false;
        return !!db.getAdmin(login);
    }

    /**
     * Возвращает пользователя по логину
     * @param {User|{login:string}} user
     * @returns {User|null}
     */
    static userGet(user) {
        const login = Cleaner.str(user && user.login);
        if (!login) return null;
        const row = db.getAdmin(login);
        return row ? new User(row) : null;
    }

    /**
     * Возвращает bcrypt-хэш пароля
     * @param {string} password
     * @returns {string}
     */
    static createHash(password) {
        const salt = bcrypt.genSaltSync(10);
        return bcrypt.hashSync(String(password), salt);
    }

    /**
     * Проверяет пароль по хэшу
     * @param {string} password
     * @param {string} hash
     * @returns {boolean}
     */
    static compareHash(password, hash) {
        try {
            return bcrypt.compareSync(String(password), String(hash));
        } catch (e) {
            return false;
        }
    }

    /**
     * Проверяет, залогинен ли пользователь (валидирует JWT из cookie)
     * @param {object} request
     * @returns {boolean}
     */
    static isAdmin(request) {
        if (!request || !Eshop.#jwt) return false;
        const token = request.cookies ? request.cookies.token : null;
        if (!token) return false;
        try {
            Eshop.#jwt.verify(token);
            return true;
        } catch (e) {
            return false;
        }
    }

    /**
     * Логинит пользователя: проверяет пару login/password и ставит JWT-cookie
     * @param {object} request fastify request
     * @param {object} reply   fastify reply
     * @param {User} user      {login, password}
     * @returns {boolean} успех
     */
    static logIn(request, reply, user) {
        const login = Cleaner.str(user && user.login);
        const password = user && user.password;
        if (!login || !password) return false;

        const found = Eshop.userGet({ login });
        if (!found) return false;
        if (!Eshop.compareHash(password, found.password)) return false;

        const token = Eshop.#jwt.sign(
            { id: found.id, login: found.login, email: found.email },
            { expiresIn: '2h' }
        );

        reply.setCookie('token', token, {
            path: '/',
            httpOnly: true,
            sameSite: 'lax',
            maxAge: 60 * 60 * 2
        });
        return true;
    }

    /**
     * Разлогинивает пользователя (удаляет JWT-cookie)
     * @param {object} reply fastify reply
     */
    static logOut(reply) {
        reply.clearCookie('token', { path: '/' });
    }
}

module.exports = Eshop;
