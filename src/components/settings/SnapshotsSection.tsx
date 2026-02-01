import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Camera, Calendar, TrendingUp, TrendingDown, Minus, RefreshCw } from 'lucide-react';
import { useRatingSnapshots, RatingSnapshot, SnapshotDate } from '@/hooks/useRatingSnapshots';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { format, parseISO } from 'date-fns';
import { ptBR } from 'date-fns/locale';

export function SnapshotsSection() {
  const { loading, takeSnapshot, getSnapshotDates, getRankingAtDate, compareRankings } = useRatingSnapshots();
  
  const [snapshotDates, setSnapshotDates] = useState<SnapshotDate[]>([]);
  const [selectedDate1, setSelectedDate1] = useState<string>('');
  const [selectedDate2, setSelectedDate2] = useState<string>('');
  const [comparisonData, setComparisonData] = useState<{
    date1Ranking: RatingSnapshot[];
    date2Ranking: RatingSnapshot[];
    changes: Array<{
      display_name: string;
      rating1: number;
      rating2: number;
      position1: number;
      position2: number;
      ratingDiff: number;
      positionDiff: number;
    }>;
  } | null>(null);
  const [loadingDates, setLoadingDates] = useState(true);
  const [loadingComparison, setLoadingComparison] = useState(false);

  const fetchDates = async () => {
    setLoadingDates(true);
    const dates = await getSnapshotDates();
    setSnapshotDates(dates);
    setLoadingDates(false);
  };

  useEffect(() => {
    fetchDates();
  }, []);

  const handleTakeSnapshot = async () => {
    const count = await takeSnapshot();
    if (count !== null) {
      await fetchDates();
    }
  };

  const handleCompare = async () => {
    if (!selectedDate1 || !selectedDate2) return;
    
    setLoadingComparison(true);
    const data = await compareRankings(selectedDate1, selectedDate2);
    setComparisonData(data);
    setLoadingComparison(false);
  };

  const formatDate = (dateStr: string) => {
    try {
      return format(parseISO(dateStr), "dd/MM/yyyy (EEEE)", { locale: ptBR });
    } catch {
      return dateStr;
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.15 }}
    >
      <Card className="glass">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Camera className="h-5 w-5" />
            Snapshots do Ranking
          </CardTitle>
          <CardDescription>
            Salve o estado atual do ranking para comparar depois
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Take Snapshot Button */}
          <Button
            onClick={handleTakeSnapshot}
            disabled={loading}
            className="w-full gap-2 glow-primary"
          >
            <Camera className="h-4 w-4" />
            {loading ? 'Salvando...' : 'Salvar Snapshot de Hoje'}
          </Button>

          {/* Available Snapshots */}
          <div className="flex items-center justify-between">
            <p className="text-sm text-muted-foreground">
              {snapshotDates.length} snapshot(s) salvos
            </p>
            <Button
              variant="ghost"
              size="sm"
              onClick={fetchDates}
              disabled={loadingDates}
            >
              <RefreshCw className={`h-4 w-4 ${loadingDates ? 'animate-spin' : ''}`} />
            </Button>
          </div>

          {snapshotDates.length > 0 && (
            <>
              {/* Date Selectors */}
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-xs text-muted-foreground">Data 1</label>
                  <Select value={selectedDate1} onValueChange={setSelectedDate1}>
                    <SelectTrigger>
                      <SelectValue placeholder="Selecione..." />
                    </SelectTrigger>
                    <SelectContent>
                      {snapshotDates.map(d => (
                        <SelectItem key={d.snapshot_date} value={d.snapshot_date}>
                          {formatDate(d.snapshot_date)}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-1">
                  <label className="text-xs text-muted-foreground">Data 2</label>
                  <Select value={selectedDate2} onValueChange={setSelectedDate2}>
                    <SelectTrigger>
                      <SelectValue placeholder="Selecione..." />
                    </SelectTrigger>
                    <SelectContent>
                      {snapshotDates.map(d => (
                        <SelectItem key={d.snapshot_date} value={d.snapshot_date}>
                          {formatDate(d.snapshot_date)}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <Button
                onClick={handleCompare}
                disabled={!selectedDate1 || !selectedDate2 || loadingComparison}
                variant="outline"
                className="w-full gap-2"
              >
                <Calendar className="h-4 w-4" />
                {loadingComparison ? 'Comparando...' : 'Comparar Rankings'}
              </Button>

              {/* Comparison Results */}
              {comparisonData && comparisonData.changes.length > 0 && (
                <div className="mt-4 space-y-2">
                  <h4 className="font-semibold text-sm">
                    Comparação: {formatDate(selectedDate1)} → {formatDate(selectedDate2)}
                  </h4>
                  
                  <div className="max-h-64 overflow-y-auto space-y-1">
                    {comparisonData.changes
                      .sort((a, b) => a.position2 - b.position2)
                      .map((change, idx) => (
                        <div
                          key={idx}
                          className="flex items-center justify-between p-2 rounded-lg bg-muted/30 text-sm"
                        >
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-xs text-muted-foreground w-4">
                              {change.position2}º
                            </span>
                            <span className="font-medium">{change.display_name}</span>
                          </div>
                          
                          <div className="flex items-center gap-3">
                            {/* Rating change */}
                            <div className="flex items-center gap-1">
                              <span className="text-muted-foreground">{change.rating1}</span>
                              <span>→</span>
                              <span className="font-semibold">{change.rating2}</span>
                              {change.ratingDiff !== 0 && (
                                <Badge
                                  variant={change.ratingDiff > 0 ? 'default' : 'destructive'}
                                  className="ml-1 text-xs"
                                >
                                  {change.ratingDiff > 0 ? '+' : ''}{change.ratingDiff}
                                </Badge>
                              )}
                            </div>
                            
                            {/* Position change */}
                            {change.positionDiff > 0 && (
                              <TrendingUp className="h-4 w-4 text-primary" />
                            )}
                            {change.positionDiff < 0 && (
                              <TrendingDown className="h-4 w-4 text-destructive" />
                            )}
                            {change.positionDiff === 0 && (
                              <Minus className="h-4 w-4 text-muted-foreground" />
                            )}
                          </div>
                        </div>
                      ))}
                  </div>
                </div>
              )}

              {comparisonData && comparisonData.changes.length === 0 && (
                <p className="text-sm text-muted-foreground text-center py-4">
                  Nenhum dado encontrado para as datas selecionadas.
                </p>
              )}
            </>
          )}

          {snapshotDates.length === 0 && !loadingDates && (
            <p className="text-sm text-muted-foreground text-center py-4">
              Nenhum snapshot salvo ainda. Clique em "Salvar Snapshot de Hoje" para começar.
            </p>
          )}
        </CardContent>
      </Card>
    </motion.div>
  );
}
