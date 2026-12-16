import { QueryClient } from "@tanstack/react-query";
import { createRouter, rootRouteId } from "@tanstack/react-router";
import { describe, expect, it } from "vitest";

import { routeTree } from "@/routeTree.gen";
import { FICHAS } from "@/routes/clases-avanzadas";

describe("Clases avanzadas · niveles", () => {
  it("lists La fuerza de las piezas as Nivel 1, above Peones bajo presión as Nivel 2", () => {
    expect(FICHAS[0]?.title).toBe("Nivel 1 · La fuerza de las piezas");
    expect(FICHAS[0]?.to).toBe("/fuerza-de-las-piezas");
    expect(FICHAS[1]?.title).toBe("Nivel 2 · Peones bajo presión");
    expect(FICHAS[1]?.to).toBe("/peones-bajo-presion");
  });

  it("lists Alteración del equilibrio as Nivel 3 with its own page", () => {
    expect(FICHAS[2]?.title).toBe("Nivel 3 · Alteración del equilibrio");
    expect(FICHAS[2]?.to).toBe("/alteracion-del-equilibrio");
    const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });
    expect(router.matchRoutes("/alteracion-del-equilibrio").at(-1)?.routeId).not.toBe(rootRouteId);
  });

  it("has its own page at /fuerza-de-las-piezas", () => {
    const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });
    expect(router.matchRoutes("/fuerza-de-las-piezas").at(-1)?.routeId).not.toBe(rootRouteId);
  });
});

describe("Clases iniciación · niveles", () => {
  it("lists El tablero y los peones as Nivel 1 with its own page", async () => {
    const { FICHAS: INICIACION } = await import("@/routes/clases-iniciacion");
    expect(INICIACION[0]?.title).toBe("Nivel 1 · El tablero y los peones");
    expect(INICIACION[0]?.to).toBe("/el-tablero-y-los-peones");
    const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });
    expect(router.matchRoutes("/clases-iniciacion").at(-1)?.routeId).not.toBe(rootRouteId);
    expect(router.matchRoutes("/el-tablero-y-los-peones").at(-1)?.routeId).not.toBe(rootRouteId);
  });

  it("lists El rey y la dama as Nivel 2, below Nivel 1, with its own page", async () => {
    const { FICHAS: INICIACION } = await import("@/routes/clases-iniciacion");
    expect(INICIACION[1]?.title).toBe("Nivel 2 · El rey y la dama");
    expect(INICIACION[1]?.to).toBe("/el-rey-y-la-dama");
    const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });
    expect(router.matchRoutes("/el-rey-y-la-dama").at(-1)?.routeId).not.toBe(rootRouteId);
  });
});
