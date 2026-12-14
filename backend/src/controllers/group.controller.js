import {
    createGroupService,
    deleteGroupService,
    getGroupDetailsService,
    joinGroupService,
    leaveGroupService,
    listGroupsService,
    removeGroupMemberService,
    updateGroupMembershipService,
    updateGroupService,
} from '../services/group.service.js';
import { recordAdminAction } from '../services/admin.service.js';

export async function getGroups(req, res, next) {
    try {
        const { technology, level, availability, status, sort, pending } = req.query;
        if (req.user.role !== 'ADMIN') {
            const requestsPending = String(pending).toLowerCase() === 'true';
            const requestedStatus = status ? String(status).toUpperCase() : 'ACTIVE';
            if (requestedStatus !== 'ACTIVE' || requestsPending) {
                const error = new Error('Apenas administradores podem filtrar grupos encerrados ou solicitações pendentes');
                error.statusCode = 403;
                throw error;
            }
        }
        const groups = await listGroupsService({ technology, level, availability, status, sort, pending });

        return res.status(200).json(groups);
    } catch (error) {
        return next(error);
    }
}

export async function getGroupDetails(req, res, next) {
    try {
        const group = await getGroupDetailsService(
            req.user.id,
            req.user.role,
            req.params.id
        );

        return res.status(200).json({ group });
    } catch (error) {
        return next(error);
    }
}

export async function createGroup(req, res, next) {
    try {
        const group = await createGroupService(req.user.id, req.body);
        if (req.user.role === 'ADMIN') {
            await recordAdminAction(req.user.id, 'ADMIN_GROUP_CREATED', 'GROUP', group.id, { name: group.name });
        }

        return res.status(201).json({
            success: true,
            message: 'Grupo criado com sucesso',
            group,
        });
    } catch (error) {
        return next(error);
    }
}

export async function updateGroup(req, res, next) {
    try {
        const group = await updateGroupService(
            req.user.id,
            req.user.role,
            req.params.id,
            req.body
        );
        if (req.user.role === 'ADMIN') {
            await recordAdminAction(req.user.id, 'ADMIN_GROUP_UPDATED', 'GROUP', req.params.id, { fields: Object.keys(req.body || {}) });
        }

        return res.status(200).json({
            success: true,
            message: 'Grupo atualizado com sucesso',
            group,
        });
    } catch (error) {
        return next(error);
    }
}

export async function deleteGroup(req, res, next) {
    try {
        const result = await deleteGroupService(
            req.user.id,
            req.user.role,
            req.params.id
        );
        if (req.user.role === 'ADMIN') {
            await recordAdminAction(req.user.id, 'ADMIN_GROUP_DELETED', 'GROUP', req.params.id);
        }

        return res.status(200).json({ success: true, ...result });
    } catch (error) {
        return next(error);
    }
}

export async function joinGroup(req, res, next) {
    try {
        const groupId = req.body.groupId || req.body.grupoId;
        const membership = await joinGroupService(req.user.id, groupId);

        return res.status(201).json({
            success: true,
            message: 'Solicitação de participação enviada com sucesso',
            membership,
            group: membership.group,
        });
    } catch (error) {
        return next(error);
    }
}

export async function leaveGroup(req, res, next) {
    try {
        const groupId = req.body.groupId || req.body.grupoId;
        const result = await leaveGroupService(req.user.id, groupId);

        return res.status(200).json({ success: true, ...result });
    } catch (error) {
        return next(error);
    }
}

export async function approveGroupMember(req, res, next) {
    try {
        const { groupId, memberId, status } = req.body;
        const updatedMember = await updateGroupMembershipService(
            req.user.id,
            req.user.role,
            groupId,
            memberId,
            status
        );
        if (req.user.role === 'ADMIN') {
            await recordAdminAction(req.user.id, 'ADMIN_GROUP_MEMBER_STATUS_CHANGED', 'GROUP_MEMBER', memberId, { groupId, status });
        }

        return res.status(200).json({
            success: true,
            message: 'Status do membro atualizado com sucesso',
            membership: updatedMember,
        });
    } catch (error) {
        return next(error);
    }
}

export async function removeGroupMember(req, res, next) {
    try {
        const { groupId, memberId } = req.body;
        const result = await removeGroupMemberService(
            req.user.id,
            req.user.role,
            groupId,
            memberId
        );
        if (req.user.role === 'ADMIN') {
            await recordAdminAction(req.user.id, 'ADMIN_GROUP_MEMBER_REMOVED', 'GROUP_MEMBER', memberId, { groupId });
        }

        return res.status(200).json({ success: true, ...result });
    } catch (error) {
        return next(error);
    }
}
