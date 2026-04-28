import { CommonModule } from "@angular/common";
import { Component, computed, effect, inject, signal } from "@angular/core";
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from "@angular/forms";
import { SwUpdate, VersionReadyEvent } from "@angular/service-worker";
import { filter as rxFilter } from "rxjs";

type BoardFilter = "all" | "open" | "done";
type TaskPriority = "high" | "normal" | "low";

interface BoardTask {
  id: string;
  title: string;
  note: string;
  priority: TaskPriority;
  done: boolean;
}

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed"; platform: string }>;
}

const STORAGE_KEY = "first-angular-project.tasks";

@Component({
  selector: "app-root",
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: "./app.component.html",
  styleUrl: "./app.component.css"
})
export class AppComponent {
  private readonly formBuilder = inject(NonNullableFormBuilder);
  private readonly swUpdate = inject(SwUpdate);
  private deferredInstallPrompt: BeforeInstallPromptEvent | null = null;

  readonly taskForm = this.formBuilder.group({
    title: ["", [Validators.required, Validators.maxLength(80)]],
    note: ["", [Validators.maxLength(180)]],
    priority: ["normal" as TaskPriority, [Validators.required]]
  });

  readonly tasks = signal<BoardTask[]>(this.loadTasks());
  readonly filter = signal<BoardFilter>("open");
  readonly online = signal(typeof navigator === "undefined" ? true : navigator.onLine);
  readonly canInstall = signal(false);
  readonly updateMessage = signal("PWA ready");

  readonly filteredTasks = computed(() => {
    const filterValue = this.filter();
    return this.tasks().filter((task) => {
      if (filterValue === "open") {
        return !task.done;
      }
      if (filterValue === "done") {
        return task.done;
      }
      return true;
    });
  });

  readonly stats = computed(() => {
    const tasks = this.tasks();
    const done = tasks.filter((task) => task.done).length;
    return {
      done,
      open: tasks.length - done,
      total: tasks.length
    };
  });

  constructor() {
    effect(() => {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.tasks()));
    });

    window.addEventListener("online", () => this.online.set(true));
    window.addEventListener("offline", () => this.online.set(false));
    window.addEventListener("beforeinstallprompt", (event) => {
      event.preventDefault();
      this.deferredInstallPrompt = event as BeforeInstallPromptEvent;
      this.canInstall.set(true);
    });

    if (this.swUpdate.isEnabled) {
      this.swUpdate.versionUpdates
        .pipe(rxFilter((event): event is VersionReadyEvent => event.type === "VERSION_READY"))
        .subscribe(() => this.updateMessage.set("Update available"));
    }
  }

  addTask(): void {
    if (this.taskForm.invalid) {
      return;
    }

    const value = this.taskForm.getRawValue();
    this.tasks.update((tasks) => [
      {
        id: crypto.randomUUID(),
        title: value.title.trim(),
        note: value.note.trim(),
        priority: value.priority,
        done: false
      },
      ...tasks
    ]);
    this.taskForm.reset({ title: "", note: "", priority: "normal" });
  }

  setFilter(filterValue: BoardFilter): void {
    this.filter.set(filterValue);
  }

  toggleTask(taskId: string): void {
    this.tasks.update((tasks) =>
      tasks.map((task) => (task.id === taskId ? { ...task, done: !task.done } : task))
    );
  }

  removeTask(taskId: string): void {
    this.tasks.update((tasks) => tasks.filter((task) => task.id !== taskId));
  }

  async installApp(): Promise<void> {
    if (!this.deferredInstallPrompt) {
      return;
    }

    await this.deferredInstallPrompt.prompt();
    await this.deferredInstallPrompt.userChoice;
    this.deferredInstallPrompt = null;
    this.canInstall.set(false);
  }

  private loadTasks(): BoardTask[] {
    const fallbackTasks: BoardTask[] = [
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

    try {
      const storedTasks = localStorage.getItem(STORAGE_KEY);
      return storedTasks ? (JSON.parse(storedTasks) as BoardTask[]) : fallbackTasks;
    } catch {
      return fallbackTasks;
    }
  }
}
