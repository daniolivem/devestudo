import { 
    getAllUsersService, 
    getUserByIdService, 
    updateUserBlockStatusService, 
    deleteUserByIdService 
} from '../services/admin.service.js';


export async function getAllUsers(req, res, next) {
    try {
        const users = await getAllUsersService();

        return res.status(200).json(users);
    } catch (error) {
        return next(error);
    }
}

export async function getUserById(req, res, next) {
    try {
        const userId = req.params.id;
        const user = await getUserByIdService(userId);

        return res.status(200).json(user);
    } catch (error) {
        return next(error);
    }
}

export async function updateUserBlockStatus(req, res, next) {
    try {
        const userId = req.params.id;
        const { isBlocked } = req.body;
        const updatedUserBlockStatus = await updateUserBlockStatusService(userId, isBlocked);

        return res.status(200).json({
            message: isBlocked 
                ? 'Usuário bloqueado com sucesso' 
                : 'Usuário desbloqueado com sucesso', 
            ...updatedUserBlockStatus
        });
    } catch (error) {
        return next(error);
    }
}

export async function deleteUserById(req, res, next) {
    try {
        const userId = req.params.id;

        await deleteUserByIdService(userId);

        return res.status(204).send();
    } catch (error) {
        return next(error);
    }
}