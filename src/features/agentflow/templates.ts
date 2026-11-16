import type { AgentCreatePayload } from './api'

export interface DepartmentTemplateAgent {
  key: 'planner' | 'coder' | 'tester' | 'reviewer'
  payload: AgentCreatePayload
}

export const MINI_DEV_DEPARTMENT_AGENTS: DepartmentTemplateAgent[] = [
  {
    key: 'planner',
    payload: {
      name: 'Planner',
      description: 'Phân tích yêu cầu, thiết kế phương án và chia nhỏ task (chỉ đọc).',
      role: 'planner',
      engine: 'gemini',
      provider_id: null,
      model: 'gemini-2.5-pro',
      system_instructions:
        'Đọc codebase liên quan và xuất kế hoạch triển khai rõ ràng gồm file cần sửa, thay đổi chính và tiêu chí kiểm thử. Không tự ý sửa file.',
      capabilities: ['read', 'plan'],
      permissions: { mode: 'read_only' },
      workspace_permissions: { write: false },
      timeout_seconds: 180,
      retry_policy: { max_retries: 1 },
      enabled: true,
    },
  },
  {
    key: 'coder',
    payload: {
      name: 'Coder',
      description: 'Triển khai code theo kế hoạch trên nhánh cô lập.',
      role: 'coder',
      engine: 'claude',
      provider_id: null,
      model: 'claude-sonnet-4',
      system_instructions:
        'Thực hiện thay đổi code tối thiểu, sạch sẽ theo kế hoạch của Planner hoặc phản hồi lỗi từ Tester/Reviewer.',
      capabilities: ['read', 'edit'],
      permissions: { mode: 'workspace_branch' },
      workspace_permissions: { write: true, branch_isolation: true },
      timeout_seconds: 300,
      retry_policy: { max_retries: 2 },
      enabled: true,
    },
  },
  {
    key: 'tester',
    payload: {
      name: 'Tester',
      description: 'Chạy typecheck, lint, unit test và E2E xác minh.',
      role: 'tester',
      engine: 'gemini',
      provider_id: null,
      model: 'gemini-2.5-flash',
      system_instructions:
        'Chạy kiểm tra tự động (typecheck, lint, test), tổng hợp kết quả pass/fail và trích log lỗi cụ thể nếu có.',
      capabilities: ['read', 'test'],
      permissions: { mode: 'test_runner' },
      workspace_permissions: { write: false, run_tests: true },
      timeout_seconds: 300,
      retry_policy: { max_retries: 1 },
      enabled: true,
    },
  },
  {
    key: 'reviewer',
    payload: {
      name: 'Reviewer',
      description: 'Rà soát diff, bảo mật và chất lượng trước khi nghiệm thu.',
      role: 'reviewer',
      engine: 'claude',
      provider_id: null,
      model: 'claude-sonnet-4',
      system_instructions:
        'Kiểm tra diff code và báo cáo test; chỉ chấp thuận khi không còn lỗi logic, bảo mật hoặc hồi quy.',
      capabilities: ['read', 'review'],
      permissions: { mode: 'read_only' },
      workspace_permissions: { write: false },
      timeout_seconds: 180,
      retry_policy: { max_retries: 1 },
      enabled: true,
    },
  },
]

export function buildMiniDevDepartmentWorkflow(agentIdByKey: Record<string, string>) {
  return {
    name: 'Phòng ban Dev thu nhỏ (Plan → Code → Test → Review)',
    mode: 'automated' as const,
    definition: {
      description:
        'Luồng chuẩn gồm Lập kế hoạch → Code → Chạy Test (tự lặp về Code nếu lỗi) → Review → Chờ nghiệm thu.',
      steps: [
        {
          id: 'step_plan',
          name: 'Lập kế hoạch',
          agent_id: agentIdByKey.planner ?? null,
          prompt_template: 'Phân tích yêu cầu và lập kế hoạch triển khai chi tiết.',
          requires_approval: false,
        },
        {
          id: 'step_code',
          name: 'Triển khai code',
          agent_id: agentIdByKey.coder ?? null,
          prompt_template: 'Triển khai theo kế hoạch: {{steps.step_plan.output}}',
          requires_approval: false,
        },
        {
          id: 'step_test',
          name: 'Kiểm thử tự động',
          agent_id: agentIdByKey.tester ?? null,
          prompt_template: 'Chạy typecheck, lint và test cho thay đổi ở {{steps.step_code.output}}',
          requires_approval: false,
          on_fail_goto: 'step_code',
          max_loops: 3,
        },
        {
          id: 'step_review',
          name: 'Review & Nghiệm thu',
          agent_id: agentIdByKey.reviewer ?? null,
          prompt_template: 'Rà soát diff và kết quả test {{steps.step_test.output}} trước khi trình duyệt.',
          requires_approval: true,
        },
      ],
    },
  }
}
