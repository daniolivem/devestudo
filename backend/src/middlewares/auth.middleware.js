import { verifyToken } from '../utils/jwt.js';
import { findUserAuthStatusById } from '../repositories/auth.repository.js';


export async function authMiddleware(req, res, next) {
    const authHeader = req.headers.authorization;

    if (!authHeader) {
        return res.status(401).json({ message: 'Token não informado' });
    }

    const [, token] = authHeader.split(' ');

    if (!token) {
        return res.status(401).json({ message: 'Token inválido' });
    }

    let decoded;

    try {
        decoded = verifyToken(token);

    } catch (error) {
        return res.status(401).json({ message: 'Token inválido ou expirado' });
    }

    let user;

    try {
        user = await findUserAuthStatusById(decoded.id);
    } catch (error) {
        return  next(error);
    }

    if (!user) {
        return res.status(401).json({
            message: 'Usuário não encontrado'
        });
    }

    if (user.isBlocked) {
        return res.status(403).json({
            message: 'Acesso negado. Usuário bloqueado.'
        });
    }

    req.user = {
        id: user.id,
        role: user.role
    };

    return next();
}