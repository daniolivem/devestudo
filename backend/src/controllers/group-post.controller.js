import {
    createGroupPostReplyService,
    createGroupPostService,
    deleteGroupPostReplyService,
    deleteGroupPostService,
    listGroupPostsService,
} from '../services/group-post.service.js';

export async function getGroupPosts(req, res, next) {
    try {
        const posts = await listGroupPostsService(
            req.user.id,
            req.user.role,
            req.params.id
        );
        return res.status(200).json({ posts });
    } catch (error) {
        return next(error);
    }
}

export async function createGroupPost(req, res, next) {
    try {
        const post = await createGroupPostService(
            req.user.id,
            req.user.role,
            req.params.id,
            req.body
        );
        return res.status(201).json({ success: true, post });
    } catch (error) {
        return next(error);
    }
}

export async function createGroupPostReply(req, res, next) {
    try {
        const reply = await createGroupPostReplyService(
            req.user.id,
            req.user.role,
            req.params.id,
            req.params.postId,
            req.body
        );
        return res.status(201).json({ success: true, reply });
    } catch (error) {
        return next(error);
    }
}

export async function deleteGroupPost(req, res, next) {
    try {
        const result = await deleteGroupPostService(
            req.user.id,
            req.user.role,
            req.params.id,
            req.params.postId
        );
        return res.status(200).json({ success: true, ...result });
    } catch (error) {
        return next(error);
    }
}

export async function deleteGroupPostReply(req, res, next) {
    try {
        const result = await deleteGroupPostReplyService(
            req.user.id,
            req.user.role,
            req.params.id,
            req.params.postId,
            req.params.replyId
        );
        return res.status(200).json({ success: true, ...result });
    } catch (error) {
        return next(error);
    }
}
