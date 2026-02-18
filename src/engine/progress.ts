export interface TaskProgress {
  task_id: string;
  status: "processing" | "completed" | "partial_failed" | "failed";
  progress: {
    total: number;
    completed: number;
    failed: number;
    cached: number;
  };
  current_batch?: number;
  total_batches?: number;
  message?: string;
}

export class ProgressTracker {
  private tasks: Map<string, TaskProgress> = new Map();
  private ttl: number = 3600000; // 1 hour

  create(taskId: string, total: number, totalBatches: number): TaskProgress {
    const progress: TaskProgress = {
      task_id: taskId,
      status: "processing",
      progress: {
        total,
        completed: 0,
        failed: 0,
        cached: 0
      },
      total_batches: totalBatches,
      current_batch: 0
    };

    this.tasks.set(taskId, progress);

    setTimeout(() => {
      this.tasks.delete(taskId);
    }, this.ttl);

    return progress;
  }

  update(
    taskId: string,
    batchIndex: number,
    status: "completed" | "failed",
    cachedCount: number = 0
  ): void {
    const task = this.tasks.get(taskId);
    if (!task) return;

    task.current_batch = batchIndex + 1;

    if (status === "completed") {
      task.progress.completed++;
    } else {
      task.progress.failed++;
    }

    task.progress.cached = cachedCount;

    const allDone = task.progress.completed + task.progress.failed >= task.progress.total - task.progress.cached;

    if (allDone) {
      task.status = task.progress.failed === 0
        ? "completed"
        : task.progress.failed === task.progress.total
          ? "failed"
          : "partial_failed";
    }
  }

  get(taskId: string): TaskProgress | undefined {
    return this.tasks.get(taskId);
  }

  complete(taskId: string, finalStatus: "completed" | "partial_failed" | "failed"): void {
    const task = this.tasks.get(taskId);
    if (task) {
      task.status = finalStatus;
    }
  }
}
