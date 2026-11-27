// Создание первого администратора: node core/create_admin.js
const path = require('path');
require('./init'); // регистрирует глобальные объекты

const db = require(path.join(global.DB_PATH, 'db'));
db.init(path.join(global.DB_PATH, 'eshop.db'));

const User = global.User;
const Eshop = global.Eshop;

const admin = new User({
    login: 'admin',
    password: 'admin123',
    email: 'admin@email.info'
});

try {
    Eshop.userAdd(admin);
    console.log('Админ создан: admin / admin123');
} catch (e) {
    console.log('Уже существует или ошибка:', e.message);
}
