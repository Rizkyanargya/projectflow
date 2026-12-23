import { Router } from 'express';
import {
  createTask,
  getTasksByProject,
  updateTask,
  deleteTask,
} from '../controllers/task.controller.js';
import { authenticate } from '../middleware/auth.middleware.js';

const router = Router();

router.use(authenticate);

router.post('/', createTask);
router.get('/', getTasksByProject);
router.patch('/:id', updateTask);
router.delete('/:id', deleteTask);

export default router;