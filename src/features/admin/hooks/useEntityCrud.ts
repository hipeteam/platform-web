import { useMutation, useQueryClient, type QueryKey } from '@tanstack/react-query'

export interface UseEntityCrudOptions<TItem, TCreate, TUpdate> {
  queryKey: QueryKey
  createFn?: (payload: TCreate) => Promise<TItem>
  updateFn?: (vars: { id: string; payload: TUpdate }) => Promise<TItem>
  deleteFn?: (id: string) => Promise<void>
  onSuccessMessage?: (message: string) => void
  onErrorMessage?: (message: string) => void
}

export function extractApiErrorMessage(err: unknown, fallback = 'Thao tác thất bại.'): string {
  if (err && typeof err === 'object') {
    const maybeResp = (err as { response?: { data?: { detail?: unknown; message?: unknown } } }).response
    const detail = maybeResp?.data?.detail ?? maybeResp?.data?.message
    if (typeof detail === 'string' && detail.trim()) return detail
    if (err instanceof Error && err.message) return err.message
  }
  return fallback
}

export function useEntityCrud<TItem, TCreate = Partial<TItem>, TUpdate = Partial<TItem>>({
  queryKey,
  createFn,
  updateFn,
  deleteFn,
  onSuccessMessage,
  onErrorMessage,
}: UseEntityCrudOptions<TItem, TCreate, TUpdate>) {
  const queryClient = useQueryClient()

  const invalidate = () => queryClient.invalidateQueries({ queryKey })

  const createMutation = useMutation({
    mutationFn: async (payload: TCreate) => {
      if (!createFn) throw new Error('Create handler is not configured')
      return createFn(payload)
    },
    onSuccess: () => {
      invalidate()
      onSuccessMessage?.('Đã tạo thành công.')
    },
    onError: (err) => {
      onErrorMessage?.(extractApiErrorMessage(err, 'Không thể tạo mới.'))
    },
  })

  const updateMutation = useMutation({
    mutationFn: async (vars: { id: string; payload: TUpdate }) => {
      if (!updateFn) throw new Error('Update handler is not configured')
      return updateFn(vars)
    },
    onSuccess: () => {
      invalidate()
      onSuccessMessage?.('Đã cập nhật.')
    },
    onError: (err) => {
      onErrorMessage?.(extractApiErrorMessage(err, 'Không thể cập nhật.'))
    },
  })

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      if (!deleteFn) throw new Error('Delete handler is not configured')
      return deleteFn(id)
    },
    onSuccess: () => {
      invalidate()
      onSuccessMessage?.('Đã xóa.')
    },
    onError: (err) => {
      onErrorMessage?.(extractApiErrorMessage(err, 'Không thể xóa.'))
    },
  })

  return {
    createMutation,
    updateMutation,
    deleteMutation,
    isMutating: createMutation.isPending || updateMutation.isPending || deleteMutation.isPending,
  }
}
