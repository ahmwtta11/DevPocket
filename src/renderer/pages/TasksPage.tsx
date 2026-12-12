import { usePreferences } from '@/stores/preferences'
import { useGamification } from '@/stores/gamification'
import { tasks, isTaskComplete } from '@/data/tasks'
import { PageHeader } from '@/components/PageHeader'
import { Button } from '@/components/ui/Button'
import { useI18n } from '@/i18n'
import { cn } from '@/lib/utils'
import { CheckCircle2, Circle, Coins, Trophy } from 'lucide-react'

export function TasksPage() {
  const { t } = useI18n()
  const points = useGamification((s) => s.points)
  const claimed = useGamification((s) => s.claimedTasks)
  const claimTask = useGamification((s) => s.claimTask)
  usePreferences((s) => s.useCounts)
  usePreferences((s) => s.favorites)

  return (
    <div className="space-y-6">
      <PageHeader
        title={t('page.tasks')}
        subtitle={t('page.tasksSubtitle')}
      />

      <div className="flex items-center gap-3 rounded-2xl border border-line bg-card/60 px-4 py-3">
        <Coins size={18} className="text-accent-strong" />
        <span className="text-[13px] text-muted">{t('tasks.points')}</span>
        <span className="ml-auto font-mono text-[18px] font-semibold tabular-nums text-ink">{points}</span>
      </div>

      <div className="grid gap-3">
        {tasks.map((task) => {
          const done = isTaskComplete(task.id)
          const isClaimed = claimed.includes(task.id)
          return (
            <div
              key={task.id}
              className={cn(
                'rounded-2xl border border-line bg-card/60 p-4 transition-colors',
                isClaimed && 'opacity-60'
              )}
            >
              <div className="flex items-start gap-3">
                {isClaimed ? (
                  <CheckCircle2 size={20} className="mt-0.5 shrink-0 text-success" />
                ) : done ? (
                  <Circle size={20} className="mt-0.5 shrink-0 text-accent-strong" />
                ) : (
                  <Circle size={20} className="mt-0.5 shrink-0 text-muted/40" />
                )}
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <h3 className="text-[14px] font-semibold text-ink">{t(task.titleKey)}</h3>
                    <span className="ml-auto inline-flex items-center gap-1 rounded-full bg-surface px-2 py-0.5 text-[11px] font-mono text-accent-strong ring-1 ring-line">
                      <Trophy size={11} /> +{task.reward}
                    </span>
                  </div>
                  <p className="mt-1 text-[12.5px] leading-relaxed text-muted">{t(task.descKey)}</p>
                  <div className="mt-3">
                    {isClaimed ? (
                      <span className="text-[12px] text-success">{t('tasks.claimed')}</span>
                    ) : done ? (
                      <Button size="sm" onClick={() => claimTask(task.id, task.reward)}>
                        {t('tasks.claim')}
                      </Button>
                    ) : (
                      <span className="text-[12px] text-muted">{t('tasks.inProgress')}</span>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
