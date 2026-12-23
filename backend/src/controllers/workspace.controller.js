import prisma from '../config/prisma.js';
import {
  createWorkspaceSchema,
  updateWorkspaceSchema,
} from '../validators/workspace.validator.js';

// POST /api/workspaces
export const createWorkspace = async (req, res, next) => {
  try {
    console.log('BODY:', req.body);

    const parsed = createWorkspaceSchema.safeParse(req.body);
    if (!parsed.success) {
      console.log('ZOD ERROR:', parsed.error.issues);
      return res.status(400).json({
        success: false,
        message: 'Validasi gagal',
        errors: parsed.error.flatten().fieldErrors,
      });
    }

    const { name, description } = parsed.data;
    const userId = req.user.id;

    // Transaksi: buat workspace sekaligus jadikan pembuat sebagai ADMIN
    const workspace = await prisma.$transaction(async (tx) => {
      const ws = await tx.workspace.create({
        data: {
          name,
          description,
          ownerId: userId,
        },
      });

      await tx.workspaceMember.create({
        data: {
          workspaceId: ws.id,
          userId,
          role: 'ADMIN',
        },
      });

      return ws;
    });

    return res.status(201).json({
      success: true,
      message: 'Workspace berhasil dibuat',
      data: { workspace },
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/workspaces (ambil semua workspace milik user yang sedang login)
export const getMyWorkspaces = async (req, res, next) => {
  try {
    const userId = req.user.id;

    const workspaces = await prisma.workspace.findMany({
      where: {
        deletedAt: null,
        members: {
          some: { userId },
        },
      },
      include: {
        members: {
          where: { userId },
          select: { role: true },
        },
        _count: {
          select: { projects: true, members: true },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    return res.status(200).json({
      success: true,
      data: { workspaces },
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/workspaces/:id
export const getWorkspaceById = async (req, res, next) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;

    const workspace = await prisma.workspace.findFirst({
      where: {
        id,
        deletedAt: null,
        members: {
          some: { userId },
        },
      },
      include: {
        members: {
          include: {
            user: {
              select: { id: true, name: true, email: true, avatarUrl: true },
            },
          },
        },
        projects: {
          where: { deletedAt: null },
          orderBy: { createdAt: 'desc' },
        },
      },
    });

    if (!workspace) {
      return res.status(404).json({
        success: false,
        message: 'Workspace tidak ditemukan atau kamu tidak memiliki akses',
      });
    }

    return res.status(200).json({
      success: true,
      data: { workspace },
    });
  } catch (error) {
    next(error);
  }
};

// PATCH /api/workspaces/:id
export const updateWorkspace = async (req, res, next) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;

    const parsed = updateWorkspaceSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        success: false,
        message: 'Validasi gagal',
        errors: parsed.error.flatten().fieldErrors,
      });
    }

    const member = await prisma.workspaceMember.findUnique({
      where: { workspaceId_userId: { workspaceId: id, userId } },
    });

    if (!member || member.role !== 'ADMIN') {
      return res.status(403).json({
        success: false,
        message: 'Hanya ADMIN yang dapat mengubah workspace',
      });
    }

    const workspace = await prisma.workspace.update({
      where: { id },
      data: parsed.data,
    });

    return res.status(200).json({
      success: true,
      message: 'Workspace berhasil diperbarui',
      data: { workspace },
    });
  } catch (error) {
    next(error);
  }
};

// DELETE /api/workspaces/:id (soft delete)
export const deleteWorkspace = async (req, res, next) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;

    const member = await prisma.workspaceMember.findUnique({
      where: { workspaceId_userId: { workspaceId: id, userId } },
    });

    if (!member || member.role !== 'ADMIN') {
      return res.status(403).json({
        success: false,
        message: 'Hanya ADMIN yang dapat menghapus workspace',
      });
    }

    await prisma.workspace.update({
      where: { id },
      data: { deletedAt: new Date() },
    });

    return res.status(200).json({
      success: true,
      message: 'Workspace berhasil dihapus',
    });
  } catch (error) {
    next(error);
  }
};