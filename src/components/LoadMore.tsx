import { Button } from '@/components/ui/button';
import type { PageResponse } from '../api/http';
import { useI18n } from '../context/I18nContext';

/** "Showing 20 of 57" + Load more, under a list that grows page by page. Hidden on the last page. */
export default function LoadMore({ meta, shown, loading, onMore }: {
  meta: Pick<PageResponse<unknown>, 'page' | 'totalPages' | 'totalElements'> | null;
  shown: number;
  loading: boolean;
  onMore: () => void;
}) {
  const { t } = useI18n();
  if (!meta || meta.page >= meta.totalPages - 1) {
    return null;
  }
  return (
    <div className="flex flex-col items-center gap-2 py-2">
      <span className="text-sm text-muted-foreground" aria-live="polite">
        {t('Showing {shown} of {total}', { shown, total: meta.totalElements })}
      </span>
      <Button variant="outline" type="button" disabled={loading} onClick={onMore}>
        {loading ? t('Loading...') : t('Load more')}
      </Button>
    </div>
  );
}
