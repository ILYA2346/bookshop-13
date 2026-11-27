class Book {
    constructor(data = {}) {
        this.id = data.id || null;
        this.title = data.title || '';
        this.author = data.author || '';
        this.price = data.price || 0;
        this.pubyear = data.pubyear || 0;
        // служебное поле для корзины
        this.quantity = data.quantity !== undefined ? data.quantity : null;
    }
}

module.exports = Book;
