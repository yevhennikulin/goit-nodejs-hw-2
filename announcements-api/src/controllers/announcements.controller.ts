import type { Request, Response } from 'express';
import prisma from '../../prisma/client.ts';
import type { CreateAnnouncementInput, UpdateAnnouncementInput, ListQueryInput } from '../validators/announcements.validator.ts';

const PER_PAGE = 10;

export const list = async (req: Request, res: Response) => {
  const { search, sort, page } = res.locals.query as ListQueryInput;
  
  const where = search
    ? { title: { contains: search, mode: 'insensitive' as const } }
    : {};
  
  const orderBy = sort === 'oldest'
    ? { createdAt: 'asc' as const }
    : { createdAt: 'desc' as const };
  
  const [announcements, total] = await Promise.all([
    prisma.announcement.findMany({
      where,
      orderBy,
      skip: (page - 1) * PER_PAGE,
      take: PER_PAGE,
      include: {
        user: {
          select: { id: true, username: true, name: true }
        }
      }
    }),
    prisma.announcement.count({ where })
  ]);
  
  res.json({
    data: announcements,
    pagination: {
      total,
      page,
      totalPages: Math.ceil(total / PER_PAGE),
      perPage: PER_PAGE
    }
  });
};

export const getById = async (req: Request<{ id: string }>, res: Response) => {
  const id = parseInt(req.params.id);
  
  const announcement = await prisma.announcement.findUnique({
    where: { id },
    include: {
      user: {
        select: { id: true, username: true, name: true }
      }
    }
  });
  
  if (!announcement) {
    return res.status(404).json({ error: 'Announcement not found' });
  }
  
  res.json(announcement);
};

export const create = async (req: Request<{}, {}, CreateAnnouncementInput>, res: Response) => {
  const { title, description, price, category } = req.body;
  
  const announcement = await prisma.announcement.create({
    data: {
      title,
      description,
      price,
      category,
      userId: req.user!.sub
    },
    include: {
      user: {
        select: { id: true, username: true, name: true }
      }
    }
  });
  
  res.status(201).json(announcement);
};

export const update = async (req: Request<{ id: string }, {}, UpdateAnnouncementInput>, res: Response) => {
  const id = parseInt(req.params.id);
  
  const existing = await prisma.announcement.findUnique({ where: { id } });
  
  if (!existing) {
    return res.status(404).json({ error: 'Announcement not found' });
  }
  
  if (existing.userId !== req.user!.sub) {
    return res.status(403).json({ error: 'Access denied' });
  }
  
  const announcement = await prisma.announcement.update({
    where: { id },
    data: req.body,
    include: {
      user: {
        select: { id: true, username: true, name: true }
      }
    }
  });
  
  res.json(announcement);
};

export const remove = async (req: Request<{ id: string }>, res: Response) => {
  const id = parseInt(req.params.id);
  
  const existing = await prisma.announcement.findUnique({ where: { id } });
  
  if (!existing) {
    return res.status(404).json({ error: 'Announcement not found' });
  }
  
  if (existing.userId !== req.user!.sub) {
    return res.status(403).json({ error: 'Access denied' });
  }
  
  await prisma.announcement.delete({ where: { id } });
  
  res.status(204).end();
};
