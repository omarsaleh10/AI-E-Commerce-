import { TrailBlazes } from "@/components/trail-blazes";

export default function AdminLoading() {
  return (
    <div className="flex min-h-[50vh] flex-col items-center justify-center gap-4">
      <TrailBlazes size="lg" />
      <p className="eyebrow text-muted-foreground">Loading catalogue</p>
    </div>
  );
}
