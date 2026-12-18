import { loginService, logoutService, registerService } from '../services/auth.service.js';
import { getProfileService } from '../services/user.service.js';

export async function login(req, res, next) {
    try{
        const { email, password } = req.body;
        const result = await loginService( email, password);

        return res.status(200).json(result);
    }catch(error){
        return next(error);
    }
}


export async function register(req, res, next) {
    try{
        const {
            name,
            username,
            email,
            password,
            confirmPassword,
            role

        } = req.body;

        const user = await registerService({
            name,
            username,
            email,
            password,
            confirmPassword,
            role
        });

        return res.status(201).json({message:"Usuário criado com sucesso", user});

    }catch(error){
        return next(error);
    }
}

export async function getCurrentSession(req, res, next) {
    try {
        const user = await getProfileService(req.user.id);
        return res.status(200).json({ user });
    } catch (error) {
        return next(error);
    }
}

export async function logout(req, res, next) {
    try {
        await logoutService(req.user.id);
        return res.status(200).json({ message: 'Sessão encerrada com sucesso' });
    } catch (error) {
        return next(error);
    }
}
