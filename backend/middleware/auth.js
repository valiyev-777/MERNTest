import jwt from "jsonwebtoken";

export const protect = (req, res, next) => {
    let token;

    if(req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
        token = req.headers.authorization.split(' ')[1];
    }

    if (!token) {
        return res.status(401).json({ message: 'avtorizatsiyadan otmagan, token topilmadi'});
    }

    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);

        req.user = {
            id: decoded.id,
            role: decoded.role,
            tenantId: decoded.tenantId
        };

        next()
    } catch (error) {
        return res.status(401).json({message: 'Yaroqsiz token'});
    };
}
    // tekshirish kim kimligini
    export const authorize = (...roles) => {
        return (req, res, next) => {
            if (!roles.includes(req.user.role)) {
                return res.status(403).json({message: 'Bu amalni qilishga sizga hali bor :)'});
        }
    
        next();
    };
};

