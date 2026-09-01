import { TrailBlazes } from "@/components/trail-blazes";

export default function Loading() {
  return (
    <div className="flex min-h-[50vh] flex-col items-center justify-center gap-4">
      <TrailBlazes size="lg" />
      <p className="eyebrow text-muted-foreground">On the trail</p>
    </div>
  );
}
