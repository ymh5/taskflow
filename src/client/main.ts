import type { Task, TaskStatus, UpdateTaskInput } from '../shared/types.js';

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

const STATUS_LABELS: Record<TaskStatus, string> = {
  todo: '待办',
  in_progress: '进行中',
  done: '已完成',
};

let editingTaskId: string | null = null;
let currentTasks: Task[] = [];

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

async function updateTask(id: string, input: UpdateTaskInput): Promise<void> {
  showError('');
  try {
    const res = await fetch(`/api/tasks/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(input),
    });

    if (!res.ok) {
      const errData = (await res.json()) as { error?: string };
      showError(errData.error ?? '更新任务失败');
      return;
    }

    editingTaskId = null;
    await fetchTasks();
  } catch {
    showError('网络错误，更新任务失败');
  }
}

async function deleteTask(id: string): Promise<void> {
  showError('');
  try {
    const res = await fetch(`/api/tasks/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });

    if (!res.ok) {
      const errData = (await res.json()) as { error?: string };
      showError(errData.error ?? '删除任务失败');
      return;
    }

    if (editingTaskId === id) {
      editingTaskId = null;
    }
    await fetchTasks();
  } catch {
    showError('网络错误，删除任务失败');
  }
}

function createTaskCard(task: Task): HTMLLIElement {
  const li = document.createElement('li');
  li.className = 'task-card';

  if (editingTaskId === task.id) {
    const editRow = document.createElement('div');
    editRow.className = 'edit-row';

    const input = document.createElement('input');
    input.type = 'text';
    input.className = 'edit-input';
    input.maxLength = 100;
    input.value = task.title;

    const saveBtn = document.createElement('button');
    saveBtn.type = 'button';
    saveBtn.className = 'action-btn';
    saveBtn.textContent = '保存';
    saveBtn.addEventListener('click', () => {
      const nextTitle = input.value.trim();
      if (!nextTitle) {
        showError('任务标题不能为空');
        return;
      }
      void updateTask(task.id, { title: nextTitle });
    });

    const cancelBtn = document.createElement('button');
    cancelBtn.type = 'button';
    cancelBtn.className = 'action-btn';
    cancelBtn.textContent = '取消';
    cancelBtn.addEventListener('click', () => {
      editingTaskId = null;
      renderTasks(currentTasks);
    });

    editRow.append(input, saveBtn, cancelBtn);
    li.appendChild(editRow);
  } else {
    const title = document.createElement('div');
    title.className = 'task-title';
    title.textContent = task.title;
    li.appendChild(title);
  }

  const meta = document.createElement('div');
  meta.className = 'task-meta';
  meta.textContent = task.updatedAt
    ? `更新于 ${formatTime(task.updatedAt)}`
    : `创建于 ${formatTime(task.createdAt)}`;

  const actions = document.createElement('div');
  actions.className = 'task-actions';

  const select = document.createElement('select');
  select.className = 'task-status-select';
  select.setAttribute('aria-label', '切换任务状态');
  for (const status of ['todo', 'in_progress', 'done'] as const) {
    const option = document.createElement('option');
    option.value = status;
    option.textContent = STATUS_LABELS[status];
    option.selected = task.status === status;
    select.appendChild(option);
  }
  select.addEventListener('change', () => {
    void updateTask(task.id, { status: select.value as TaskStatus });
  });

  const editBtn = document.createElement('button');
  editBtn.type = 'button';
  editBtn.className = 'action-btn';
  editBtn.textContent = '编辑';
  editBtn.addEventListener('click', () => {
    editingTaskId = task.id;
    renderTasks(currentTasks);
  });

  const deleteBtn = document.createElement('button');
  deleteBtn.type = 'button';
  deleteBtn.className = 'action-btn danger';
  deleteBtn.textContent = '删除';
  deleteBtn.addEventListener('click', () => {
    void deleteTask(task.id);
  });

  actions.append(select, editBtn, deleteBtn);
  li.append(meta, actions);
  return li;
}

function renderTasks(tasks: Task[]): void {
  currentTasks = tasks;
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
      listEl.appendChild(createTaskCard(task));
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
