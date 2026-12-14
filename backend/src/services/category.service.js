import {
    createCategory,
    deleteCategory,
    findAllCategories,
    findCategoryById,
    findThreadCategoryByCategory,
    updateCategory,
} from '../repositories/category.repository.js';
import { validateCategoryName } from './feature-checks.service.js';
import { recordAdminAction } from './admin.service.js';

export function listCategoriesService() {
    return findAllCategories().then((categories) => categories.map((category) => ({
        ...category,
        usageCount: category._count?.threadCategories || 0,
    })));
}

export async function createCategoryService(payload, actor) {
    const name = validateCategoryName(payload);

    try {
        const category = await createCategory({ name });
        if (actor?.role === 'ADMIN') {
            await recordAdminAction(actor.id, 'ADMIN_CATEGORY_CREATED', 'CATEGORY', category.id, { name: category.name });
        }
        return category;
    } catch (error) {
        if (error.code === 'P2002') {
            const customError = new Error('Categoria já cadastrada');
            customError.statusCode = 409;
            throw customError;
        }

        throw error;
    }
}

export async function updateCategoryService(categoryId, payload, actor) {
    const category = await findCategoryById(categoryId);

    if (!category) {
        const error = new Error('Categoria não encontrada');
        error.statusCode = 404;
        throw error;
    }

    const name = validateCategoryName(payload);

    try {
        const updated = await updateCategory(categoryId, { name });
        await recordAdminAction(actor.id, 'ADMIN_CATEGORY_UPDATED', 'CATEGORY', categoryId, { name: updated.name });
        return updated;
    } catch (error) {
        if (error.code === 'P2002') {
            const customError = new Error('Categoria já cadastrada');
            customError.statusCode = 409;
            throw customError;
        }

        throw error;
    }
}

export async function deleteCategoryService(categoryId, actor) {
    const category = await findCategoryById(categoryId);

    if (!category) {
        const error = new Error('Categoria não encontrada');
        error.statusCode = 404;
        throw error;
    }

    const linkedThread = await findThreadCategoryByCategory(categoryId);

    if (linkedThread) {
        const error = new Error('Categoria vinculada a uma thread e não pode ser removida');
        error.statusCode = 409;
        throw error;
    }

    await deleteCategory(categoryId);
    await recordAdminAction(actor.id, 'ADMIN_CATEGORY_DELETED', 'CATEGORY', categoryId, { name: category.name });

    return { message: 'Categoria removida com sucesso' };
}
