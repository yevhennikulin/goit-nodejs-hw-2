import { Router } from 'express';
import { list, getById, create, update, remove } from '../controllers/announcements.controller.ts';
import { validateBody, validateParams, validateQuery } from '../middleware/validate.ts';
import { authenticate } from '../middleware/authenticate.ts';
import { createAnnouncementSchema, updateAnnouncementSchema, listQuerySchema, idParamSchema } from '../validators/announcements.validator.ts';

const router = Router();

router.get('/', validateQuery(listQuerySchema), list);
router.get('/:id', validateParams(idParamSchema), getById);
router.post('/', authenticate, validateBody(createAnnouncementSchema), create);
router.patch('/:id', authenticate, validateParams(idParamSchema), validateBody(updateAnnouncementSchema), update);
router.delete('/:id', authenticate, validateParams(idParamSchema), remove);

export default router;
