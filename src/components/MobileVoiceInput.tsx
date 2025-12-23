import { forwardRef, useState, useCallback, useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Mic, MicOff, Send, Loader2 } from "lucide-react";
import { useSpeechToText } from "@/hooks/useSpeechToText";
import { cn } from "@/lib/utils";

interface MobileVoiceInputProps {
  onSend: (message: string) => void;
  isLoading?: boolean;
  placeholder?: string;
}

export const MobileVoiceInput = forwardRef<HTMLTextAreaElement, MobileVoiceInputProps>(
  ({ onSend, isLoading, placeholder }, ref) => {
    const [value, setValue] = useState("");
    const textareaRef = useRef<HTMLTextAreaElement>(null);
    
    const handleResult = useCallback((transcript: string) => {
      setValue((prev) => prev + transcript + " ");
    }, []);

    const { isListening, isSupported, toggleListening } = useSpeechToText({
      onResult: handleResult,
    });

    const handleSend = () => {
      if (value.trim() && !isLoading) {
        onSend(value.trim());
        setValue("");
      }
    };

    const handleKeyDown = (e: React.KeyboardEvent) => {
      if (e.key === "Enter" && !e.shiftKey) {
        e.preventDefault();
        handleSend();
      }
    };

    // Auto-resize textarea
    useEffect(() => {
      const textarea = textareaRef.current;
      if (textarea) {
        textarea.style.height = "auto";
        const newHeight = Math.min(textarea.scrollHeight, 120);
        textarea.style.height = `${newHeight}px`;
      }
    }, [value]);

    return (
      <div className="flex items-end gap-2 w-full">
        <div className="flex-1 relative">
          <Textarea
            ref={(el) => {
              (textareaRef as React.MutableRefObject<HTMLTextAreaElement | null>).current = el;
              if (typeof ref === "function") ref(el);
              else if (ref) ref.current = el;
            }}
            value={value}
            onChange={(e) => setValue(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={isListening ? "Ouvindo..." : placeholder}
            disabled={isLoading}
            className={cn(
              "min-h-[52px] max-h-[120px] resize-none bg-secondary/50 border-border rounded-2xl",
              "text-base py-3.5 px-4 pr-12 leading-relaxed",
              "focus:ring-2 focus:ring-primary/50 focus:border-primary",
              "placeholder:text-muted-foreground/60",
              isListening && "border-primary ring-2 ring-primary/30"
            )}
            rows={1}
          />
          {isSupported && (
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={toggleListening}
              disabled={isLoading}
              className={cn(
                "absolute right-1.5 bottom-1.5 h-10 w-10 rounded-xl transition-all duration-200",
                isListening && "bg-primary text-primary-foreground shadow-lg"
              )}
            >
              {isListening ? (
                <MicOff className="w-5 h-5" />
              ) : (
                <Mic className="w-5 h-5" />
              )}
            </Button>
          )}
        </div>
        <Button
          onClick={handleSend}
          disabled={!value.trim() || isLoading}
          size="icon"
          className={cn(
            "h-[52px] w-[52px] rounded-2xl shrink-0 transition-all duration-200",
            "shadow-md hover:shadow-lg active:scale-95"
          )}
        >
          {isLoading ? (
            <Loader2 className="w-5 h-5 animate-spin" />
          ) : (
            <Send className="w-5 h-5" />
          )}
        </Button>
      </div>
    );
  }
);

MobileVoiceInput.displayName = "MobileVoiceInput";
