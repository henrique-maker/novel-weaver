import { forwardRef, useState, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Mic, MicOff, Send } from "lucide-react";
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

    return (
      <div className="flex items-end gap-2">
        <div className="flex-1 relative">
          <Textarea
            ref={ref}
            value={value}
            onChange={(e) => setValue(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={isListening ? "Ouvindo..." : placeholder}
            disabled={isLoading}
            className={cn(
              "min-h-[48px] max-h-32 resize-none pr-12 bg-secondary/50 border-border rounded-2xl",
              isListening && "border-primary animate-pulse"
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
                "absolute right-1 bottom-1 h-9 w-9 rounded-xl transition-colors",
                isListening && "bg-primary text-primary-foreground"
              )}
            >
              {isListening ? (
                <MicOff className="w-4 h-4" />
              ) : (
                <Mic className="w-4 h-4" />
              )}
            </Button>
          )}
        </div>
        <Button
          onClick={handleSend}
          disabled={!value.trim() || isLoading}
          size="icon"
          className="h-12 w-12 rounded-2xl shrink-0"
        >
          <Send className="w-5 h-5" />
        </Button>
      </div>
    );
  }
);

MobileVoiceInput.displayName = "MobileVoiceInput";
