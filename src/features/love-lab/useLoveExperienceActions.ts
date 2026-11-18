import { useState } from 'react';
import {
  deleteLoveExperience,
  getLoveExperience,
  type LoveExperienceDetail,
  type LoveExperienceSummary,
} from '@/services/loveLabApi';
import { getApiErrorMessage } from '@/services/api';
import { useLanguage } from '@/lib/language-context';

export function useLoveExperienceActions(onRefresh: () => void) {
  const { t } = useLanguage();
  const [deleteTarget, setDeleteTarget] = useState<LoveExperienceSummary | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [loadingDetailId, setLoadingDetailId] = useState<string | null>(null);

  const loadForEdit = async (exp: LoveExperienceSummary): Promise<LoveExperienceDetail | null> => {
    setActionError(null);
    setLoadingDetailId(exp.id);
    try {
      return await getLoveExperience(exp.id);
    } catch (err: unknown) {
      setActionError(
        getApiErrorMessage(err, t('Không thể tải chi tiết trải nghiệm.', 'Could not load experience details.'))
      );
      return null;
    } finally {
      setLoadingDetailId(null);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    setDeleteError(null);
    try {
      await deleteLoveExperience(deleteTarget.id);
      setDeleteTarget(null);
      onRefresh();
    } catch (err: unknown) {
      setDeleteError(
        getApiErrorMessage(err, t('Không thể xóa trải nghiệm.', 'Could not delete experience.'))
      );
    } finally {
      setDeleting(false);
    }
  };

  return {
    deleteTarget,
    setDeleteTarget: (exp: LoveExperienceSummary | null) => {
      setDeleteError(null);
      setDeleteTarget(exp);
    },
    deleting,
    deleteError,
    actionError,
    setActionError,
    loadingDetailId,
    loadForEdit,
    confirmDelete,
  };
}
