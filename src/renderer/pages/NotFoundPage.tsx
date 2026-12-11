import { Link } from 'react-router-dom'
import { Compass } from 'lucide-react'
import { useI18n } from '@/i18n'
import { BrandMark } from '@/components/BrandMark'
import { buttonStyles } from '@/components/ui/buttonStyles'

export function NotFoundPage() {
  const { t } = useI18n()

  return (
    <div className="flex min-h-[62vh] items-center justify-center">
      <div className="w-full max-w-md text-center">
        <div className="mx-auto mb-6 flex w-fit items-center justify-center rounded-2xl border border-line bg-card p-3 shadow-lg">
          <BrandMark size={48} />
        </div>
        <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-accent-strong">
          404
        </p>
        <h1 className="mt-2 text-2xl font-semibold tracking-[-0.035em] text-ink">
          {t('notFound.title')}
        </h1>
        <p className="mx-auto mt-2 max-w-sm text-[13px] leading-relaxed text-muted">
          {t('notFound.desc')}
        </p>
        <div className="mt-6 flex items-center justify-center gap-2">
          <Link to="/" className={buttonStyles({ variant: 'primary', size: 'md' })}>
            <Compass size={14} />
            {t('notFound.action')}
          </Link>
        </div>
      </div>
    </div>
  )
}
