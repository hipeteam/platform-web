import { expect, test } from '@playwright/test';

test('login success navigates to dashboard', async ({ page }) => {
  await page.goto('/automation-playground/login');
  await page.getByTestId('email-input').fill('user@example.com');
  await page.getByTestId('password-input').fill('Password123');
  await page.getByTestId('login-button').click();

  await expect(page).toHaveURL(/\/automation-playground\/dashboard$/);
  await expect(page.getByTestId('dashboard-heading')).toHaveText('Automation Playground Dashboard');
});

test('users page table is visible', async ({ page }) => {
  await page.goto('/automation-playground/users');

  await expect(page.getByTestId('users-table')).toBeVisible();
  await expect(page.getByTestId('user-row-u001')).toContainText('Alice Tanaka');
  await expect(page.getByTestId('user-row-u002')).toContainText('Bob Sato');
  await expect(page.getByTestId('user-row-u003')).toContainText('Charlie Suzuki');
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

  await page.getByTestId('submit-form-button').click();
  await expect(page.getByTestId('form-message')).toContainText('Project Name is required');
});
