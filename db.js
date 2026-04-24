const mysql = require('mysql2');

const pool = mysql.createPool({
    host: 'localhost',
    user: 'root',
    password: 'root1234', // CHANGE TO YOUR MYSQL PASSWORD
    database: 'smartpark',
    waitForConnections: true,
    connectionLimit: 10
});

module.exports = pool.promise();