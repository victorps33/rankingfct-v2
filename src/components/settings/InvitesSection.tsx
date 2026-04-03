import { useState } from 'react';
import { motion } from 'framer-motion';
import { Link2, Copy, Trash2, Share2, Plus, ExternalLink } from 'lucide-react';
import { useCompetitionInvites } from '@/hooks/useCompetitionInvites';
import { useCompetition } from '@/contexts/CompetitionContext';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from '@/components/ui/dialog';
import { toast } from 'sonner';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';

export function InvitesSection() {
  const { currentCompetition } = useCompetition();
  const { invites, loading, createInvite, deleteInvite, getInviteUrl, getWhatsAppShareUrl } = useCompetitionInvites();
  
  const [dialogOpen, setDialogOpen] = useState(false);
  const [maxUses, setMaxUses] = useState<number | undefined>(undefined);
  const [expiresInDays, setExpiresInDays] = useState<number | undefined>(undefined);
  const [submitting, setSubmitting] = useState(false);

  const handleCreateInvite = async () => {
    setSubmitting(true);
    const invite = await createInvite(maxUses, expiresInDays);
    if (invite) {
      setDialogOpen(false);
      setMaxUses(undefined);
      setExpiresInDays(undefined);
    }
    setSubmitting(false);
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    toast.success('Link copiado!');
  };

  const openWhatsApp = (token: string) => {
    if (!currentCompetition) return;
    window.open(getWhatsAppShareUrl(token, currentCompetition.name), '_blank');
  };

  if (!currentCompetition) return null;

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.15 }}
    >
      <Card className="bg-card rounded-2xl shadow-card">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Link2 className="h-5 w-5" />
            Convites
          </CardTitle>
          <CardDescription>
            Gere links para convidar pessoas para a competição
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Create Invite Button */}
          <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
            <DialogTrigger asChild>
              <Button className="w-full gap-2">
                <Plus className="h-4 w-4" />
                Gerar Link de Convite
              </Button>
            </DialogTrigger>
            <DialogContent className="bg-card rounded-2xl shadow-card">
              <DialogHeader>
                <DialogTitle>Novo Convite</DialogTitle>
              </DialogHeader>

              <div className="space-y-4 py-4">
                <div className="space-y-2">
                  <Label htmlFor="max-uses">Número máximo de usos (opcional)</Label>
                  <Input
                    id="max-uses"
                    type="number"
                    min="1"
                    placeholder="Ilimitado"
                    value={maxUses || ''}
                    onChange={e => setMaxUses(e.target.value ? parseInt(e.target.value) : undefined)}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="expires">Expira em (dias, opcional)</Label>
                  <Input
                    id="expires"
                    type="number"
                    min="1"
                    placeholder="Nunca expira"
                    value={expiresInDays || ''}
                    onChange={e => setExpiresInDays(e.target.value ? parseInt(e.target.value) : undefined)}
                  />
                </div>
              </div>

              <DialogFooter>
                <Button variant="ghost" onClick={() => setDialogOpen(false)}>
                  Cancelar
                </Button>
                <Button
                  onClick={handleCreateInvite}
                  disabled={submitting}
                  className=""
                >
                  Criar Convite
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>

          {/* Invites List */}
          {invites.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-4">
              Nenhum convite ativo
            </p>
          ) : (
            <div className="space-y-3">
              {invites.map(invite => {
                const inviteUrl = getInviteUrl(invite.token);
                const isExpired = invite.expires_at && new Date(invite.expires_at) < new Date();
                const isMaxedOut = invite.max_uses && invite.uses >= invite.max_uses;
                const isInvalid = isExpired || isMaxedOut;

                return (
                  <div
                    key={invite.id}
                    className={`p-3 rounded-lg bg-secondary/50 space-y-2 ${isInvalid ? 'opacity-50' : ''}`}
                  >
                    <div className="flex items-center gap-2">
                      <Input
                        value={inviteUrl}
                        readOnly
                        className="flex-1 text-xs font-mono"
                      />
                      <Button
                        variant="outline"
                        size="icon"
                        onClick={() => copyToClipboard(inviteUrl)}
                        disabled={isInvalid}
                      >
                        <Copy className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="outline"
                        size="icon"
                        onClick={() => openWhatsApp(invite.token)}
                        disabled={isInvalid}
                        className="text-green-500 hover:text-green-400"
                      >
                        <Share2 className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => deleteInvite(invite.id)}
                        className="text-muted-foreground hover:text-destructive"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>

                    <div className="flex items-center gap-4 text-xs text-muted-foreground">
                      <span>Usos: {invite.uses}{invite.max_uses ? `/${invite.max_uses}` : ''}</span>
                      {invite.expires_at && (
                        <span>
                          {isExpired ? 'Expirado' : `Expira: ${format(new Date(invite.expires_at), 'dd/MM/yyyy', { locale: ptBR })}`}
                        </span>
                      )}
                      <span>
                        Criado: {format(new Date(invite.created_at), 'dd/MM/yyyy', { locale: ptBR })}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>
    </motion.div>
  );
}
