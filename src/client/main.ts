import type { Task, TaskStatus } from '../shared/types.js';

const form = document.getElementById('task-form') as HTMLFormElement;
const titleInput = document.getElementById('task-title') as HTMLInputElement;
const statusSelect = document.getElementById('task-status') as HTMLSelectElement;
const errorEl = document.getElementById('form-error') as HTMLParagraphElement;
const statusPill = document.getElementById('status-pill') as HTMLDivElement;

const lists: Record<TaskStatus, HTMLUListElement> = {
  todo: document.getElementById('list-todo') as HTMLUListElement,
  in_progress: document.getElementById('list-in_progress') as HTMLUListElement,
  done: document.getElementById('list-done') as HTMLUListElement,
};

const counts: Record<TaskStatus, HTMLSpanElement> = {
  todo: document.getElementById('count-todo') as HTMLSpanElement,
  in_progress: document.getElementById('count-in_progress') as HTMLSpanElement,
  done: document.getElementById('count-done') as HTMLSpanElement,
};

function showError(message: string): void {
  errorEl.textContent = message;
  errorEl.hidden = !message;
}

function formatTime(iso: string): string {
  const date = new Date(iso);
  return date.toLocaleString('zh-CN', {
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function renderTasks(tasks: Task[]): void {
  const grouped: Record<TaskStatus, Task[]> = {
    todo: [],
    in_progress: [],
    done: [],
  };

  for (const task of tasks) {
    grouped[task.status].push(task);
  }

  for (const status of ['todo', 'in_progress', 'done'] as const) {
    const listEl = lists[status];
    const items = grouped[status];
    counts[status].textContent = String(items.length);
    listEl.innerHTML = '';

    if (items.length === 0) {
      const empty = document.createElement('li');
      empty.className = 'empty-hint';
      empty.textContent = '暂无任务';
      listEl.appendChild(empty);
      continue;
    }

    for (const task of items) {
      const li = document.createElement('li');
      li.className = 'task-card';

      const title = document.createElement('div');
      title.className = 'task-title';
      title.textContent = task.title;

      const meta = document.createElement('div');
      meta.className = 'task-meta';
      meta.textContent = `创建于 ${formatTime(task.createdAt)}`;

      li.append(title, meta);
      listEl.appendChild(li);
    }
  }
}

async function fetchTasks(): Promise<void> {
  try {
    const res = await fetch('/api/tasks');
    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`);
    }
    const data = (await res.json()) as { tasks: Task[] };
    renderTasks(data.tasks);
    statusPill.textContent = 'API 已连接';
    statusPill.className = 'status-pill online';
  } catch {
    statusPill.textContent = 'API 未连接';
    statusPill.className = 'status-pill offline';
    showError('无法连接到后端服务，请确认已运行 npm run dev');
  }
}

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  showError('');

  const title = titleInput.value.trim();
  const status = statusSelect.value as TaskStatus;
  if (!title) {
    showError('请输入任务标题');
    return;
  }

  try {
    const res = await fetch('/api/tasks', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title, status }),
    });

    if (!res.ok) {
      const errData = (await res.json()) as { error?: string };
      showError(errData.error ?? '添加失败');
      return;
    }

    titleInput.value = '';
    await fetchTasks();
  } catch {
    showError('网络错误，请稍后重试');
  }
});

void fetchTasks();
