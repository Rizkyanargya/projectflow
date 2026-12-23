import { z } from 'zod';

export const createProjectSchema = z.object({
  workspaceId: z.string().min(1, 'workspaceId wajib diisi'),
  name: z.string().min(2, 'Nama project minimal 2 karakter').max(100),
  description: z.string().max(500).optional(),
});

export const updateProjectSchema = z.object({
  name: z.string().min(2, 'Nama project minimal 2 karakter').max(100).optional(),
  description: z.string().max(500).optional(),
});