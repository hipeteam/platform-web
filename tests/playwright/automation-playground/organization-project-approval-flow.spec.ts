import { expect, test } from '@playwright/test';

const data = {
  adminEmail: 'admin@example.com',
  adminPassword: 'Password123',
  organizationName: 'Automation Client JP',
  projectName: 'Regression Suite Setup',
  invitedEmail: 'qa.reviewer@example.com',
  invitedRole: 'Reviewer',
  approvalTitle: 'Approve Regression Suite Setup',
  fileName: 'regression-plan.pdf',
};

async function login(page: import('@playwright/test').Page) {
  await page.goto('/automation-playground/login');
  await page.getByTestId('login-email-input').fill(data.adminEmail);
  await page.getByTestId('login-password-input').fill(data.adminPassword);
  await page.getByTestId('login-button').click();
  await expect(page).toHaveURL(/\/automation-playground\/dashboard$/);
}

async function chooseMuiOption(page: import('@playwright/test').Page, label: string, option: string) {
  await page.getByLabel(label).click();
  await page.getByRole('option', { name: option }).click();
}

test('playground login page loads', async ({ page }) => {
  await page.goto('/automation-playground/login');

  await expect(page.getByLabel('Email')).toBeVisible();
  await expect(page.getByLabel('Password')).toBeVisible();
  await expect(page.getByTestId('remember-me-checkbox')).toBeVisible();
  await expect(page.getByTestId('login-button')).toHaveText('Login');
});

test('login success navigates to dashboard', async ({ page }) => {
  await login(page);

  await expect(page.getByTestId('dashboard-heading')).toHaveText('Automation Playground Dashboard');
});

test('users page table is visible', async ({ page }) => {
  await page.goto('/automation-playground/users');

  await expect(page.getByTestId('users-table')).toBeVisible();
  await expect(page.getByTestId('user-row-u001')).toContainText(data.adminEmail);
  await expect(page.getByTestId('users-add-button')).toBeVisible();
});

test('modal opens and closes', async ({ page }) => {
  await page.goto('/automation-playground/modal');

  await page.getByTestId('open-invitation-modal-button').click();
  await expect(page.getByRole('dialog', { name: 'Invite User' })).toBeVisible();
  await page.getByTestId('cancel-invitation-button').click();
  await expect(page.getByRole('dialog', { name: 'Invite User' })).toBeHidden();
});

test('form validation shows required project name message', async ({ page }) => {
  await page.goto('/automation-playground/forms');

  await page.getByTestId('forms-submit-button').click();
  await expect(page.getByTestId('forms-message')).toContainText('Project Name is required');
});

test('organization project approval flow', async ({ page }) => {
  await login(page);

  await page.getByTestId('playground-nav-organizations').click();
  await page.getByTestId('new-organization-button').click();
  await page.getByTestId('organization-name-input').fill(data.organizationName);
  await chooseMuiOption(page, 'Plan', 'Business');
  await page.getByTestId('create-organization-button').click();
  await expect(page.getByTestId('organization-success-toast')).toContainText('Organization created successfully');
  await expect(page.getByTestId('organization-detail-card-heading')).toHaveText(data.organizationName);

  await page.getByTestId('create-project-from-org-button').click();
  await page.getByTestId('project-name-input').fill(data.projectName);
  await chooseMuiOption(page, 'Organization', data.organizationName);
  await chooseMuiOption(page, 'Owner', 'Alice Tanaka');
  await page.getByTestId('create-project-button').click();
  await expect(page.getByTestId('project-success-toast')).toContainText('Project created successfully');
  await expect(page.getByTestId('project-detail-card-heading')).toHaveText(data.projectName);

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
  await page.getByTestId('file-publish-button-file-regression-plan-pdf').click();
  await expect(page.getByTestId('file-status-file-regression-plan-pdf')).toContainText('Published');

  await page.getByTestId('playground-nav-audit-logs').click();
  await expect(page.getByTestId('audit-logs-table')).toContainText('Organization created');
  await expect(page.getByTestId('audit-logs-table')).toContainText('Project created');
  await expect(page.getByTestId('audit-logs-table')).toContainText('User invited');
  await expect(page.getByTestId('audit-logs-table')).toContainText('Approval approved');
  await expect(page.getByTestId('audit-logs-table')).toContainText('File uploaded');
  await expect(page.getByTestId('audit-logs-table')).toContainText('File published');
});
