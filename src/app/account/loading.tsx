import { TrailBlazes } from "@/components/trail-blazes";

export default function AccountLoading() {
  return (
    <div className="flex min-h-[40vh] flex-col items-center justify-center gap-4">
      <TrailBlazes />
      <p className="eyebrow text-muted-foreground">Your account</p>
    </div>
  );
}
