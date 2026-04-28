import assert from "node:assert/strict";
import test from "node:test";

import {
  addTask,
  fallbackTasks,
  filterTasks,
  getTaskStats,
  readStoredTasks,
  removeTask,
  toggleTask,
  type BoardTask
} from "./task-board";

const sampleTasks: BoardTask[] = [
  {
    id: "one",
    title: "Ship build",
    note: "Production bundle",
    priority: "high",
    done: false
  },
  {
    id: "two",
    title: "Write docs",
    note: "",
    priority: "normal",
    done: true
  }
];

test("addTask trims text and prepends a new open task", () => {
  const tasks = addTask(sampleTasks, {
    title: "  Run unit tests  ",
    note: "  Cover board logic  ",
    priority: "low"
  }, "three");

  assert.equal(tasks[0].id, "three");
  assert.equal(tasks[0].title, "Run unit tests");
  assert.equal(tasks[0].note, "Cover board logic");
  assert.equal(tasks[0].priority, "low");
  assert.equal(tasks[0].done, false);
  assert.equal(tasks.length, 3);
});

test("toggleTask flips only the requested task", () => {
  const tasks = toggleTask(sampleTasks, "one");

  assert.equal(tasks[0].done, true);
  assert.equal(tasks[1].done, true);
});

test("removeTask removes the matching task", () => {
  const tasks = removeTask(sampleTasks, "two");

  assert.deepEqual(tasks.map((task) => task.id), ["one"]);
});

test("filterTasks returns the requested board view", () => {
  assert.deepEqual(filterTasks(sampleTasks, "open").map((task) => task.id), ["one"]);
  assert.deepEqual(filterTasks(sampleTasks, "done").map((task) => task.id), ["two"]);
  assert.deepEqual(filterTasks(sampleTasks, "all").map((task) => task.id), ["one", "two"]);
});

test("getTaskStats summarizes total, open, and done work", () => {
  assert.deepEqual(getTaskStats(sampleTasks), {
    done: 1,
    open: 1,
    total: 2
  });
});

test("readStoredTasks falls back for empty or invalid storage", () => {
  assert.deepEqual(readStoredTasks(null), fallbackTasks);
  assert.deepEqual(readStoredTasks("not json"), fallbackTasks);
  assert.deepEqual(readStoredTasks(JSON.stringify([{ id: "bad" }])), fallbackTasks);
});

test("readStoredTasks accepts valid stored tasks", () => {
  assert.deepEqual(readStoredTasks(JSON.stringify(sampleTasks)), sampleTasks);
});
