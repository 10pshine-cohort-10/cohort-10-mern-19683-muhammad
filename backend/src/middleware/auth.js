const authService= require('../services/authService');
const {UnauthorizedError} = require('../errors');
module.exports= function requireAuth(req, res ,next){
    const header= req.headers.authorization || '';
    const [scheme , token]=header.split(' ');
    if(scheme !== 'Bearer' || !token) return next(new UnauthorizedError());
    try{
        req.user ={id: authService.verifyToken(token).id};
        return next();
    } catch(err){
        return next(err);
    }
};