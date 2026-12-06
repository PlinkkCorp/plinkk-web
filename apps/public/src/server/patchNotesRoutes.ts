import type { FastifyInstance } from "fastify";
import { prisma } from "@plinkk/prisma";

export function patchNotesRoutes(fastify: FastifyInstance) {
  // API endpoint for patch notes (JSON)
  fastify.get("/api/patch-notes", async (request, reply) => {
    const patchNotes = await prisma.patchNote.findMany({
      where: { isPublished: true },
      select: {
        id: true,
        title: true,
        version: true,
        content: true,
        publishedAt: true,
        createdBy: {
          select: {
            id: true,
            name: true,
            image: true,
          },
        },
      },
      orderBy: { publishedAt: "desc" },
    });

    return reply.send(patchNotes);
  });

  // API endpoint for specific patch note (JSON)
  fastify.get("/api/patch-notes/:version", async (request, reply) => {
    const { version } = request.params as { version: string };

    const patchNote = await prisma.patchNote.findUnique({
      where: { version },
      select: {
        id: true,
        title: true,
        version: true,
        content: true,
        publishedAt: true,
        createdBy: {
          select: {
            id: true,
            name: true,
            image: true,
          },
        },
      },
    });

    if (!patchNote) {
      return reply.code(404).send({ error: "Patch note not found" });
    }

    return reply.send(patchNote);
  });
}
