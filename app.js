const path = require('path');
const init = require('./core/init');
const router = require('./core/router');

const fastify = require('fastify')({
    logger: false
});

init(fastify);
router(fastify);

const PORT = process.env.PORT || 3000;

fastify.listen({ port: PORT, host: '0.0.0.0' }, (err) => {
    if (err) {
        console.error(err);
        process.exit(1);
    }
    console.log(`Сервер запущен: http://localhost:${PORT}`);
});
