import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { assertCanMutate, AuthorizationError } from "@/lib/rbac";

const createTaskSchema = z.object({
  title: z.string().min(2).max(200),
  parentId: z.string().optional().nullable(),
  dueDate: z.string().optional().nullable(),
});

const toggleTaskSchema = z.object({
  taskId: z.string().min(1),
  isCompleted: z.boolean(),
});

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getCurrentUser();
    assertCanMutate(user);

    const { id } = await params;
    const project = await prisma.project.findUnique({ where: { id } });
    if (!project) {
      return NextResponse.json({ error: "Project not found." }, { status: 404 });
    }
    if (project.status === "CLOSED") {
      return NextResponse.json({ error: "Cannot add tasks to a closed project." }, { status: 400 });
    }

    const body = await req.json();
    const parsed = createTaskSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid task payload." }, { status: 400 });
    }

    const task = await prisma.projectTask.create({
      data: {
        projectId: project.id,
        title: parsed.data.title,
        parentId: parsed.data.parentId || null,
        assigneeId: user.id,
        dueDate: parsed.data.dueDate ? new Date(parsed.data.dueDate) : null,
      },
    });

    return NextResponse.json({ task }, { status: 201 });
  } catch (err) {
    if (err instanceof AuthorizationError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "Failed to create task." }, { status: 500 });
  }
}

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getCurrentUser();
    assertCanMutate(user);

    const { id } = await params;
    const body = await req.json();
    const parsed = toggleTaskSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid task toggle payload." }, { status: 400 });
    }

    const task = await prisma.projectTask.updateMany({
      where: { id: parsed.data.taskId, projectId: id },
      data: { isCompleted: parsed.data.isCompleted },
    });

    return NextResponse.json({ updated: task.count });
  } catch (err) {
    if (err instanceof AuthorizationError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "Failed to update task." }, { status: 500 });
  }
}
