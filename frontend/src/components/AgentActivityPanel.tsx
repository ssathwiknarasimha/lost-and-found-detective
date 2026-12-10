import { Eye, FileText, MapPin, ShieldCheck, Bell, CheckCircle2 } from 'lucide-react';
import { Card, Badge } from './ui/primitives';

const AGENT_ICONS: Record<string, any> = {
  'Image Detective': Eye,
  'Description Detective': FileText,
  'Location & Time Investigator': MapPin,
  'Ownership Verification Agent': ShieldCheck,
  'Notification & Recovery Agent': Bell,
};

export function AgentActivityPanel({ activities }: { activities: any[] }) {
  return (
    <Card className="space-y-3">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-sm font-semibold text-white">AI Agent Activity Panel</h3>
          <p className="text-xs text-slate-400">Real backend execution log from the 5-agent investigation pipeline</p>
        </div>
        <Badge className="bg-blue-500/15 text-cyan-300 border-blue-500/30">Live Execution</Badge>
      </div>

      <div className="space-y-2.5 max-h-96 overflow-y-auto pr-1">
        {activities.length === 0 ? (
          <p className="text-xs text-slate-500 py-4 text-center">No agent activity recorded yet.</p>
        ) : (
          activities.map((act) => {
            const Icon = AGENT_ICONS[act.agent_name] || CheckCircle2;
            return (
              <div
                key={act.id}
                className="flex items-start gap-3 rounded-xl bg-slate-900/70 border border-slate-800/90 p-3"
              >
                <div className="h-8 w-8 rounded-lg bg-blue-500/15 border border-blue-400/25 flex items-center justify-center shrink-0 text-cyan-400">
                  <Icon className="h-4 w-4" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-white">{act.agent_name}</span>
                    <span className="text-[10px] font-mono text-emerald-400">
                      {act.processing_status} • {act.duration_ms || 0}ms
                    </span>
                  </div>
                  <p className="text-xs text-slate-400 mt-0.5">{act.current_task}</p>
                  <p className="text-xs text-cyan-200/90 mt-1">{act.findings}</p>
                </div>
              </div>
            );
          })
        )}
      </div>
    </Card>
  );
}
