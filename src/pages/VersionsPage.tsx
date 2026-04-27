import { useQuery } from '@tanstack/react-query'
import { getVersions } from '../services/api'

export function VersionsPage() {
  const { data, isLoading, isError } = useQuery({
    queryKey: ['versions'],
    queryFn: getVersions,
  })

  if (isLoading) return <div>Loading versions...</div>
  if (isError) return <div>Failed to load versions.</div>

  return (
    <div style={{ background: '#fff', borderRadius: 12, padding: 20, boxShadow: '0 4px 12px rgba(0,0,0,0.08)' }}>
      <h2 style={{ marginTop: 0 }}>Version Management</h2>
      {data && data.length > 0 ? (
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead>
            <tr>
              <th style={{ textAlign: 'left', padding: '12px 8px' }}>Name</th>
              <th style={{ textAlign: 'left', padding: '12px 8px' }}>Version</th>
              <th style={{ textAlign: 'left', padding: '12px 8px' }}>Description</th>
              <th style={{ textAlign: 'left', padding: '12px 8px' }}>Latest</th>
            </tr>
          </thead>
          <tbody>
            {data.map((item) => (
              <tr key={item.id}>
                <td style={{ padding: '12px 8px', borderTop: '1px solid #e5e7eb' }}>{item.name}</td>
                <td style={{ padding: '12px 8px', borderTop: '1px solid #e5e7eb' }}>{item.version_number}</td>
                <td style={{ padding: '12px 8px', borderTop: '1px solid #e5e7eb' }}>{item.description || '-'}</td>
                <td style={{ padding: '12px 8px', borderTop: '1px solid #e5e7eb' }}>{item.is_latest ? 'Yes' : 'No'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : (
        <div>No versions yet.</div>
      )}
    </div>
  )
}
