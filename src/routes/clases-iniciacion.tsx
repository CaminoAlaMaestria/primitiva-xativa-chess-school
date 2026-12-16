import { createFileRoute } from "@tanstack/react-router";
import { Sprout } from "lucide-react";
import { SectionPage, type Ficha } from "@/components/aula/Section";

export const FICHAS: Ficha[] = [
  { title: "Nivel 1 · El tablero y los peones", subtitle: "Diagramas B1–B11: casillas, centro, posición inicial y peones", to: "/el-tablero-y-los-peones" },
  { title: "Nivel 2 · El rey y la dama", subtitle: "Diagramas B12–B23: el rey, la dama, el jaque y el mate de rey y dama", to: "/el-rey-y-la-dama" },
];

export const Route = createFileRoute("/clases-iniciacion")({
  head: () => ({
    meta: [
      { title: "Clases iniciación · Aula de Ajedrez" },
      { name: "description", content: "Niveles de iniciación al ajedrez con tablero, ejercicios y análisis." },
      { property: "og:title", content: "Clases iniciación · Aula de Ajedrez" },
      { property: "og:description", content: "Niveles interactivos para empezar a jugar al ajedrez." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: () => (
    <SectionPage
      kicker="Ventana 4"
      title="Clases iniciación"
      intro="Niveles básicos que iremos ampliando poco a poco."
      icon={<Sprout className="h-12 w-12" />}
      fichas={FICHAS}
    />
  ),
});
