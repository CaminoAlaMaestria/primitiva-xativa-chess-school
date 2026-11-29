import { createFileRoute } from '@tanstack/react-router';
import { useState, type ReactNode } from 'react';
import { BookOpen, Clapperboard, Cpu, Crown, Dumbbell } from 'lucide-react';
import { BackToPanel } from '@/components/aula/Section';
import { Button } from '@/components/ui/button';
import { PgnStudyViewer } from '@/components/karpov/PgnStudyViewer';
import { StudyExerciseBoard } from '@/components/karpov/StudyExercise';
import { ABIERTA_EXERCISES, ABIERTA_FAMOUS, ABIERTA_STUDY } from '@/data/abierta';
import video19 from '@/assets/espanola-abierta-19.mp4.asset.json';
import video20 from '@/assets/espanola-abierta-20.mp4.asset.json';
import video21 from '@/assets/espanola-abierta-21.mp4.asset.json';

export const Route = createFileRoute('/espanola-abierta')({
  head: () => ({ meta: [
    { title: 'Variante Abierta de la Española · Aula de Ajedrez' },
    { name: 'description', content: 'Estudio de la Variante Abierta con tres vídeos de Ajedrez Hispano, variantes comentadas y seis ejercicios interactivos.' },
    { property: 'og:title', content: 'Variante Abierta · Aula de Ajedrez' },
    { property: 'og:description', content: 'Vídeos, tablero de estudio y seis ejercicios de la Apertura Española con material disponible sin conexión.' },
    { property: 'og:type', content: 'article' },
    { name: 'twitter:card', content: 'summary' },
  ] }),
  component: AbiertaPage,
});

const VIDEOS = [video19, video20, video21];
function StudySection({ number, title, children }: { number: number; title: string; children: ReactNode }) {
  return <section className="border-b border-border pb-8">
    <header className="aula-bar mb-6 flex items-center gap-3 rounded-md px-5 py-4">
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary font-display font-bold text-primary-foreground">{number}</span>
      <h2 className="font-display text-xl font-bold text-primary">{title}</h2>
    </header>
    {children}
  </section>;
}

function AbiertaPage() {
  const [video, setVideo] = useState(0);
  const [exercise, setExercise] = useState(0);
  const [famous, setFamous] = useState(0);
  const current = ABIERTA_EXERCISES[exercise];
  const famousGame = ABIERTA_FAMOUS[famous];
  return <main className="theme-projector min-h-screen bg-background text-foreground">
    <header className="border-b-2 border-primary/60 bg-card px-4 py-10 text-center">
      <BackToPanel />
      <p className="mt-4 font-display text-sm text-primary">Apertura Española · 5…Cxe4</p>
      <h1 className="mt-3 font-display text-4xl font-black text-primary sm:text-6xl">Variante Abierta</h1>
      <p className="mx-auto mt-4 max-w-3xl text-lg leading-relaxed">1.e4 e5 2.Cf3 Cc6 3.Ab5 a6 4.Aa4 Cf6 5.0-0 Cxe4</p>
    </header>
    <div className="mx-auto max-w-6xl space-y-8 px-4 py-8">
      <div className="grid grid-cols-3 gap-3 border-b border-border pb-6 text-center">
        {[['3', 'Vídeos'], ['6', 'Ejercicios'], ['5…Cxe4', 'Jugada clave']].map(([value, label]) => <div key={label}><p className="font-display text-2xl font-bold text-primary">{value}</p><p className="mt-1 text-sm">{label}</p></div>)}
      </div>
      <div className="flex items-center gap-3"><BookOpen className="shrink-0 text-primary" /><p className="text-lg leading-relaxed">Las negras capturan el peón central y las blancas buscan actividad con d4 y presión sobre la columna e.</p></div>
      <StudySection number={1} title="Vídeos de Ajedrez Hispano">
        <div className="mb-5 flex flex-wrap gap-2" aria-label="Capítulos">
          {VIDEOS.map((v, i) => <Button key={v.asset_id} variant={video === i ? 'default' : 'outline'} aria-pressed={video === i} onClick={() => setVideo(i)}><Clapperboard />Capítulo {19 + i}</Button>)}
        </div>
        <video key={video} controls preload="auto" className="mx-auto aspect-video w-full max-w-4xl rounded-lg bg-wood" src={VIDEOS[video]?.url} aria-label={`Española Abierta — capítulo ${19 + video}`} />
      </StudySection>
      <StudySection number={2} title="Tablero de análisis con variantes">
        <div className="mb-4 flex items-center gap-2 text-primary"><Cpu /><span className="text-lg">Estudio completo</span></div>
        <PgnStudyViewer game={ABIERTA_STUDY} studyId="abierta-study" />
      </StudySection>
      <StudySection number={3} title="Ejercicios del estudio">
        <div className="mb-6 flex flex-wrap gap-2" aria-label="Ejercicios">
          {ABIERTA_EXERCISES.map((ex, i) => <Button key={ex.id} variant={exercise === i ? 'default' : 'outline'} aria-pressed={exercise === i} onClick={() => setExercise(i)}><Dumbbell />Ejercicio {ex.id}</Button>)}
        </div>
        {current && <StudyExerciseBoard key={current.id} exercise={current} />}
      </StudySection>
      <StudySection number={4} title="Partidas famosas · Victorias de las blancas">
        <div className="mb-5 flex flex-wrap gap-2" aria-label="Partidas famosas">
          {ABIERTA_FAMOUS.map((entry, i) => <Button key={entry.title} variant={famous === i ? 'default' : 'outline'} aria-pressed={famous === i} onClick={() => setFamous(i)}><Crown />{entry.title}</Button>)}
        </div>
        {famousGame && <>
          <h3 className="font-display text-xl font-bold text-primary">{famousGame.title}</h3>
          <p className="mb-5 mt-2 text-lg">{famousGame.detail}</p>
          <PgnStudyViewer key={famous} game={famousGame.game} intro={famousGame.intro} studyId={`abierta-famous-${famous}`} />
        </>}
      </StudySection>
    </div>
  </main>;
}