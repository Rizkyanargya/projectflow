import prisma from '../config/prisma.js';
import {
  createProjectSchema,
  updateProjectSchema,
} from '../validators/project.validator.js';

// POST /api/projects
export const createProject = async (req, res, next) => {
  try {
    const parsed = createProjectSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        success: false,
        message: 'Validasi gagal',
        errors: parsed.error.flatten().fieldErrors,
      });
    }

    const { workspaceId, name, description } = parsed.data;
    const userId = req.user.id;

    // Pastikan user adalah anggota workspace
    const member = await prisma.workspaceMember.findUnique({
      where: { workspaceId_userId: { workspaceId, userId } },
    });

    if (!member) {
      return res.status(403).json({
        success: false,
        message: 'Kamu tidak memiliki akses ke workspace ini',
      });
    }

    const project = await prisma.project.create({
      data: {
        name,
        description,
        workspace: {
          connect: { id: workspaceId },
        },
        createdBy: {
          connect: { id: userId },
        },
      },
    });

    return res.status(201).json({
      success: true,
      message: 'Project berhasil dibuat',
      data: { project },
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/projects?workspaceId=...
export const getProjectsByWorkspace = async (req, res, next) => {
  try {
    const { workspaceId } = req.query;
    const userId = req.user.id;

    if (!workspaceId) {
      return res.status(400).json({
        success: false,
        message: 'Query workspaceId wajib diisi',
      });
    }

    const member = await prisma.workspaceMember.findUnique({
      where: { workspaceId_userId: { workspaceId, userId } },
    });

    if (!member) {
      return res.status(403).json({
        success: false,
        message: 'Kamu tidak memiliki akses ke workspace ini',
      });
    }

    const projects = await prisma.project.findMany({
      where: {
        workspaceId,
        deletedAt: null,
      },
      include: {
        _count: {
          select: { tasks: true },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    return res.status(200).json({
      success: true,
      data: { projects },
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/projects/:id
export const getProjectById = async (req, res, next) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;

    const project = await prisma.project.findFirst({
      where: {
        id,
        deletedAt: null,
        workspace: {
          members: { some: { userId } },
        },
      },
      include: {
        tasks: {
          where: { deletedAt: null },
          orderBy: { position: 'asc' },
          include: {
            assignee: {
              select: { id: true, name: true, email: true, avatarUrl: true },
            },
          },
        },
      },
    });

    if (!project) {
      return res.status(404).json({
        success: false,
        message: 'Project tidak ditemukan atau kamu tidak memiliki akses',
      });
    }

    return res.status(200).json({
      success: true,
      data: { project },
    });
  } catch (error) {
    next(error);
  }
};

// PATCH /api/projects/:id
export const updateProject = async (req, res, next) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;

    const parsed = updateProjectSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        success: false,
        message: 'Validasi gagal',
        errors: parsed.error.flatten().fieldErrors,
      });
    }

    const existing = await prisma.project.findFirst({
      where: {
        id,
        deletedAt: null,
        workspace: {
          members: { some: { userId } },
        },
      },
    });

    if (!existing) {
      return res.status(404).json({
        success: false,
        message: 'Project tidak ditemukan atau kamu tidak memiliki akses',
      });
    }

    const project = await prisma.project.update({
      where: { id },
      data: parsed.data,
    });

    return res.status(200).json({
      success: true,
      message: 'Project berhasil diperbarui',
      data: { project },
    });
  } catch (error) {
    next(error);
  }
};

// DELETE /api/projects/:id (soft delete)
export const deleteProject = async (req, res, next) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;

    const existing = await prisma.project.findFirst({
      where: {
        id,
        deletedAt: null,
        workspace: {
          members: { some: { userId } },
        },
      },
    });

    if (!existing) {
      return res.status(404).json({
        success: false,
        message: 'Project tidak ditemukan atau kamu tidak memiliki akses',
      });
    }

    await prisma.project.update({
      where: { id },
      data: { deletedAt: new Date() },
    });

    return res.status(200).json({
      success: true,
      message: 'Project berhasil dihapus',
    });
  } catch (error) {
    next(error);
  }
};