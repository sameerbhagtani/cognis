import * as memberService from "./service.js";
import { addMemberSchema, updateMemberRoleSchema } from "./validation.js";

import { getWorkspaceById } from "../workspace/service.js";
import { sendWorkspaceInviteEmail } from "../../lib/email/index.js";
import { getWorkspaceMembership } from "../../shared/services/workspaceAccess.js";
import { emitToWorkspace, removeUserFromWorkspaceRoom } from "../../realtime/emitter.js";
import ApiError from "../../shared/utils/ApiError.js";
import ApiResponse from "../../shared/utils/ApiResponse.js";
import parseUuidParam from "../../shared/utils/parseUuidParam.js";

import type { Request, Response } from "express";

type WorkspaceParams = { workspaceId: string };
type MemberParams = WorkspaceParams & { memberId: string };

export async function listMembers(req: Request<WorkspaceParams>, res: Response) {
    const members = await memberService.listMembers(req.params.workspaceId);

    return ApiResponse.success(res, "Members fetched", members);
}

export async function addMember(req: Request<WorkspaceParams>, res: Response) {
    const { workspaceId } = req.params;
    const { email, role } = addMemberSchema.parse(req.body);

    const user = await memberService.findUserByEmail(email);
    if (!user) throw ApiError.notFound("User not found");

    const existing = await getWorkspaceMembership(workspaceId, user.id);
    if (existing) throw ApiError.conflict("User is already a member of this workspace");

    const member = await memberService.addMember(workspaceId, user.id, role);

    // Fire and forget, after the row is committed: this is how the added user
    // finds out, since no socket of theirs is in that workspace's room.
    const workspace = await getWorkspaceById(workspaceId);
    if (workspace) {
        sendWorkspaceInviteEmail({
            to: user.email,
            workspaceId,
            workspaceName: workspace.name,
            invitedByName: req.user.name,
            role,
        });
    }

    return ApiResponse.created(res, "Member added", member);
}

export async function updateMemberRole(req: Request<MemberParams>, res: Response) {
    const { workspaceId } = req.params;
    const memberId = parseUuidParam(req.params.memberId, "memberId");
    const { role } = updateMemberRoleSchema.parse(req.body);

    const member = await memberService.getMemberById(workspaceId, memberId);
    if (!member) throw ApiError.notFound("Member not found");

    // requireWorkspaceOwner guarantees the caller is the owner, so a member row
    // pointing at the caller is the owner's own row.
    if (member.userId === req.user.id) {
        throw ApiError.badRequest("Cannot change the workspace owner's role");
    }

    const updated = await memberService.updateMemberRole(memberId, role);

    // Clients cache their role to decide whether to render edit controls, so a
    // demotion has to reach them or they keep offering writes that now 403.
    emitToWorkspace(workspaceId, "member:role_changed", { userId: member.userId, role });

    return ApiResponse.success(res, "Member role updated", updated);
}

export async function removeMember(req: Request<MemberParams>, res: Response) {
    const { workspaceId } = req.params;
    const memberId = parseUuidParam(req.params.memberId, "memberId");

    const member = await memberService.getMemberById(workspaceId, memberId);
    if (!member) throw ApiError.notFound("Member not found");

    if (member.userId === req.user.id) {
        throw ApiError.badRequest("Cannot remove the workspace owner");
    }

    await memberService.removeMember(memberId);

    emitToWorkspace(workspaceId, "member:removed", { userId: member.userId });

    // Announced first, then evicted: the removed user's own client needs the event
    // to react, and it stops receiving anything the moment it leaves the room.
    await removeUserFromWorkspaceRoom(workspaceId, member.userId);

    return ApiResponse.noContent(res);
}
