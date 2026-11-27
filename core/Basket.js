class Basket {
    static #items = {};   // { id: quantity }
    static #orderId = 0;
    static #reply = null;

    /**
     * Инициализация корзины из cookie
     * @param {object} request fastify request
     * @param {object} reply   fastify reply
     */
    static init(request, reply) {
        Basket.#reply = reply;
        Basket.#items = {};

        const raw = request.cookies && request.cookies.basket
            ? request.cookies.basket
            : null;

        if (raw) {
            try {
                const parsed = JSON.parse(raw);
                if (parsed && typeof parsed === 'object') {
                    for (const [id, quantity] of Object.entries(parsed)) {
                        const key = Cleaner.uint(id);
                        const qty = Cleaner.uint(quantity);
                        if (key && qty) Basket.#items[key] = qty;
                    }
                }
                if (Cleaner.uint(parsed && parsed.order_id)) {
                    Basket.#orderId = Cleaner.uint(parsed.order_id);
                }
            } catch (e) {
                Basket.#items = {};
            }
        }
    }

    /** Уникальный id заказа (создаётся один раз на корзину) */
    static getOrderId() {
        if (!Basket.#orderId) Basket.#orderId = Date.now();
        return Basket.#orderId;
    }

    /**
     * Добавить товар в корзину
     * @param {number} id
     */
    static add(id) {
        id = Cleaner.uint(id);
        if (!id) return;
        Basket.#items[id] = (Basket.#items[id] || 0) + 1;
        Basket.#save();
    }

    /**
     * Удалить товар из корзины (одну единицу или позицию целиком)
     * @param {number} id
     */
    static remove(id) {
        id = Cleaner.uint(id);
        if (!id || !Basket.#items[id]) return;
        delete Basket.#items[id];
        Basket.#save();
    }

    /** Содержимое корзины { id: quantity } */
    static get() {
        return { ...Basket.#items };
    }

    /** Количество позиций */
    static size() {
        return Object.keys(Basket.#items).length;
    }

    /** Полная очистка корзины */
    static clear() {
        Basket.#items = {};
        Basket.#save();
    }

    /** Сохранение корзины в cookie */
    static #save() {
        if (Basket.#reply && typeof Basket.#reply.setCookie === 'function') {
            Basket.#reply.setCookie('basket', JSON.stringify(Basket.#items), {
                path: '/',
                httpOnly: true,
                sameSite: 'lax'
            });
        }
    }
}

module.exports = Basket;
