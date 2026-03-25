import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import type { Gig } from "@/types/gig";

interface PostGigDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit: (gig: Omit<Gig, "id">) => void;
}

const PostGigDialog = ({ open, onOpenChange, onSubmit }: PostGigDialogProps) => {
  const [name, setName] = useState("");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [budget, setBudget] = useState("");
  const [category, setCategory] = useState("");

  const handleSubmit = () => {
    if (!name || !title || !description || !budget || !category) return;
    onSubmit({ name, title, description, budget: Number(budget), category });
    setName("");
    setTitle("");
    setDescription("");
    setBudget("");
    setCategory("");
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="text-2xl font-bold">Create a New Gig</DialogTitle>
          <p className="text-muted-foreground text-sm">Tell us what you need.</p>
        </DialogHeader>
        <div className="space-y-4 mt-2">
          <div>
            <Label className="text-label uppercase text-xs font-bold tracking-wider">Your Name</Label>
            <Input placeholder="e.g. John Doe" value={name} onChange={(e) => setName(e.target.value)} />
          </div>
          <div>
            <Label className="text-label uppercase text-xs font-bold tracking-wider">Gig Title</Label>
            <Input placeholder="e.g. Logo for Cricket Club" value={title} onChange={(e) => setTitle(e.target.value)} />
          </div>
          <div>
            <Label className="text-label uppercase text-xs font-bold tracking-wider">Project Description</Label>
            <Textarea placeholder="Describe what needs to be done..." value={description} onChange={(e) => setDescription(e.target.value)} className="min-h-[100px]" />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label className="text-label uppercase text-xs font-bold tracking-wider">Budget ($)</Label>
              <Input type="number" placeholder="20" value={budget} onChange={(e) => setBudget(e.target.value)} />
            </div>
            <div>
              <Label className="text-label uppercase text-xs font-bold tracking-wider">Category</Label>
              <Input placeholder="e.g. Design" value={category} onChange={(e) => setCategory(e.target.value)} />
            </div>
          </div>
          <Button className="w-full" size="lg" onClick={handleSubmit}>
            Confirm & Post
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default PostGigDialog;
