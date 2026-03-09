import { ArrowLeft, Share, Plus, MoreVertical, Download, Check, Smartphone, Apple, Chrome, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useNavigate } from "react-router-dom";
import { useEffect, useState } from "react";
import { useRegisterSW } from "virtual:pwa-register/react";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

const Install = () => {
  const navigate = useNavigate();
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isInstalled, setIsInstalled] = useState(false);
  const [isIOS, setIsIOS] = useState(false);
  const [isAndroid, setIsAndroid] = useState(false);
  const [isUpdating, setIsUpdating] = useState(false);

  const isLocalhost =
    typeof window !== "undefined" &&
    (window.location.hostname === "localhost" || window.location.hostname === "127.0.0.1");

  const {
    needRefresh: [needRefresh],
    updateServiceWorker,
  } = useRegisterSW({
    immediate: !isLocalhost,
  });

  useEffect(() => {
    // Detect platform
    const userAgent = navigator.userAgent.toLowerCase();
    setIsIOS(/iphone|ipad|ipod/.test(userAgent));
    setIsAndroid(/android/.test(userAgent));

    // Check if already installed
    if (window.matchMedia('(display-mode: standalone)').matches) {
      setIsInstalled(true);
    }

    // Listen for install prompt
    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    };
  }, []);

  const handleInstallClick = async () => {
    if (!deferredPrompt) return;

    await deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;

    if (outcome === 'accepted') {
      setIsInstalled(true);
    }
    setDeferredPrompt(null);
  };

  const handleUpdateClick = async () => {
    setIsUpdating(true);
    try {
      await updateServiceWorker(true);
    } catch (e) {
      // Fallback: just reload
      window.location.reload();
    }
  };

  return (
    <div className="min-h-[100dvh] bg-background text-foreground">
      {/* Header */}
      <header className="sticky top-0 z-50 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 border-b border-border">
        <div className="container flex h-14 items-center px-4">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => navigate("/")}
            className="mr-2"
          >
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <h1 className="text-lg font-semibold">Instalar App</h1>
        </div>
      </header>

      <main className="container px-4 py-6 max-w-2xl mx-auto space-y-6">
        {/* Status Card */}
        {isInstalled ? (
          <Card className="border-green-500/50 bg-green-500/10">
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-green-500">
                <Check className="h-5 w-5" />
                App Instalado!
              </CardTitle>
              <CardDescription>
                O Light Novel Studio já está instalado no seu dispositivo.
              </CardDescription>
            </CardHeader>
          </Card>
        ) : (
          <Card className="border-primary/50 bg-primary/5">
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2">
                <Smartphone className="h-5 w-5 text-primary" />
                Instale o App
              </CardTitle>
              <CardDescription>
                Adicione o Light Novel Studio à sua tela inicial para uma experiência 
                completa em tela cheia, acesso offline e carregamento mais rápido.
              </CardDescription>
            </CardHeader>
            {deferredPrompt && (
              <CardContent>
                <Button onClick={handleInstallClick} className="w-full gap-2">
                  <Download className="h-4 w-4" />
                  Instalar Agora
                </Button>
              </CardContent>
            )}
          </Card>
        )}

        {/* Update Available Card */}
        {(needRefresh || isInstalled) && (
          <Card className={needRefresh ? "border-green-500/50 bg-green-500/10" : "border-border"}>
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-base">
                <RefreshCw className={`h-5 w-5 ${needRefresh ? "text-green-500" : "text-muted-foreground"}`} />
                {needRefresh ? "Atualização Disponível!" : "Verificar Atualizações"}
              </CardTitle>
              <CardDescription>
                {needRefresh
                  ? "Uma nova versão do Light Novel Studio está disponível."
                  : "Clique para verificar se há atualizações disponíveis."}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Button
                onClick={handleUpdateClick}
                disabled={isUpdating}
                variant={needRefresh ? "default" : "outline"}
                className="w-full gap-2"
              >
                <RefreshCw className={`h-4 w-4 ${isUpdating ? "animate-spin" : ""}`} />
                {isUpdating ? "Atualizando..." : needRefresh ? "Atualizar Agora" : "Verificar Atualizações"}
              </Button>
            </CardContent>
          </Card>
        )}

        {/* Instructions Tabs */}
        <Tabs defaultValue={isIOS ? "ios" : isAndroid ? "android" : "ios"} className="w-full">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="ios" className="gap-2">
              <Apple className="h-4 w-4" />
              iOS (Safari)
            </TabsTrigger>
            <TabsTrigger value="android" className="gap-2">
              <Chrome className="h-4 w-4" />
              Android
            </TabsTrigger>
          </TabsList>

          {/* iOS Instructions */}
          <TabsContent value="ios" className="space-y-4 mt-4">
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-base">Como instalar no iPhone/iPad</CardTitle>
                <CardDescription>
                  Use o Safari para seguir estas instruções
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                {/* Step 1 */}
                <div className="flex gap-4">
                  <div className="flex-shrink-0 w-8 h-8 rounded-full bg-primary text-primary-foreground flex items-center justify-center font-bold text-sm">
                    1
                  </div>
                  <div className="flex-1 space-y-2">
                    <p className="font-medium">Toque no botão Compartilhar</p>
                    <p className="text-sm text-muted-foreground">
                      Na barra inferior do Safari, toque no ícone de compartilhar
                    </p>
                    <div className="bg-muted/50 rounded-lg p-4 flex items-center justify-center">
                      <div className="flex flex-col items-center gap-1">
                        <Share className="h-8 w-8 text-primary" />
                        <span className="text-xs text-muted-foreground">Compartilhar</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Step 2 */}
                <div className="flex gap-4">
                  <div className="flex-shrink-0 w-8 h-8 rounded-full bg-primary text-primary-foreground flex items-center justify-center font-bold text-sm">
                    2
                  </div>
                  <div className="flex-1 space-y-2">
                    <p className="font-medium">Selecione "Adicionar à Tela de Início"</p>
                    <p className="text-sm text-muted-foreground">
                      Role para baixo no menu e toque nessa opção
                    </p>
                    <div className="bg-muted/50 rounded-lg p-4">
                      <div className="flex items-center gap-3 bg-background rounded-lg px-3 py-2">
                        <Plus className="h-5 w-5 text-primary" />
                        <span className="text-sm">Adicionar à Tela de Início</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Step 3 */}
                <div className="flex gap-4">
                  <div className="flex-shrink-0 w-8 h-8 rounded-full bg-primary text-primary-foreground flex items-center justify-center font-bold text-sm">
                    3
                  </div>
                  <div className="flex-1 space-y-2">
                    <p className="font-medium">Confirme a instalação</p>
                    <p className="text-sm text-muted-foreground">
                      Toque em "Adicionar" no canto superior direito
                    </p>
                    <div className="bg-muted/50 rounded-lg p-4">
                      <div className="flex items-center justify-between">
                        <span className="text-sm text-muted-foreground">Cancelar</span>
                        <span className="text-sm font-medium text-primary">Adicionar</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Result */}
                <div className="flex gap-4">
                  <div className="flex-shrink-0 w-8 h-8 rounded-full bg-green-500 text-white flex items-center justify-center">
                    <Check className="h-4 w-4" />
                  </div>
                  <div className="flex-1 space-y-2">
                    <p className="font-medium text-green-500">Pronto!</p>
                    <p className="text-sm text-muted-foreground">
                      O ícone do Light Novel Studio aparecerá na sua tela inicial
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Android Instructions */}
          <TabsContent value="android" className="space-y-4 mt-4">
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-base">Como instalar no Android</CardTitle>
                <CardDescription>
                  Use o Chrome ou outro navegador compatível
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                {/* Native Install Banner */}
                {deferredPrompt && (
                  <div className="bg-primary/10 border border-primary/20 rounded-lg p-4 space-y-3">
                    <p className="text-sm font-medium">
                      Instalação rápida disponível!
                    </p>
                    <Button onClick={handleInstallClick} size="sm" className="w-full gap-2">
                      <Download className="h-4 w-4" />
                      Instalar Agora
                    </Button>
                  </div>
                )}

                {/* Step 1 */}
                <div className="flex gap-4">
                  <div className="flex-shrink-0 w-8 h-8 rounded-full bg-primary text-primary-foreground flex items-center justify-center font-bold text-sm">
                    1
                  </div>
                  <div className="flex-1 space-y-2">
                    <p className="font-medium">Abra o menu do navegador</p>
                    <p className="text-sm text-muted-foreground">
                      Toque nos três pontos no canto superior direito
                    </p>
                    <div className="bg-muted/50 rounded-lg p-4 flex items-center justify-center">
                      <div className="flex flex-col items-center gap-1">
                        <MoreVertical className="h-8 w-8 text-primary" />
                        <span className="text-xs text-muted-foreground">Menu</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Step 2 */}
                <div className="flex gap-4">
                  <div className="flex-shrink-0 w-8 h-8 rounded-full bg-primary text-primary-foreground flex items-center justify-center font-bold text-sm">
                    2
                  </div>
                  <div className="flex-1 space-y-2">
                    <p className="font-medium">Selecione "Instalar app" ou "Adicionar à tela inicial"</p>
                    <p className="text-sm text-muted-foreground">
                      A opção pode variar dependendo do navegador
                    </p>
                    <div className="bg-muted/50 rounded-lg p-4">
                      <div className="flex items-center gap-3 bg-background rounded-lg px-3 py-2">
                        <Download className="h-5 w-5 text-primary" />
                        <span className="text-sm">Instalar app</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Step 3 */}
                <div className="flex gap-4">
                  <div className="flex-shrink-0 w-8 h-8 rounded-full bg-primary text-primary-foreground flex items-center justify-center font-bold text-sm">
                    3
                  </div>
                  <div className="flex-1 space-y-2">
                    <p className="font-medium">Confirme a instalação</p>
                    <p className="text-sm text-muted-foreground">
                      Toque em "Instalar" na janela de confirmação
                    </p>
                    <div className="bg-muted/50 rounded-lg p-4">
                      <div className="flex items-center justify-end gap-4">
                        <span className="text-sm text-muted-foreground">Cancelar</span>
                        <span className="text-sm font-medium text-primary">Instalar</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Result */}
                <div className="flex gap-4">
                  <div className="flex-shrink-0 w-8 h-8 rounded-full bg-green-500 text-white flex items-center justify-center">
                    <Check className="h-4 w-4" />
                  </div>
                  <div className="flex-1 space-y-2">
                    <p className="font-medium text-green-500">Pronto!</p>
                    <p className="text-sm text-muted-foreground">
                      O app será instalado e aparecerá junto com seus outros aplicativos
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>

        {/* Benefits */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base">Benefícios do App</CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="space-y-3">
              <li className="flex items-start gap-3">
                <Check className="h-5 w-5 text-green-500 flex-shrink-0 mt-0.5" />
                <span className="text-sm">Experiência em tela cheia sem barra do navegador</span>
              </li>
              <li className="flex items-start gap-3">
                <Check className="h-5 w-5 text-green-500 flex-shrink-0 mt-0.5" />
                <span className="text-sm">Carregamento mais rápido com cache otimizado</span>
              </li>
              <li className="flex items-start gap-3">
                <Check className="h-5 w-5 text-green-500 flex-shrink-0 mt-0.5" />
                <span className="text-sm">Acesso direto pela tela inicial</span>
              </li>
              <li className="flex items-start gap-3">
                <Check className="h-5 w-5 text-green-500 flex-shrink-0 mt-0.5" />
                <span className="text-sm">Funciona offline para leitura</span>
              </li>
            </ul>
          </CardContent>
        </Card>
      </main>
    </div>
  );
};

export default Install;
