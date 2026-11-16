import { 
    findAllUsers, 
    findUserById, 
    updateUserBlockStatus, 
    deleteUserById 
} from '../repositories/admin.repository.js';


export function getAllUsersService() {
    return findAllUsers();
}


export async function getUserByIdService(userId) {
    const user =  await findUserById(userId);

    if (!user) {
        const error = new Error('Usuário não encontrado');
        error.statusCode = 404;
        throw error;
    }

    return user;
}

export async function updateUserBlockStatusService(userId, isBlocked) {

    if (isBlocked === undefined) {
        const error = new Error('Não foi possível atualizar o status de bloqueio do usuário');
        error.statusCode = 400;
        throw error;
    }

    if (typeof isBlocked !== 'boolean') {
        const error = new Error('O status de bloqueio deve ser um valor booleano');
        error.statusCode = 400;
        throw error;
    }

    const user = await findUserById(userId);

    if (!user) {
        const error = new Error('Usuário não encontrado');
        error.statusCode = 404;
        throw error;
    }

    if (user.isBlocked === isBlocked) {
        const error = new Error(`O usuário já está ${isBlocked ? 'bloqueado' : 'desbloqueado'}`);
        error.statusCode = 400;
        throw error;
    }

    const updatedUserBlockStatus = await updateUserBlockStatus(userId, isBlocked);
    
    return updatedUserBlockStatus;
}

export async function deleteUserByIdService(userId) {
    const deleted = await deleteUserById(userId);

    if (!deleted) {
        const error = new Error('Usuário não encontrado');
        error.statusCode = 404;
        throw error;
    }
}
