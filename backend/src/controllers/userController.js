const authService = require('../services/authService');
const {asyncHandler} = require('../utils');

exports.me= asyncHandler(async(req,res)=>{
    res.json({user: await authService.getProfile(req.user.id)})
});