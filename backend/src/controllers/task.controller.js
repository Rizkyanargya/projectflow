import prisma from '../config/prisma.js';
import {
  createTaskSchema,
  updateTaskSchema,
} from '../validators/task.validator.js';

// POST /api/tasks
export const createTask = async (req, res, next) => {
  try {
    const parsed = createTaskSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        success: false,
        message: 'Validasi gagal',
        errors: parsed.error.flatten().fieldErrors,
      });
    }

    const {
      projectId,
      title,
      description,
      status = 'TODO',
      priority = 'MEDIUM',
      position = 0,
      dueDate,
    } = parsed.data;
    const userId = req.user.id;

    // Pastikan user adalah anggota workspace dari project ini
    const project = await prisma.project.findFirst({
      where: {
        id: projectId,
        deletedAt: null,
        workspace: {
          members: { some: { userId } },
        },
      },
    });

    if (!project) {
      return res.status(403).json({
        success: false,
        message: 'Project tidak ditemukan atau kamu tidak memiliki akses',
      });
    }

    const task = await prisma.task.create({
      data: {
        title,
        description,
        status,
        priority,
        position,
        dueDate: dueDate ? new Date(dueDate) : null,
        project: {
          connect: { id: projectId },
        },
        createdBy: {
          connect: { id: userId },
        },
      },
    });

    return res.status(201).json({
      success: true,
      message: 'Task berhasil dibuat',
      data: { task },
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/tasks?projectId=...
export const getTasksByProject = async (req, res, next) => {
  try {
    const { projectId } = req.query;
    const userId = req.user.id;

    if (!projectId) {
      return res.status(400).json({
        success: false,
        message: 'Query projectId wajib diisi',
      });
    }

    const project = await prisma.project.findFirst({
      where: {
        id: projectId,
        deletedAt: null,
        workspace: {
          members: { some: { userId } },
        },
      },
    });

    if (!project) {
      return res.status(403).json({
        success: false,
        message: 'Project tidak ditemukan atau kamu tidak memiliki akses',
      });
    }

    const tasks = await prisma.task.findMany({
      where: {
        projectId,
        deletedAt: null,
      },
      orderBy: [{ status: 'asc' }, { position: 'asc' }],
    });

    return res.status(200).json({
      success: true,
      data: { tasks },
    });
  } catch (error) {
    next(error);
  }
};

// PATCH /api/tasks/:id
export const updateTask = async (req, res, next) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;

    const parsed = updateTaskSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        success: false,
        message: 'Validasi gagal',
        errors: parsed.error.flatten().fieldErrors,
      });
    }

    const existing = await prisma.task.findFirst({
      where: {
        id,
        deletedAt: null,
        project: {
          workspace: {
            members: { some: { userId } },
          },
        },
      },
    });

    if (!existing) {
      return res.status(404).json({
        success: false,
        message: 'Task tidak ditemukan atau kamu tidak memiliki akses',
      });
    }

    const { assigneeId, dueDate, ...rest } = parsed.data;

    const task = await prisma.task.update({
      where: { id },
      data: {
        ...rest,
        ...(dueDate !== undefined && {
          dueDate: dueDate ? new Date(dueDate) : null,
        }),
      },
    });

    return res.status(200).json({
      success: true,
      message: 'Task berhasil diperbarui',
      data: { task },
    });
  } catch (error) {
    next(error);
  }
};

// DELETE /api/tasks/:id (soft delete)
export const deleteTask = async (req, res, next) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;

    const existing = await prisma.task.findFirst({
      where: {
        id,
        deletedAt: null,
        project: {
          workspace: {
            members: { some: { userId } },
          },
        },
      },
    });

    if (!existing) {
      return res.status(404).json({
        success: false,
        message: 'Task tidak ditemukan atau kamu tidak memiliki akses',
      });
    }

    await prisma.task.update({
      where: { id },
      data: { deletedAt: new Date() },
    });

    return res.status(200).json({
      success: true,
      message: 'Task berhasil dihapus',
    });
  } catch (error) {
    next(error);
  }
};