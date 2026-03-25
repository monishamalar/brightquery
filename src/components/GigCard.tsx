import { Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { Gig } from "@/types/gig";

interface GigCardProps {
  gig: Gig;
  onDelete: (id: string) => void;
  onOpenRoadmap: (gig: Gig) => void;
}

const GigCard = ({ gig, onDelete, onOpenRoadmap }: GigCardProps) => {
  return (
    <div className="border border-border rounded-lg p-6 bg-card">
      <div className="flex items-start justify-between mb-3">
        <span className="inline-block bg-primary text-primary-foreground text-xs font-medium px-3 py-1 rounded-full">
          {gig.category}
        </span>
        <span className="text-success font-semibold">${gig.budget}</span>
      </div>
      <h3 className="text-lg font-bold text-foreground mb-2">{gig.title}</h3>
      <p className="text-muted-foreground text-sm mb-4">{gig.description}</p>
      <div className="flex items-center gap-3">
        <Button variant="accent" size="sm" onClick={() => onOpenRoadmap(gig)}>
          Open AI Roadmap
        </Button>
        <button
          onClick={() => onDelete(gig.id)}
          className="text-muted-foreground hover:text-destructive transition-colors"
        >
          <Trash2 className="h-5 w-5" />
        </button>
      </div>
    </div>
  );
};

export default GigCard;
