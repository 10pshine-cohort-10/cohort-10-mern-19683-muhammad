const authService= require('../services/authService');
const {asyncHandler}= require('../utils');

exports.signup = asyncHandler(async(req, res)=>{
    res.status(201).json(await authService.signup(req.body));
});

exports.login = asyncHandler(async(req,res)=>{
    res.json(await authService.login(req.body));
});