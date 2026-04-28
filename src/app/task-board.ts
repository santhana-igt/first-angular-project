export type BoardFilter = "all" | "open" | "done";
export type TaskPriority = "high" | "normal" | "low";

export interface BoardTask {
  id: string;
  title: string;
  note: string;
  priority: TaskPriority;
  done: boolean;
}

export interface TaskDraft {
  title: string;
  note: string;
  priority: TaskPriority;
}

export interface TaskStats {
  done: number;
  open: number;
  total: number;
}

export const fallbackTasks: BoardTask[] = [
  {
    id: "demo-1",
    title: "Review offline experience",
    note: "Open the production build, disconnect, and confirm the board still loads.",
    priority: "high",
    done: false
  },
  {
    id: "demo-2",
    title: "Add home screen shortcut",
    note: "Use the install prompt from a supported browser.",
    priority: "normal",
    done: false
  }
];

export function addTask(tasks: BoardTask[], draft: TaskDraft, id: string): BoardTask[] {
  return [
    {
      id,
      title: draft.title.trim(),
      note: draft.note.trim(),
      priority: draft.priority,
      done: false
    },
    ...tasks
  ];
}

export function toggleTask(tasks: BoardTask[], taskId: string): BoardTask[] {
  return tasks.map((task) => (task.id === taskId ? { ...task, done: !task.done } : task));
}

export function removeTask(tasks: BoardTask[], taskId: string): BoardTask[] {
  return tasks.filter((task) => task.id !== taskId);
}

export function filterTasks(tasks: BoardTask[], filterValue: BoardFilter): BoardTask[] {
  if (filterValue === "open") {
    return tasks.filter((task) => !task.done);
  }
  if (filterValue === "done") {
    return tasks.filter((task) => task.done);
  }
  return tasks;
}

export function getTaskStats(tasks: BoardTask[]): TaskStats {
  const done = tasks.filter((task) => task.done).length;
  return {
    done,
    open: tasks.length - done,
    total: tasks.length
  };
}

export function readStoredTasks(storedTasks: string | null): BoardTask[] {
  if (!storedTasks) {
    return cloneFallbackTasks();
  }

  try {
    const parsedTasks = JSON.parse(storedTasks);
    if (!Array.isArray(parsedTasks) || !parsedTasks.every(isBoardTask)) {
      return cloneFallbackTasks();
    }
    return parsedTasks;
  } catch {
    return cloneFallbackTasks();
  }
}

function cloneFallbackTasks(): BoardTask[] {
  return fallbackTasks.map((task) => ({ ...task }));
}

function isBoardTask(task: unknown): task is BoardTask {
  if (!task || typeof task !== "object") {
    return false;
  }

  const candidate = task as BoardTask;
  return (
    typeof candidate.id === "string" &&
    typeof candidate.title === "string" &&
    typeof candidate.note === "string" &&
    isTaskPriority(candidate.priority) &&
    typeof candidate.done === "boolean"
  );
}

function isTaskPriority(priority: unknown): priority is TaskPriority {
  return priority === "high" || priority === "normal" || priority === "low";
}
