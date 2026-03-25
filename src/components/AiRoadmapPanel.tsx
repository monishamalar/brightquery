import { useState } from "react";
import { X, Send, Sparkles, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { supabase } from "@/integrations/supabase/client";
import type { Gig } from "@/types/gig";
import ReactMarkdown from "react-markdown";

interface AiRoadmapPanelProps {
  gig: Gig;
  onClose: () => void;
}

const AiRoadmapPanel = ({ gig, onClose }: AiRoadmapPanelProps) => {
  const [messages, setMessages] = useState<{ role: "user" | "assistant"; content: string }[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);

  const generateRoadmap = async () => {
    setLoading(true);
    const systemContext = `Generate a step-by-step project roadmap for: "${gig.title}". Description: ${gig.description}. Budget: $${gig.budget}. Category: ${gig.category}.`;
    const userMsg = { role: "user" as const, content: systemContext };
    setMessages([userMsg]);

    try {
      const { data, error } = await supabase.functions.invoke("chat", {
        body: { messages: [userMsg], systemPrompt: "You are a project roadmap expert. Generate clear, actionable step-by-step roadmaps for freelance gigs. Use markdown formatting with numbered steps, timelines, and deliverables." },
      });

      if (error) throw error;
      const reply = data?.choices?.[0]?.message?.content || data?.content || "Failed to generate roadmap.";
      setMessages((prev) => [...prev, { role: "assistant", content: reply }]);
    } catch (e: any) {
      setMessages((prev) => [...prev, { role: "assistant", content: `⚠️ Error: ${e.message}` }]);
    } finally {
      setLoading(false);
    }
  };

  const askQuestion = async () => {
    if (!input.trim() || loading) return;
    const userMsg = { role: "user" as const, content: input };
    const updatedMessages = [...messages, userMsg];
    setMessages(updatedMessages);
    setInput("");
    setLoading(true);

    try {
      const { data, error } = await supabase.functions.invoke("chat", {
        body: { messages: updatedMessages, systemPrompt: `You are a project roadmap expert helping with the gig: "${gig.title}". Answer questions clearly and concisely.` },
      });

      if (error) throw error;
      const reply = data?.choices?.[0]?.message?.content || data?.content || "No response.";
      setMessages((prev) => [...prev, { role: "assistant", content: reply }]);
    } catch (e: any) {
      setMessages((prev) => [...prev, { role: "assistant", content: `⚠️ Error: ${e.message}` }]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed right-0 top-0 h-full w-96 bg-card border-l border-border shadow-xl flex flex-col z-50">
      <div className="flex items-center justify-between p-4 border-b border-border">
        <div className="flex items-center gap-2">
          <Sparkles className="h-5 w-5 text-accent" />
          <h2 className="font-bold text-foreground">AI Roadmap</h2>
        </div>
        <button onClick={onClose} className="text-muted-foreground hover:text-foreground">
          <X className="h-5 w-5" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages.length === 0 && (
          <div className="text-center py-8">
            <Sparkles className="h-10 w-10 text-accent mx-auto mb-3" />
            <p className="text-muted-foreground text-sm mb-4">Generate an AI-powered roadmap for this gig</p>
            <Button variant="accent" onClick={generateRoadmap} disabled={loading}>
              {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : "Generate Roadmap"}
            </Button>
          </div>
        )}
        {messages.filter(m => m.role === "assistant").map((msg, i) => (
          <div key={i} className="prose prose-sm max-w-none text-foreground">
            <ReactMarkdown>{msg.content}</ReactMarkdown>
          </div>
        ))}
        {loading && messages.length > 0 && (
          <div className="flex items-center gap-2 text-muted-foreground">
            <Loader2 className="h-4 w-4 animate-spin" />
            <span className="text-sm">Generating...</span>
          </div>
        )}
      </div>

      <div className="p-4 border-t border-border">
        <div className="flex gap-2">
          <Input
            placeholder="Ask doubt..."
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && askQuestion()}
          />
          <Button size="icon" variant="accent" onClick={askQuestion} disabled={loading}>
            <Send className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </div>
  );
};

export default AiRoadmapPanel;
