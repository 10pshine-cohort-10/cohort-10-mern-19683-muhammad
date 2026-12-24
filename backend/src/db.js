const mysql= require('mysql2/promise');
const config = require('./config');

let pool;
const getpool = ()=>{
    if (!pool) pool = mysql.createPool({...config.db, waitForConnections: true , connectionLimit: 10});
    return pool;
};

module.exports={
    query: (sql,params)=>getpool().query(sql,params),
    close: async()=> {
        if (pool) await pool.end();
    },
};
