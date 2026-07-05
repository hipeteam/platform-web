import { expect, test } from '@playwright/test';

const data = {
  adminEmail: 'admin@example.com',
  adminPassword: 'Password123',
  viewerEmail: 'viewer@example.com',
  organizationName: 'Automation Client JP',
  projectName: 'Regression Suite Setup',
  invitedEmail: 'qa.reviewer@example.com',
  invitedRole: 'Reviewer',
  approvalTitle: 'Approve Regression Suite Setup',
  fileName: 'regression-plan.pdf',
};

async function login(page: import('@playwright/test').Page, email = data.adminEmail) {
  await page.goto('/login');
  await page.getByTestId('login-email-input').fill(email);
  await page.getByTestId('login-password-input').fill(data.adminPassword);
  await page.getByTestId('login-button').click();
  await expect(page).toHaveURL(/\/app\/dashboard$/);
}

async function chooseMuiOption(page: import('@playwright/test').Page, label: string, option: string) {
  await page.getByLabel(label).click();
  await page.getByRole('option', { name: option }).click();
}

test.beforeEach(async ({ page }) => {
  await page.goto('/');
  await page.evaluate(() => {
    window.sessionStorage.clear();
    window.localStorage.removeItem('qaLab.demoAuth');
    window.localStorage.removeItem('automationPlayground.demoAuth');
  });
});

test('existing public pages remain public', async ({ page }) => {
  await page.goto('/');
  await expect(page).toHaveURL(/\/$/);
  await expect(page).not.toHaveURL(/\/login/);

  await page.goto('/backlog2redmine');
  await expect(page).not.toHaveURL(/\/login/);

  await page.goto('/demo-effects');
  await expect(page.getByText('Demo Effects')).toBeVisible();
  await expect(page).not.toHaveURL(/\/login/);

  await page.goto('/public-files');
  await expect(page.getByTestId('public-files-table')).toBeVisible();
  await expect(page).not.toHaveURL(/\/login/);
});

test('unknown routes show a friendly not found page', async ({ page }) => {
  await page.goto('/definitely-missing');

  await expect(page.getByTestId('route-error-page')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Page not found' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Back to home' })).toHaveAttribute('href', '/');
});
test('app root redirects by auth state', async ({ page }) => {
  await page.goto('/app');
  await expect(page).toHaveURL(/\/login$/);

  await login(page);
  await page.goto('/app');
  await expect(page).toHaveURL(/\/app\/dashboard$/);
});

test('public utility pages do not require login', async ({ page }) => {
  const publicPaths = [
    { path: '/help', testId: 'help-page' },
    { path: '/test-report-guide', testId: 'test-report-guide-page' },
    { path: '/forms', testId: 'forms-page' },
    { path: '/modal', testId: 'open-invitation-modal-button' },
    { path: '/icon-buttons', testId: 'icon-buttons-table' },
  ];
  for (const { path, testId } of publicPaths) {
    await page.goto(path);
    await expect(page).toHaveURL(new RegExp(path.replace(/\//g, '\\/') + '(/|$)'));
    await expect(page.getByTestId(testId)).toBeVisible();
    await expect(page).not.toHaveURL(/\/login/);
  }
});

test('business pages redirect to login with returnUrl', async ({ page }) => {
  await page.goto('/app/dashboard');
  await expect(page).toHaveURL(/\/login\?returnUrl=%2Fapp%2Fdashboard$/);

  await page.goto('/app/projects');
  await expect(page).toHaveURL(/\/login\?returnUrl=%2Fapp%2Fprojects$/);
});

test('login page loads cleanly without app navigation', async ({ page }) => {
  await page.goto('/login');

  await expect(page.getByRole('heading', { name: 'Sign in' })).toBeVisible();
  await expect(page.getByText('Production-like QA demo app')).toBeVisible();
  await expect(page.getByTestId('login-email-input')).toBeVisible();
  await expect(page.getByTestId('login-password-input')).toBeVisible();
  await expect(page.getByTestId('remember-me-checkbox')).toBeVisible();
  await expect(page.getByTestId('login-button')).toHaveText('Login');
  await expect(page.getByTestId('login-error')).toHaveCount(1);
  await expect(page.getByTestId('login-as-system-admin-button')).toBeVisible();
  await expect(page.getByTestId('login-as-org-admin-button')).toBeVisible();
  await expect(page.getByTestId('login-as-reviewer-button')).toBeVisible();
  await expect(page.getByTestId('login-as-viewer-button')).toBeVisible();
  await expect(page.getByTestId('app-shell')).toHaveCount(0);
  await expect(page.getByTestId('app-sidebar')).toHaveCount(0);
  await expect(page.getByTestId('global-platform-sidebar')).toHaveCount(0);
  await expect(page.getByTestId('app-logout-button')).toHaveCount(0);
  await expect(page.getByTestId('organizations-link')).toHaveCount(0);
});

test('login success navigates to dashboard with exactly one app sidebar', async ({ page }) => {
  await login(page);

  await expect(page.getByTestId('dashboard-heading')).toHaveText('QA Lab Dashboard');
  await expect(page.getByTestId('app-shell')).toBeVisible();
  await expect(page.getByTestId('app-sidebar')).toHaveCount(1);
  await expect(page.getByTestId('app-header')).toBeVisible();
  await expect(page.getByTestId('app-breadcrumbs')).toBeVisible();
  await expect(page.getByTestId('app-current-user')).toContainText(data.adminEmail);
  await expect(page.getByTestId('app-current-role')).toContainText('system_admin');
  await expect(page.getByTestId('global-platform-sidebar')).toHaveCount(0);
});

test('users page table is visible', async ({ page }) => {
  await login(page);
  await page.goto('/app/system/users');

  await expect(page.getByTestId('users-table')).toBeVisible();
  await expect(page.getByTestId('user-row-u001')).toContainText(data.adminEmail);
  await expect(page.getByTestId('users-add-button')).toBeVisible();
});

test('viewer can read files but cannot publish or open system settings', async ({ page }) => {
  await login(page, data.viewerEmail);

  await page.goto('/app/files');
  await expect(page.getByTestId('files-heading')).toBeVisible();
  await expect(page.getByTestId('publish-file-button')).toHaveCount(0);
  await expect(page.getByTestId('emergency-stop-file-button')).toHaveCount(0);

  await page.goto('/app/system/settings');
  await expect(page.getByTestId('access-denied-page')).toBeVisible();
  await expect(page.getByTestId('access-denied-role')).toContainText('viewer');
  await expect(page.getByTestId('back-to-dashboard-button')).toBeVisible();
});

test('reviewer can approve an assigned approval but cannot create business objects', async ({ page }) => {
  await login(page, 'reviewer@example.com');

  await page.goto('/app/approvals');
  await expect(page.getByTestId('approvals-table')).toBeVisible();
  await page.getByTestId('approval-detail-link-apv-001').click();
  await expect(page.getByTestId('approval-detail-heading')).toContainText('Request access to QA Dashboard');
  await page.getByTestId('approve-request-button').click();
  await page.getByTestId('confirm-approve-button').click();
  await expect(page.getByTestId('approval-success-message')).toContainText('Approval approved successfully');
  await expect(page.getByTestId('approval-status')).toContainText('Approved');

  await page.goto('/app/projects/new');
  await expect(page.getByTestId('access-denied-page')).toBeVisible();
  await expect(page.getByTestId('access-denied-role')).toContainText('reviewer');
});

test('modal opens and closes', async ({ page }) => {
  await page.goto('/modal');

  await page.getByTestId('open-invitation-modal-button').click();
  await expect(page.getByRole('dialog', { name: 'Invite User' })).toBeVisible();
  await page.getByTestId('modal-cancel-button').click();
  await expect(page.getByRole('dialog', { name: 'Invite User' })).toBeHidden();
});

test('form validation shows required project name message', async ({ page }) => {
  await page.goto('/forms');

  await page.getByTestId('form-submit-button').click();
  await expect(page.getByTestId('form-project-name-error')).toContainText('Project Name is required');
});

test('organization project approval flow', async ({ page }) => {
  await login(page);

  await page.getByTestId('organizations-link').click();
  await page.getByTestId('new-organization-button').click();
  await page.getByTestId('organization-name-input').fill(data.organizationName);
  await chooseMuiOption(page, 'Plan', 'Business');
  await page.getByTestId('create-organization-button').click();
  await expect(page.getByTestId('organization-success-toast')).toContainText('Organization created successfully');
  await expect(page.getByTestId('organization-detail-card-heading')).toHaveText(data.organizationName);
  await expect(page.getByTestId('organization-detail-heading')).toHaveText(data.organizationName);

  await page.getByTestId('create-project-from-org-button').click();
  await page.getByTestId('project-name-input').fill(data.projectName);
  await chooseMuiOption(page, 'Organization', data.organizationName);
  await chooseMuiOption(page, 'Owner', 'Alice Tanaka');
  await page.getByTestId('create-project-button').click();
  await expect(page).toHaveURL(/\/app\/projects\/prj-regression-suite-setup$/);
  await expect(page.getByTestId('project-detail-card-heading')).toHaveText(data.projectName);
  await expect(page.getByTestId('project-detail-heading')).toHaveText(data.projectName);

  await page.getByTestId('manage-members-button').click();
  await page.getByTestId('invite-user-button').click();
  await page.getByTestId('invite-email-input').fill(data.invitedEmail);
  await chooseMuiOption(page, 'Role', data.invitedRole);
  await page.getByTestId('send-invitation-button').click();
  await expect(page.getByTestId('invite-success-toast')).toContainText('Invitation sent successfully');
  await expect(page.getByTestId('project-members-table')).toContainText(data.invitedEmail);

  await page.goBack();
  await page.getByTestId('submit-approval-request-button').click();
  await expect(page.getByTestId('approval-detail-card-heading')).toHaveText(data.approvalTitle);
  await expect(page.getByTestId('approval-detail-heading')).toHaveText(data.approvalTitle);
  await page.getByTestId('approve-request-button').click();
  await page.getByTestId('confirm-approve-button').click();
  await expect(page.getByTestId('approval-success-message')).toContainText('Approval approved successfully');
  await expect(page.getByTestId('approval-status')).toContainText('Approved');

  await page.goBack();
  await page.getByTestId('upload-file-button').click();
  await page.getByTestId('file-name-input').fill(data.fileName);
  await chooseMuiOption(page, 'Project', data.projectName);
  await page.getByTestId('confirm-upload-file-button').click();
  await expect(page.getByTestId(`file-row-file-${data.fileName.replace('.', '-')}`)).toContainText(data.fileName);
  await page.getByTestId('publish-file-button').click();
  await expect(page.getByTestId('file-status-file-regression-plan-pdf')).toContainText('Published');

  await page.getByTestId('nav-audit-logs-link').click();
  await expect(page.getByTestId('audit-logs-table')).toContainText('Organization created');
  await expect(page.getByTestId('audit-logs-table')).toContainText('Project created');
  await expect(page.getByTestId('audit-logs-table')).toContainText('User invited');
  await expect(page.getByTestId('audit-logs-table')).toContainText('Approval requested');
  await expect(page.getByTestId('audit-logs-table')).toContainText('Approval approved');
  await expect(page.getByTestId('audit-logs-table')).toContainText('File uploaded');
  await expect(page.getByTestId('audit-logs-table')).toContainText('File published');
});
