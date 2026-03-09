import { forwardRef } from "react";
import { useNavigate } from "react-router-dom";
import { Story } from "@/hooks/useStories";
import { useAuth } from "@/hooks/useAuth";
import { Button, ButtonProps } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Badge } from "@/components/ui/badge";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import {
  BookOpen,
  Plus,
  FileText,
  Trash2,
  LogOut,
  Loader2,
  Settings,
  Sliders,
  Wand2,
  Clock,
  Users,
  Menu,
  ChevronRight,
  Download,
  RefreshCw,
  FileSearch,
  Globe,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { SettingsPanel } from "@/components/SettingsPanel";
import { TypingSpeed, DisplayMode } from "@/hooks/useSettings";
import { StoryContextData } from "@/components/StoryContextSection";

// ForwardRef button to fix AlertDialog trigger ref warning
const DeleteTriggerButton = forwardRef<HTMLButtonElement, ButtonProps & { onClick?: (e: React.MouseEvent) => void }>(
  ({ onClick, ...props }, ref) => (
    <Button
      ref={ref}
      variant="ghost"
      size="icon"
      className="h-8 w-8 opacity-100"
      onClick={onClick}
      {...props}
    >
      <Trash2 className="w-4 h-4 text-destructive" />
    </Button>
  )
);
DeleteTriggerButton.displayName = "DeleteTriggerButton";

interface MobileDrawerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  stories: Story[];
  currentStory: Story | null;
  storyContext: StoryContextData;
  loadingStories: boolean;
  onCreateStory: () => void;
  onLoadStory: (story: Story) => void;
  onDeleteStory: (id: string) => void;
  onEditStory: (story: Story) => void;
  onAbsorbLore: () => void;
  onReviseChapter: () => void;
  onOpenTimeline: () => void;
  onOpenCharacterProfiles: () => void;
  onOpenPipelineAnalysis: () => void;
  onOpenWorldDirector?: () => void;
  // Settings
  typingSpeed: TypingSpeed;
  maxTokens: number;
  displayMode: DisplayMode;
  autoApprovePlan: boolean;
  tokensPerBlock: number;
  lyricism: number;
  pacing: number;
  onTypingSpeedChange: (speed: TypingSpeed) => void;
  onMaxTokensChange: (tokens: number) => void;
  onDisplayModeChange: (mode: DisplayMode) => void;
  onAutoApprovePlanChange: (auto: boolean) => void;
  onTokensPerBlockChange: (tokens: number) => void;
  onLyricismChange: (value: number) => void;
  onPacingChange: (value: number) => void;
}

export function MobileDrawer({
  open,
  onOpenChange,
  stories,
  currentStory,
  storyContext,
  loadingStories,
  onCreateStory,
  onLoadStory,
  onDeleteStory,
  onEditStory,
  onAbsorbLore,
  onReviseChapter,
  onOpenTimeline,
  onOpenCharacterProfiles,
  onOpenPipelineAnalysis,
  onOpenWorldDirector,
  typingSpeed,
  maxTokens,
  displayMode,
  autoApprovePlan,
  tokensPerBlock,
  lyricism,
  pacing,
  onTypingSpeedChange,
  onMaxTokensChange,
  onDisplayModeChange,
  onAutoApprovePlanChange,
  onTokensPerBlockChange,
  onLyricismChange,
  onPacingChange,
}: MobileDrawerProps) {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();

  const handleStoryClick = (story: Story) => {
    onLoadStory(story);
    onOpenChange(false);
  };

  const handleActionClick = (action: () => void) => {
    action();
    onOpenChange(false);
  };

  const handleInstallClick = () => {
    onOpenChange(false);
    navigate("/install");
  };

  const handleUpdateClick = () => {
    if ('serviceWorker' in navigator && navigator.serviceWorker.controller) {
      navigator.serviceWorker.controller.postMessage({ type: 'SKIP_WAITING' });
      window.location.reload();
    } else {
      window.location.reload();
    }
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="left"
        className={cn(
          "p-0 bg-background backdrop-blur-xl border-border",
          "w-[100vw] max-w-[100vw]", // Full width on mobile
          "h-[100dvh] max-h-[100dvh] overflow-hidden",
          "pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)]",
          "pl-[env(safe-area-inset-left)]",
          "data-[state=open]:animate-slide-in-left data-[state=closed]:animate-slide-out-left"
        )}
      >
        <div className="h-full flex flex-col">
          {/* Header */}
          <SheetHeader className="p-4 border-b border-border">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary/20 to-accent/20 flex items-center justify-center border border-primary/20">
                <BookOpen className="w-5 h-5 text-primary" />
              </div>
              <div className="flex-1 min-w-0">
                <SheetTitle className="font-serif font-semibold text-foreground text-left">
                  Light Novel Studio
                </SheetTitle>
                <p className="text-xs text-muted-foreground truncate text-left">
                  {user?.email}
                </p>
              </div>
            </div>
          </SheetHeader>

          {/* Body */}
          <ScrollArea className="flex-1">
            <div className="p-3 space-y-4">
              {/* Quick Actions */}
              {currentStory && (
                <div className="space-y-2">
                  <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider px-1">
                    Ações Rápidas
                  </p>
                  <div className="grid grid-cols-2 gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      className="justify-start gap-2 text-xs border-primary/30 hover:bg-primary/10 transition-all duration-200 active:scale-95"
                      onClick={() => handleActionClick(onAbsorbLore)}
                    >
                      <BookOpen className="w-3.5 h-3.5 text-primary" />
                      Absorver Lore
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      className="justify-start gap-2 text-xs border-accent/30 hover:bg-accent/10"
                      onClick={() => handleActionClick(onReviseChapter)}
                    >
                      <Wand2 className="w-3.5 h-3.5 text-accent" />
                      Revisar
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      className="justify-start gap-2 text-xs border-blue-400/30 hover:bg-blue-400/10"
                      onClick={() => handleActionClick(onOpenTimeline)}
                    >
                      <Clock className="w-3.5 h-3.5 text-blue-400" />
                      Timeline
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      className="justify-start gap-2 text-xs border-purple-400/30 hover:bg-purple-400/10"
                      onClick={() => handleActionClick(onOpenCharacterProfiles)}
                    >
                      <Users className="w-3.5 h-3.5 text-purple-400" />
                      Perfis
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      className="justify-start gap-2 text-xs border-emerald-400/30 hover:bg-emerald-400/10 col-span-2"
                      onClick={() => handleActionClick(onOpenPipelineAnalysis)}
                    >
                      <FileSearch className="w-3.5 h-3.5 text-emerald-400" />
                      Analisar Texto
                    </Button>
                    {onOpenWorldDirector && (
                      <Button
                        variant="outline"
                        size="sm"
                        className="justify-start gap-2 text-xs border-amber-400/30 hover:bg-amber-400/10 col-span-2"
                        onClick={() => handleActionClick(onOpenWorldDirector)}
                      >
                        <Globe className="w-3.5 h-3.5 text-amber-400" />
                        Diretor de Mundo
                      </Button>
                    )}
                  </div>
                </div>
              )}

              {/* Current Story Info */}
              {currentStory && (
                <div className="p-3 rounded-xl bg-secondary/30 border border-border">
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <p className="text-sm font-medium truncate flex-1">{currentStory.title}</p>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 shrink-0"
                      onClick={() => handleActionClick(() => onEditStory(currentStory))}
                    >
                      <Settings className="w-4 h-4" />
                    </Button>
                  </div>
                  {currentStory.tags && currentStory.tags.length > 0 && (
                    <div className="flex flex-wrap gap-1 mb-2">
                      {currentStory.tags.slice(0, 4).map((tag, i) => (
                        <Badge
                          key={i}
                          variant="secondary"
                          className="text-[10px] bg-primary/20 text-primary"
                        >
                          {tag}
                        </Badge>
                      ))}
                      {currentStory.tags.length > 4 && (
                        <Badge variant="secondary" className="text-[10px]">
                          +{currentStory.tags.length - 4}
                        </Badge>
                      )}
                    </div>
                  )}
                  {currentStory.summary && (
                    <p className="text-xs text-muted-foreground line-clamp-2">
                      {currentStory.summary}
                    </p>
                  )}
                </div>
              )}

              {/* Settings Accordion */}
              <Accordion type="single" collapsible className="w-full">
                <AccordionItem value="settings" className="border-border">
                  <AccordionTrigger className="py-2 px-1 text-sm hover:no-underline">
                    <div className="flex items-center gap-2">
                      <Sliders className="w-4 h-4" />
                      Configurações
                    </div>
                  </AccordionTrigger>
                  <AccordionContent className="pt-2">
                    <SettingsPanel
                      typingSpeed={typingSpeed}
                      maxTokens={maxTokens}
                      displayMode={displayMode}
                      autoApprovePlan={autoApprovePlan}
                      tokensPerBlock={tokensPerBlock}
                      lyricism={lyricism}
                      pacing={pacing}
                      onTypingSpeedChange={onTypingSpeedChange}
                      onMaxTokensChange={onMaxTokensChange}
                      onDisplayModeChange={onDisplayModeChange}
                      onAutoApprovePlanChange={onAutoApprovePlanChange}
                      onTokensPerBlockChange={onTokensPerBlockChange}
                      onLyricismChange={onLyricismChange}
                      onPacingChange={onPacingChange}
                    />
                  </AccordionContent>
                </AccordionItem>
              </Accordion>

              {/* Stories List */}
              <div className="space-y-2">
                <div className="flex items-center justify-between px-1">
                  <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
                    Suas Histórias
                  </p>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8"
                    onClick={() => handleActionClick(onCreateStory)}
                  >
                    <Plus className="w-4 h-4" />
                  </Button>
                </div>

                {loadingStories ? (
                  <div className="flex items-center justify-center py-8">
                    <Loader2 className="w-5 h-5 animate-spin text-muted-foreground" />
                  </div>
                ) : stories.length === 0 ? (
                  <p className="text-sm text-muted-foreground/60 px-1 py-4 text-center">
                    Nenhuma história ainda
                  </p>
                ) : (
                  <div className="space-y-1">
                    {stories.map((story, index) => (
                      <div
                        key={story.id}
                        className={cn(
                          "flex items-center gap-3 p-3 rounded-xl transition-all duration-200 cursor-pointer group touch-feedback",
                          currentStory?.id === story.id
                            ? "bg-primary/10 border border-primary/20"
                            : "hover:bg-secondary/50 active:bg-secondary/70"
                        )}
                        style={{ animationDelay: `${index * 0.05}s` }}
                        onClick={() => handleStoryClick(story)}
                      >
                        <FileText className="w-4 h-4 flex-shrink-0 text-muted-foreground transition-colors group-hover:text-primary" />
                        <div className="flex-1 min-w-0">
                          <p className="text-sm truncate">{story.title}</p>
                          <p className="text-xs text-muted-foreground">
                            {format(new Date(story.updated_at), "d MMM yyyy", { locale: ptBR })}
                          </p>
                        </div>
                        <div className="flex items-center gap-1">
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 opacity-100"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleActionClick(() => onEditStory(story));
                            }}
                          >
                            <Settings className="w-4 h-4" />
                          </Button>
                          <AlertDialog>
                            <AlertDialogTrigger asChild>
                              <DeleteTriggerButton onClick={(e) => e.stopPropagation()} />
                            </AlertDialogTrigger>
                            <AlertDialogContent className="bg-card border-border max-w-[90vw]">
                              <AlertDialogHeader>
                                <AlertDialogTitle className="font-serif">
                                  Excluir história?
                                </AlertDialogTitle>
                                <AlertDialogDescription>
                                  "{story.title}" será excluída permanentemente.
                                </AlertDialogDescription>
                              </AlertDialogHeader>
                              <AlertDialogFooter>
                                <AlertDialogCancel>Cancelar</AlertDialogCancel>
                                <AlertDialogAction
                                  onClick={() => onDeleteStory(story.id)}
                                  className="bg-destructive text-destructive-foreground"
                                >
                                  Excluir
                                </AlertDialogAction>
                              </AlertDialogFooter>
                            </AlertDialogContent>
                          </AlertDialog>
                          <ChevronRight className="w-4 h-4 text-muted-foreground" />
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="h-6" />
            </div>
          </ScrollArea>

          {/* Footer */}
          <div className="p-3 border-t border-border bg-background space-y-1">
            <div className="grid grid-cols-2 gap-2 mb-2">
              <Button
                variant="outline"
                size="sm"
                className="justify-start gap-2 text-xs"
                onClick={handleInstallClick}
              >
                <Download className="w-3.5 h-3.5 text-primary" />
                Instalar App
              </Button>
              <Button
                variant="outline"
                size="sm"
                className="justify-start gap-2 text-xs"
                onClick={handleUpdateClick}
              >
                <RefreshCw className="w-3.5 h-3.5 text-green-500" />
                Atualizar
              </Button>
            </div>
            <Button
              variant="ghost"
              className="w-full justify-start text-muted-foreground hover:text-foreground"
              onClick={() => {
                signOut();
                onOpenChange(false);
              }}
            >
              <LogOut className="w-4 h-4 mr-2" />
              Sair
            </Button>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
}

export function MobileMenuTrigger({ onClick }: { onClick: () => void }) {
  return (
    <Button
      variant="ghost"
      size="icon"
      onClick={onClick}
      className="h-8 w-8"
    >
      <Menu className="w-5 h-5" />
    </Button>
  );
}
