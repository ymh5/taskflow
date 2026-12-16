import fs from 'node:fs';
import path from 'node:path';
import express, { type Express, type Request, type Response } from 'express';
import type { TaskStatus } from '../shared/types.js';
import { TaskStore } from './store.js';

const VALID_STATUSES: ReadonlySet<TaskStatus> = new Set(['todo', 'in_progress', 'done']);

export function createApp(store: TaskStore = new TaskStore()): Express {
  const app = express();
  app.use(express.json());

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ status: 'ok', service: 'taskflow' });
  });

  app.get('/api/tasks', async (_req: Request, res: Response) => {
    try {
      const tasks = await store.list();
      res.json({ tasks });
    } catch (error) {
      console.error('Failed to list tasks:', error);
      res.status(500).json({ error: '读取任务列表失败' });
    }
  });

  app.post('/api/tasks', async (req: Request, res: Response) => {
    const body = req.body as { title?: unknown; status?: unknown };
    const title = typeof body.title === 'string' ? body.title.trim() : '';

    if (!title) {
      res.status(400).json({ error: '任务标题不能为空' });
      return;
    }

    if (title.length > 100) {
      res.status(400).json({ error: '任务标题不能超过 100 个字符' });
      return;
    }

    const rawStatus = body.status;
    let status: TaskStatus = 'todo';
    if (rawStatus !== undefined) {
      if (typeof rawStatus !== 'string' || !VALID_STATUSES.has(rawStatus as TaskStatus)) {
        res.status(400).json({ error: '无效的任务状态' });
        return;
      }
      status = rawStatus as TaskStatus;
    }

    try {
      const task = await store.create({ title, status });
      res.status(201).json({ task });
    } catch (error) {
      console.error('Failed to create task:', error);
      res.status(500).json({ error: '创建任务失败' });
    }
  });

  app.patch('/api/tasks/:id', async (req: Request, res: Response) => {
    const id = String(req.params.id ?? '');
    const body = req.body as { title?: unknown; status?: unknown };

    const updateInput: { title?: string; status?: TaskStatus } = {};

    if (body.title !== undefined) {
      if (typeof body.title !== 'string' || !body.title.trim()) {
        res.status(400).json({ error: '任务标题不能为空' });
        return;
      }
      if (body.title.trim().length > 100) {
        res.status(400).json({ error: '任务标题不能超过 100 个字符' });
        return;
      }
      updateInput.title = body.title.trim();
    }

    if (body.status !== undefined) {
      if (typeof body.status !== 'string' || !VALID_STATUSES.has(body.status as TaskStatus)) {
        res.status(400).json({ error: '无效的任务状态' });
        return;
      }
      updateInput.status = body.status as TaskStatus;
    }

    if (updateInput.title === undefined && updateInput.status === undefined) {
      res.status(400).json({ error: '请至少提供需要更新的标题或状态' });
      return;
    }

    try {
      const updated = await store.update(id, updateInput);
      if (!updated) {
        res.status(404).json({ error: '任务不存在' });
        return;
      }
      res.json({ task: updated });
    } catch (error) {
      console.error('Failed to update task:', error);
      res.status(500).json({ error: '更新任务失败' });
    }
  });

  app.delete('/api/tasks/:id', async (req: Request, res: Response) => {
    const id = String(req.params.id ?? '');
    try {
      const removed = await store.remove(id);
      if (!removed) {
        res.status(404).json({ error: '任务不存在' });
        return;
      }
      res.status(204).send();
    } catch (error) {
      console.error('Failed to delete task:', error);
      res.status(500).json({ error: '删除任务失败' });
    }
  });

  const clientDistDir = path.resolve(process.cwd(), 'dist', 'client');
  if (fs.existsSync(clientDistDir)) {
    app.use(express.static(clientDistDir));
    app.get('/', (_req: Request, res: Response) => {
      res.sendFile(path.join(clientDistDir, 'index.html'));
    });
  }

  return app;
}
