class Cleaner {
    /**
     * Очищает строку: приводит к строке, обрезает пробелы, вырезает html-символы
     * @param {any} value
     * @returns {string}
     */
    static str(value) {
        if (value === undefined || value === null) return '';
        return String(value)
            .replace(/[<>]/g, '')
            .trim();
    }

    /**
     * Целое число без знака (>= 0)
     * @param {any} value
     * @returns {number} 0 если некорректно
     */
    static uint(value) {
        const n = parseInt(value, 10);
        return isNaN(n) || n < 0 ? 0 : n;
    }

    /**
     * Целое число со знаком
     * @param {any} value
     * @returns {number} 0 если некорректно
     */
    static int(value) {
        const n = parseInt(value, 10);
        return isNaN(n) ? 0 : n;
    }

    /**
     * Вещественное число (для цен)
     * @param {any} value
     * @returns {number} 0 если некорректно
     */
    static float(value) {
        const n = parseFloat(value);
        return isNaN(n) || n < 0 ? 0 : n;
    }
}

module.exports = Cleaner;
