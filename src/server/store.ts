import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import type { CreateTaskInput, Task, TaskStatus } from '../shared/types.js';

const DEFAULT_DATA_PATH = path.resolve(process.cwd(), 'data', 'tasks.json');

const SEED_TASKS: Task[] = [
  {
    id: 'seed-1',
    title: '初始化 TaskFlow 项目并推送至 GitHub',
    status: 'in_progress',
    createdAt: new Date().toISOString(),
  },
  {
    id: 'seed-2',
    title: '配置 ESLint、Prettier 与 Commitlint 门禁',
    status: 'todo',
    createdAt: new Date().toISOString(),
  },
  {
    id: 'seed-3',
    title: '体验第一次 Feature 分支与 Pull Request 合并',
    status: 'todo',
    createdAt: new Date().toISOString(),
  },
];

export class TaskStore {
  private readonly filePath: string;

  constructor(filePath: string = DEFAULT_DATA_PATH) {
    this.filePath = filePath;
  }

  private async ensureFile(): Promise<void> {
    try {
      await fs.access(this.filePath);
    } catch {
      await fs.mkdir(path.dirname(this.filePath), { recursive: true });
      await fs.writeFile(this.filePath, JSON.stringify(SEED_TASKS, null, 2), 'utf-8');
    }
  }

  async list(): Promise<Task[]> {
    await this.ensureFile();
    const raw = await fs.readFile(this.filePath, 'utf-8');
    return JSON.parse(raw) as Task[];
  }

  async create(input: CreateTaskInput): Promise<Task> {
    const tasks = await this.list();
    const status: TaskStatus = input.status ?? 'todo';
    const newTask: Task = {
      id: crypto.randomUUID(),
      title: input.title.trim(),
      status,
      createdAt: new Date().toISOString(),
    };
    tasks.unshift(newTask);
    await this.save(tasks);
    return newTask;
  }

  private async save(tasks: Task[]): Promise<void> {
    await fs.mkdir(path.dirname(this.filePath), { recursive: true });
    await fs.writeFile(this.filePath, JSON.stringify(tasks, null, 2), 'utf-8');
  }
}
