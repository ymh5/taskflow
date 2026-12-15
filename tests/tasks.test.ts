import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import request from 'supertest';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../src/server/app.js';
import { TaskStore } from '../src/server/store.js';

describe('TaskFlow API', () => {
  let tempDir: string;
  let dataFile: string;

  beforeEach(async () => {
    tempDir = await fs.mkdtemp(path.join(os.tmpdir(), 'taskflow-test-'));
    dataFile = path.join(tempDir, 'tasks.json');
  });

  afterEach(async () => {
    await fs.rm(tempDir, { recursive: true, force: true });
  });

  it('GET /api/health 返回服务健康状态', async () => {
    const app = createApp(new TaskStore(dataFile));
    const res = await request(app).get('/api/health');

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ status: 'ok', service: 'taskflow' });
  });

  it('GET /api/tasks 返回初始示例任务列表', async () => {
    const app = createApp(new TaskStore(dataFile));
    const res = await request(app).get('/api/tasks');

    expect(res.status).toBe(200);
    expect(Array.isArray(res.body.tasks)).toBe(true);
    expect(res.body.tasks.length).toBeGreaterThanOrEqual(1);
  });

  it('POST /api/tasks 可以创建新任务并持久化', async () => {
    const app = createApp(new TaskStore(dataFile));

    const createRes = await request(app)
      .post('/api/tasks')
      .send({ title: '编写第一个自动化测试', status: 'in_progress' });

    expect(createRes.status).toBe(201);
    expect(createRes.body.task.title).toBe('编写第一个自动化测试');
    expect(createRes.body.task.status).toBe('in_progress');

    const listRes = await request(app).get('/api/tasks');
    expect(listRes.body.tasks[0].title).toBe('编写第一个自动化测试');
  });

  it('POST /api/tasks 拒绝空标题和非法状态', async () => {
    const app = createApp(new TaskStore(dataFile));

    const emptyRes = await request(app).post('/api/tasks').send({ title: '   ' });
    expect(emptyRes.status).toBe(400);

    const invalidStatusRes = await request(app)
      .post('/api/tasks')
      .send({ title: '合法标题', status: 'unknown' });
    expect(invalidStatusRes.status).toBe(400);
  });
});
