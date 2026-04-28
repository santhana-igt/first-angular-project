import { CommonModule } from "@angular/common";
import { Component, computed, effect, inject, signal } from "@angular/core";
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from "@angular/forms";
import { SwUpdate, VersionReadyEvent } from "@angular/service-worker";
import { filter as rxFilter } from "rxjs";

import {
  addTask as addBoardTask,
  type BoardFilter,
  type BoardTask,
  filterTasks,
  getTaskStats,
  readStoredTasks,
  removeTask as removeBoardTask,
  type TaskPriority,
  toggleTask as toggleBoardTask
} from "./task-board";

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

  readonly filteredTasks = computed(() => filterTasks(this.tasks(), this.filter()));

  readonly stats = computed(() => getTaskStats(this.tasks()));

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
    this.tasks.update((tasks) => addBoardTask(tasks, value, crypto.randomUUID()));
    this.taskForm.reset({ title: "", note: "", priority: "normal" });
  }

  setFilter(filterValue: BoardFilter): void {
    this.filter.set(filterValue);
  }

  toggleTask(taskId: string): void {
    this.tasks.update((tasks) => toggleBoardTask(tasks, taskId));
  }

  removeTask(taskId: string): void {
    this.tasks.update((tasks) => removeBoardTask(tasks, taskId));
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
    try {
      return readStoredTasks(localStorage.getItem(STORAGE_KEY));
    } catch {
      return readStoredTasks(null);
    }
  }
}
