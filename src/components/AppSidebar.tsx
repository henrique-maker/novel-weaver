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
  BookOpen,
  Plus,
  User,
  MapPin,
  FileText,
  Trash2,
  LogOut,
  Loader2,
  Settings,
  Tag,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";

interface AppSidebarProps {
  stories: Story[];
  currentStory: Story | null;
  characters: string[];
  scenarios: string[];
  loadingStories: boolean;
  onCreateStory: () => void;
  onLoadStory: (story: Story) => void;
  onDeleteStory: (id: string) => void;
  onEditStory: (story: Story) => void;
}

export function AppSidebar({
  stories,
  currentStory,
  characters,
  scenarios,
  loadingStories,
  onCreateStory,
  onLoadStory,
  onDeleteStory,
  onEditStory,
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

              {/* Characters */}
              <div className="mb-4">
                <div className="flex items-center gap-2 px-2 py-1.5 text-sm text-sidebar-foreground">
                  <User className="w-4 h-4 text-primary" />
                  <span className="font-medium">Personagens</span>
                  <span className="ml-auto text-xs text-muted-foreground">
                    {characters.length}
                  </span>
                </div>
                <ScrollArea className="h-24">
                  {characters.length > 0 ? (
                    <div className="space-y-1 px-2">
                      {characters.map((char, i) => (
                        <div
                          key={i}
                          className="text-xs py-1 px-2 rounded bg-muted/50 text-muted-foreground"
                        >
                          {char}
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-xs text-muted-foreground/60 px-2">
                      Nenhum personagem detectado ainda
                    </p>
                  )}
                </ScrollArea>
              </div>

              {/* Scenarios */}
              <div>
                <div className="flex items-center gap-2 px-2 py-1.5 text-sm text-sidebar-foreground">
                  <MapPin className="w-4 h-4 text-accent" />
                  <span className="font-medium">Cenários</span>
                  <span className="ml-auto text-xs text-muted-foreground">
                    {scenarios.length}
                  </span>
                </div>
                <ScrollArea className="h-24">
                  {scenarios.length > 0 ? (
                    <div className="space-y-1 px-2">
                      {scenarios.map((scenario, i) => (
                        <div
                          key={i}
                          className="text-xs py-1 px-2 rounded bg-muted/50 text-muted-foreground"
                        >
                          {scenario}
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-xs text-muted-foreground/60 px-2">
                      Nenhum cenário detectado ainda
                    </p>
                  )}
                </ScrollArea>
              </div>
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
