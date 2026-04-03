import { motion } from 'framer-motion';
import { Users, Crown, Shield, User, Trash2 } from 'lucide-react';
import { useCompetitionMembers, MemberRole } from '@/hooks/useCompetitionMembers';
import { useAuth } from '@/contexts/AuthContext';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';
import { Skeleton } from '@/components/ui/skeleton';

const roleIcons: Record<MemberRole, React.ReactNode> = {
  owner: <Crown className="h-4 w-4 text-gold" />,
  admin: <Shield className="h-4 w-4 text-primary" />,
  member: <User className="h-4 w-4 text-muted-foreground" />,
};

const roleLabels: Record<MemberRole, string> = {
  owner: 'Dono',
  admin: 'Admin',
  member: 'Membro',
};

export function MembersSection() {
  const { user } = useAuth();
  const { members, loading, isAdmin, isOwner, updateMemberRole, removeMember } = useCompetitionMembers();

  if (loading) {
    return (
      <Card className="bg-card rounded-2xl shadow-card">
        <CardHeader>
          <Skeleton className="h-6 w-32" />
          <Skeleton className="h-4 w-48" />
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {[1, 2, 3].map(i => (
              <Skeleton key={i} className="h-16 w-full" />
            ))}
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.2 }}
    >
      <Card className="bg-card rounded-2xl shadow-card">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Users className="h-5 w-5" />
            Membros
          </CardTitle>
          <CardDescription>
            {members.length} membro(s) na competição
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {members.map(member => {
              const isCurrentUser = member.user_id === user?.id;
              const canEdit = isOwner && !isCurrentUser && member.role !== 'owner';
              const canRemove = isAdmin && !isCurrentUser && member.role !== 'owner';

              return (
                <div
                  key={member.id}
                  className="flex items-center justify-between p-3 rounded-lg bg-secondary/50"
                >
                  <div className="flex items-center gap-3">
                    <div className="h-10 w-10 rounded-full bg-muted flex items-center justify-center">
                      {roleIcons[member.role]}
                    </div>
                    <div>
                      <p className="font-medium">
                        {member.profile?.display_name || member.profile?.email || 'Usuário'}
                        {isCurrentUser && <span className="text-xs text-muted-foreground ml-2">(você)</span>}
                      </p>
                      <p className="text-sm text-muted-foreground">
                        {member.profile?.email}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    {canEdit ? (
                      <Select
                        value={member.role}
                        onValueChange={(value: MemberRole) => updateMemberRole(member.id, value)}
                      >
                        <SelectTrigger className="w-28">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="admin">Admin</SelectItem>
                          <SelectItem value="member">Membro</SelectItem>
                        </SelectContent>
                      </Select>
                    ) : (
                      <span className="flex items-center gap-1 text-sm px-3 py-1 rounded-md bg-muted">
                        {roleIcons[member.role]}
                        {roleLabels[member.role]}
                      </span>
                    )}

                    {canRemove && (
                      <AlertDialog>
                        <AlertDialogTrigger asChild>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="text-muted-foreground hover:text-destructive"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </AlertDialogTrigger>
                        <AlertDialogContent className="bg-card rounded-2xl shadow-card">
                          <AlertDialogHeader>
                            <AlertDialogTitle>Remover membro?</AlertDialogTitle>
                            <AlertDialogDescription>
                              {member.profile?.display_name || 'Este membro'} será removido da competição.
                            </AlertDialogDescription>
                          </AlertDialogHeader>
                          <AlertDialogFooter>
                            <AlertDialogCancel>Cancelar</AlertDialogCancel>
                            <AlertDialogAction
                              onClick={() => removeMember(member.id)}
                              className="bg-destructive text-destructive-foreground"
                            >
                              Remover
                            </AlertDialogAction>
                          </AlertDialogFooter>
                        </AlertDialogContent>
                      </AlertDialog>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}
