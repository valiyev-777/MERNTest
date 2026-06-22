import express from 'express';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import User from "../models/User.js"


const router = express.Router();

// Register

router.post('/register', async (req, res) => {
    try {
        const {email, password, role, tenantId} = req.body;


        const userExists = await User.findOne({email});
        if(userExists){
            return res.status(400).json({message: 'bu email sizdan oldin kegan'});
        }

        // yangi user yaratuish
        const user = new  User ({email, password, role, tenantId});
        await user.save();
        res.status(201).json({message: 'foydalanuvchi yaratildi'})
    } catch (error) {
        res.status(500).json({message: error.message});
    }
});

// 2 Login

router.post('/login', async (req, res) => {
    try {
        const {email, password} = req.body;

        const user = await User.findOne({email});
        if(!user) {
            return res.status(400).json({message: 'Foydalanuvchi topilmadi'})
        }

        // parolni ko'ramiz
        const isMatch = await bcrypt.compare(password, user.password);
        if(!isMatch) {
            return res.status(400).json({message: "noto'gri parol"});
        }

        //JWT yaratib id, role, va tentantId qo'shib yubormaiz
        const token = jwt.sign(
            {id: user._id, role: user.role, tenantId: user.tenantId },
            process.env.JWT_SECRET,
            {expiresIn: '1d'}
        );

        res.json({token, role: user.role, tenantId: user.tenantId})
    } catch (error) {
        res.status(500).json({message: error.message})
    }
} );



export default router;