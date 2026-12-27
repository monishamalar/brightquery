import { useState } from "react";
import { Sparkles, GraduationCap } from "lucide-react";
import { Button } from "@/components/ui/button";
import GigCard from "@/components/GigCard";
import PostGigDialog from "@/components/PostGigDialog";
import AiRoadmapPanel from "@/components/AiRoadmapPanel";
import type { Gig } from "@/types/gig";

const Index = () => {
  const [gigs, setGigs] = useState<Gig[]>([
    {
      id: "1",
      name: "John",
      title: "Logo Design for a Cricket Club",
      description: "I want a good and professional logo for a team",
      budget: 20,
      category: "design",
    },
    {
      id: "2",
      name: "Sarah",
      title: "React Native Developer for Campus Delivery App",
      description: "We need a student to help build a mobile app for late-night snack deliveries between dorms. Must know how to use Expo and integrate Google Maps API. Experience with real-time database updates is a huge plus.",
      budget: 70,
      category: "Mobile Dev",
    },
    {
      id: "3",
      name: "Mike",
      title: "React Developer for Interactive Campus Map",
      description: "We need a student to build a custom map using React and Leaflet.js. The goal is to help freshmen find their classrooms and identify the best study spots on campus. Must handle state management for custom markers.",
      budget: 40,
      category: "web Dev",
    },
  ]);

  const [dialogOpen, setDialogOpen] = useState(false);
  const [selectedGig, setSelectedGig] = useState<Gig | null>(null);

  const addGig = (gigData: Omit<Gig, "id">) => {
    setGigs((prev) => [...prev, { ...gigData, id: crypto.randomUUID() }]);
  };

  const deleteGig = (id: string) => {
    setGigs((prev) => prev.filter((g) => g.id !== id));
  };

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b border-border bg-card px-6 py-4 flex items-center justify-between sticky top-0 z-40">
        <div className="flex items-center gap-2">
          <GraduationCap className="h-6 w-6 text-foreground" />
          <h1 className="text-xl font-bold text-foreground">CampusNexus</h1>
        </div>
        <Button variant="accent" onClick={() => setDialogOpen(true)}>
          <Sparkles className="h-4 w-4" />
          Post a Gig
        </Button>
      </header>

      <main className={`max-w-5xl mx-auto p-6 space-y-4 transition-all ${selectedGig ? "mr-96" : ""}`}>
        {gigs.map((gig) => (
          <GigCard key={gig.id} gig={gig} onDelete={deleteGig} onOpenRoadmap={setSelectedGig} />
        ))}
        {gigs.length === 0 && (
          <div className="text-center py-20 text-muted-foreground">
            <p>No gigs posted yet. Be the first!</p>
          </div>
        )}
      </main>

      <PostGigDialog open={dialogOpen} onOpenChange={setDialogOpen} onSubmit={addGig} />
      {selectedGig && (
        <AiRoadmapPanel
          key={selectedGig.id}
          gig={selectedGig}
          onClose={() => setSelectedGig(null)}
        />
      )}
    </div>
  );
};

export default Index;
