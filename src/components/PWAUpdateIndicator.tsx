import { RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";

interface PWAUpdateIndicatorProps {
  visible: boolean;
  onUpdate: () => void;
}

const PWAUpdateIndicator = ({ visible, onUpdate }: PWAUpdateIndicatorProps) => {
  if (!visible) return null;

  return (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger asChild>
          <Button
            variant="ghost"
            size="icon"
            onClick={onUpdate}
            className="h-8 w-8 relative"
          >
            <RefreshCw className="w-4 h-4 animate-spin" style={{ animationDuration: "3s" }} />
            <span className="absolute -top-0.5 -right-0.5 h-2.5 w-2.5 rounded-full bg-primary animate-pulse" />
          </Button>
        </TooltipTrigger>
        <TooltipContent>
          <p>Nova versão disponível! Clique para atualizar.</p>
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
};

export default PWAUpdateIndicator;
