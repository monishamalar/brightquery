import { useEffect, useRef, useState } from "react";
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

type ChatMessage = {
  role: "user" | "assistant";
  content: string;
};

const MAX_REQUEST_MESSAGES = 20;

const getReply = (data: unknown): string => {
  if (!data || typeof data !== "object") return "";

  const response = data as {
    error?: string;
    content?: string;
    choices?: Array<{ message?: { content?: string } }>;
  };

  if (response.error) throw new Error(response.error);

  return response.choices?.[0]?.message?.content || response.content || "";
};

const AiRoadmapPanel = ({ gig, onClose }: AiRoadmapPanelProps) => {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [requestMessages, setRequestMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  const projectContext = {
    title: gig.title,
    description: gig.description,
    budget: gig.budget,
    category: gig.category,
  };

  const generateRoadmap = async () => {
    setLoading(true);
    const systemContext = `Generate a step-by-step project roadmap for: "${gig.title}". Description: ${gig.description}. Budget: $${gig.budget}. Category: ${gig.category}.`;
    const userMsg: ChatMessage = { role: "user", content: systemContext };
    setRequestMessages([userMsg]);
    setMessages([]);

    try {
      const { data, error } = await supabase.functions.invoke("chat", {
        body: {
          messages: [userMsg],
          projectContext,
          requestType: "roadmap",
        },
      });

      if (error) throw error;
      const reply = getReply(data);
      if (!reply) throw new Error("The AI returned an empty response.");

      const assistantMsg: ChatMessage = { role: "assistant", content: reply };
      setMessages([assistantMsg]);
      setRequestMessages([userMsg, assistantMsg]);
    } catch (error) {
      const message = error instanceof Error ? error.message : "Unable to generate a roadmap.";
      setMessages([{ role: "assistant", content: `⚠️ Error: ${message}` }]);
      setRequestMessages([]);
    } finally {
      setLoading(false);
    }
  };

  const askQuestion = async () => {
    if (!input.trim() || loading) return;
    const userMsg: ChatMessage = { role: "user", content: input.trim() };
    const updatedRequestMessages = [
      ...requestMessages,
      userMsg,
    ].slice(-MAX_REQUEST_MESSAGES);
    setMessages((prev) => [...prev, userMsg]);
    setRequestMessages(updatedRequestMessages);
    setInput("");
    setLoading(true);

    try {
      const { data, error } = await supabase.functions.invoke("chat", {
        body: {
          messages: updatedRequestMessages,
          projectContext,
          requestType: "chat",
        },
      });

      if (error) throw error;
      const reply = getReply(data);
      if (!reply) throw new Error("The AI returned an empty response.");

      const assistantMsg: ChatMessage = { role: "assistant", content: reply };
      setMessages((prev) => [...prev, assistantMsg]);
      setRequestMessages((prev) =>
        [...prev, assistantMsg].slice(-MAX_REQUEST_MESSAGES),
      );
    } catch (error) {
      const message = error instanceof Error ? error.message : "Unable to get a response.";
      setMessages((prev) => [...prev, { role: "assistant", content: `⚠️ Error: ${message}` }]);
      setRequestMessages((prev) => prev.slice(0, -1));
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
        {messages.map((msg, i) => (
          <div
            key={i}
            className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}
          >
            <div
              className={
                msg.role === "user"
                  ? "max-w-[85%] rounded-2xl rounded-br-md bg-primary px-4 py-2 text-primary-foreground"
                  : "max-w-[90%] rounded-2xl rounded-bl-md bg-muted px-4 py-3 text-foreground"
              }
            >
              {msg.role === "assistant" ? (
                <div className="prose prose-sm max-w-none text-foreground">
                  <ReactMarkdown>{msg.content}</ReactMarkdown>
                </div>
              ) : (
                <p className="whitespace-pre-wrap text-sm">{msg.content}</p>
              )}
            </div>
          </div>
        ))}
        {loading && messages.length > 0 && (
          <div className="flex items-center gap-2 text-muted-foreground">
            <Loader2 className="h-4 w-4 animate-spin" />
            <span className="text-sm">Generating...</span>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      <div className="p-4 border-t border-border">
        <div className="flex gap-2">
          <Input
            placeholder="Ask about this gig..."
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
