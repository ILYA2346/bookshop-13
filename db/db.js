const Database = require('better-sqlite3');

let db = null;

/**
 * Инициализация базы данных
 * @param {string} path путь к файлу sqlite
 */
function init(path) {
 db = new Database(path);
 db.pragma('journal_mode = WAL');

 db.exec(`
 CREATE TABLE IF NOT EXISTS catalog (
 id INTEGER PRIMARY KEY AUTOINCREMENT,
 title TEXT NOT NULL,
 author TEXT NOT NULL,
 price REAL NOT NULL,
 pubyear INTEGER NOT NULL
 );

 CREATE TABLE IF NOT EXISTS orders (
 order_id INTEGER PRIMARY KEY,
 customer TEXT NOT NULL,
 email TEXT NOT NULL,
 phone TEXT NOT NULL,
 address TEXT NOT NULL,
 created TEXT
 );

 CREATE TABLE IF NOT EXISTS ordered_items (
 id INTEGER PRIMARY KEY AUTOINCREMENT,
 order_id INTEGER NOT NULL,
 item_id INTEGER NOT NULL,
 quantity INTEGER NOT NULL
 );

 CREATE TABLE IF NOT EXISTS admins (
 id INTEGER PRIMARY KEY AUTOINCREMENT,
 login TEXT UNIQUE NOT NULL,
 password TEXT NOT NULL,
 email TEXT NOT NULL,
 created TEXT
 );
 `);

 return db;
}

// ================== КАТАЛОГ ==================

function addItemToCatalog(title, author, price, pubyear) {
 const sql = `INSERT INTO catalog (title, author, price, pubyear)
 VALUES (@title, @author, @price, @pubyear)`;
 const info = db.prepare(sql).run({ title, author, price, pubyear });
 return info.lastInsertRowid;
}

function getCatalog() {
 const sql = 'SELECT * FROM catalog ORDER BY id';
 return db.prepare(sql).all();
}

// ================== КОРЗИНА ==================

function getItemsForBasket(ids) {
 const placeholders = ids.map(() => '?').join(',');
 const sql = `SELECT * FROM catalog WHERE id IN (${placeholders})`;
 return db.prepare(sql).all(...ids);
}

// ================== ЗАКАЗЫ ==================

function saveOrder(order_id, customer, email, phone, address) {
 const sql = `INSERT INTO orders (order_id, customer, email, phone, address, created)
 VALUES (@order_id, @customer, @email, @phone, @address, @created)`;
 db.prepare(sql).run({
 order_id,
 customer,
 email,
 phone,
 address,
 created: new Date().toISOString()
 });
 return order_id;
}

function saveOrderedItems(order_id, item_id, quantity) {
 const sql = `INSERT INTO ordered_items (order_id, item_id, quantity)
 VALUES (@order_id, @item_id, @quantity)`;
 db.prepare(sql).run({ order_id, item_id, quantity });
 return true;
}

function getOrders() {
 const sql = 'SELECT * FROM orders ORDER BY order_id DESC';
 return db.prepare(sql).all();
}

function getOrderedItems(order_id) {
 const sql = `SELECT c.*, oi.quantity
 FROM ordered_items oi
 JOIN catalog c ON c.id = oi.item_id
 WHERE oi.order_id = @order_id`;
 return db.prepare(sql).all({ order_id });
}

// ================== ПОЛЬЗОВАТЕЛИ ==================

// Добавление администратора
function saveAdmin(login, password, email) {
 const sql = `INSERT INTO admins (login, password, email, created)
 VALUES (@login, @password, @email, @created)`;
 const info = db.prepare(sql).run({
 login,
 password,
 email,
 created: new Date().toISOString()
 });
 return info.lastInsertRowid;
}

// Выборка администратора по логину (с хэшем пароля — для проверки)
function getAdmin(login) {
 const sql = 'SELECT * FROM admins WHERE login = @login';
 return db.prepare(sql).get({ login }) || null;
}

// Выборка администратора по id (без хэша)
function getAdminById(id) {
 const sql = 'SELECT id, login, email, created FROM admins WHERE id = @id';
 return db.prepare(sql).get({ id }) || null;
}

module.exports = {
 init,
 addItemToCatalog,
 getCatalog,
 getItemsForBasket,
 saveOrder,
 saveOrderedItems,
 getOrders,
 getOrderedItems,
 saveAdmin,
 getAdmin,
 getAdminById
};
