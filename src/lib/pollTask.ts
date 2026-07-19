// 客户端轮询任务进度，直到完成。onProgress 每步回调 0-100。
export async function pollTask(taskId: string, onProgress: (p: number) => void): Promise<any> {
  while (true) {
    const res = await fetch(`/api/tasks/${taskId}`);
    const { task } = await res.json();
    onProgress(task.progress);
    if (task.status !== "running") return task;
    await new Promise((r) => setTimeout(r, 500));
  }
}

// 调用 project 动作端点
export async function projectAction(projectId: string, action: string, payload?: any) {
  const res = await fetch(`/api/projects/${projectId}/action`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ action, payload }),
  });
  return res.json();
}
