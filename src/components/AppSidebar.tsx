import { useState } from "react";
import { Story } from "@/hooks/useStories";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Badge } from "@/components/ui/badge";
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarFooter,
  useSidebar,
} from "@/components/ui/sidebar";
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
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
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
  FileSearch,
  Network,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { StoryContextSection, StoryContextData } from "@/components/StoryContextSection";
import { SettingsPanel } from "@/components/SettingsPanel";
import { TypingSpeed, DisplayMode } from "@/hooks/useSettings";

interface AppSidebarProps {
  stories: Story[];
  currentStory: Story | null;
  storyContext: StoryContextData;
  loadingStories: boolean;
  onCreateStory: () => void;
  onLoadStory: (story: Story) => void;
  onDeleteStory: (id: string) => void;
  onEditStory: (story: Story) => void;
  onContextChange: (context: StoryContextData) => void;
  onAbsorbLore: () => void;
  onReviseChapter: () => void;
  onOpenTimeline: () => void;
  onOpenCharacterProfiles: () => void;
  onOpenRelationshipGraph: () => void;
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

export function AppSidebar({
  stories,
  currentStory,
  storyContext,
  loadingStories,
  onCreateStory,
  onLoadStory,
  onDeleteStory,
  onEditStory,
  onContextChange,
  onAbsorbLore,
  onReviseChapter,
  onOpenTimeline,
  onOpenCharacterProfiles,
  onOpenRelationshipGraph,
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
}: AppSidebarProps) {
  const { user, signOut } = useAuth();
  const { state } = useSidebar();
  const collapsed = state === "collapsed";

  return (
    <Sidebar className="border-r border-border bg-sidebar">
      <SidebarHeader className="p-4 border-b border-sidebar-border">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary/20 to-accent/20 flex items-center justify-center border border-primary/20">
            <BookOpen className="w-5 h-5 text-primary" />
          </div>
          {!collapsed && (
            <div className="flex-1 min-w-0">
              <h2 className="font-serif font-semibold text-sidebar-foreground truncate">
                Light Novel Studio
              </h2>
              <p className="text-xs text-muted-foreground truncate">
                {user?.email}
              </p>
            </div>
          )}
        </div>
      </SidebarHeader>

      <SidebarContent className="px-2">
        {/* Settings */}
        {!collapsed && (
          <SidebarGroup>
            <Popover>
              <PopoverTrigger asChild>
                <Button variant="ghost" className="w-full justify-start gap-2 text-sm">
                  <Sliders className="w-4 h-4" />
                  Configurações
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-80" side="right" align="start">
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
              </PopoverContent>
            </Popover>
          </SidebarGroup>
        )}

        {/* Absorb Lore Button */}
        {currentStory && !collapsed && (
          <SidebarGroup className="space-y-2">
            <Button
              variant="outline"
              className="w-full justify-start gap-2 text-sm border-primary/30 hover:bg-primary/10"
              onClick={onAbsorbLore}
            >
              <BookOpen className="w-4 h-4 text-primary" />
              Absorver Lore
            </Button>
            <Button
              variant="outline"
              className="w-full justify-start gap-2 text-sm border-accent/30 hover:bg-accent/10"
              onClick={onReviseChapter}
            >
              <Wand2 className="w-4 h-4 text-accent" />
              Revisar Capítulo
            </Button>
            <Button
              variant="outline"
              className="w-full justify-start gap-2 text-sm border-blue-400/30 hover:bg-blue-400/10"
              onClick={onOpenTimeline}
            >
              <Clock className="w-4 h-4 text-blue-400" />
              Linha do Tempo
            </Button>
            <Button
              variant="outline"
              className="w-full justify-start gap-2 text-sm border-purple-400/30 hover:bg-purple-400/10"
              onClick={onOpenCharacterProfiles}
            >
              <Users className="w-4 h-4 text-purple-400" />
              Perfis de Personagens
            </Button>
            <Button
              variant="outline"
              className="w-full justify-start gap-2 text-sm border-pink-400/30 hover:bg-pink-400/10"
              onClick={onOpenRelationshipGraph}
            >
              <Network className="w-4 h-4 text-pink-400" />
              Mapa de Relacionamentos
            </Button>
            <Button
              variant="outline"
              className="w-full justify-start gap-2 text-sm border-emerald-400/30 hover:bg-emerald-400/10"
              onClick={onOpenPipelineAnalysis}
            >
              <FileSearch className="w-4 h-4 text-emerald-400" />
              Analisar Texto
            </Button>
            {onOpenWorldDirector && (
              <Button
                variant="outline"
                className="w-full justify-start gap-2 text-sm border-amber-400/30 hover:bg-amber-400/10"
                onClick={onOpenWorldDirector}
              >
                <Wand2 className="w-4 h-4 text-amber-400" />
                Diretor de Mundo
              </Button>
            )}
          </SidebarGroup>
        )}

        {/* Current Story Context */}
        {currentStory && !collapsed && (
          <SidebarGroup>
            <SidebarGroupLabel className="text-xs font-medium text-muted-foreground uppercase tracking-wider flex items-center justify-between">
              <span>Contexto da História</span>
              <Button
                variant="ghost"
                size="icon"
                className="h-6 w-6"
                onClick={() => onEditStory(currentStory)}
              >
                <Settings className="w-3 h-3" />
              </Button>
            </SidebarGroupLabel>
            <SidebarGroupContent>
              {/* Tags */}
              {currentStory.tags && currentStory.tags.length > 0 && (
                <div className="mb-3 px-2">
                  <div className="flex flex-wrap gap-1">
                    {currentStory.tags.map((tag, i) => (
                      <Badge
                        key={i}
                        variant="secondary"
                        className="text-[10px] bg-primary/20 text-primary"
                      >
                        {tag}
                      </Badge>
                    ))}
                  </div>
                </div>
              )}

              {/* Summary */}
              {currentStory.summary && (
                <div className="mb-3 px-2">
                  <p className="text-xs text-muted-foreground/80 italic line-clamp-3">
                    {currentStory.summary}
                  </p>
                </div>
              )}

              {/* Expandable Context Sections */}
              <StoryContextSection
                context={storyContext}
                onChange={onContextChange}
                collapsed={collapsed}
              />
            </SidebarGroupContent>
          </SidebarGroup>
        )}

        {/* Stories List */}
        <SidebarGroup>
          <SidebarGroupLabel className="text-xs font-medium text-muted-foreground uppercase tracking-wider flex items-center justify-between">
            <span>{collapsed ? "" : "Suas Histórias"}</span>
            <Button
              variant="ghost"
              size="icon"
              className="h-6 w-6"
              onClick={onCreateStory}
            >
              <Plus className="w-4 h-4" />
            </Button>
          </SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {loadingStories ? (
                <div className="flex items-center justify-center py-4">
                  <Loader2 className="w-5 h-5 animate-spin text-muted-foreground" />
                </div>
              ) : stories.length === 0 ? (
                <p className="text-xs text-muted-foreground/60 px-2 py-2">
                  {collapsed ? "" : "Nenhuma história ainda"}
                </p>
              ) : (
                stories.map((story) => (
                  <SidebarMenuItem key={story.id}>
                    <SidebarMenuButton
                      onClick={() => onLoadStory(story)}
                      className={cn(
                        "group",
                        currentStory?.id === story.id && "bg-sidebar-accent"
                      )}
                    >
                      <FileText className="w-4 h-4 flex-shrink-0" />
                      {!collapsed && (
                        <>
                          <div className="flex-1 min-w-0">
                            <p className="text-sm truncate">{story.title}</p>
                            <div className="flex items-center gap-1">
                              <p className="text-xs text-muted-foreground">
                                {format(new Date(story.updated_at), "d MMM", { locale: ptBR })}
                              </p>
                              {story.tags && story.tags.length > 0 && (
                                <span className="text-xs text-muted-foreground/50">
                                  • {story.tags.length} tags
                                </span>
                              )}
                            </div>
                          </div>
                          <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100">
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-6 w-6"
                              onClick={(e) => {
                                e.stopPropagation();
                                onEditStory(story);
                              }}
                            >
                              <Settings className="w-3 h-3" />
                            </Button>
                            <AlertDialog>
                              <AlertDialogTrigger asChild>
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  className="h-6 w-6"
                                  onClick={(e) => e.stopPropagation()}
                                >
                                  <Trash2 className="w-3 h-3 text-destructive" />
                                </Button>
                              </AlertDialogTrigger>
                              <AlertDialogContent className="bg-card border-border">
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
                          </div>
                        </>
                      )}
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                ))
              )}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      <SidebarFooter className="p-2 border-t border-sidebar-border">
        <Button
          variant="ghost"
          className="w-full justify-start text-muted-foreground hover:text-foreground"
          onClick={signOut}
        >
          <LogOut className="w-4 h-4 mr-2" />
          {!collapsed && "Sair"}
        </Button>
      </SidebarFooter>
    </Sidebar>
  );
}
