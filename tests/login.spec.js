import { test, expect } from '@playwright/test';
import { users, PASSWORD } from '../support/credentials';
import { LoginPage } from '../pages/LoginPage';
import { InventoryPage } from '../pages/InventoryPage';

test.describe('Login', () => {
  // 1. Declaramos as variáveis em minúsculo (padrão para instâncias)
  let loginPage; 
  let inventoryPage; 

  test.beforeEach(async ({ page }) => {
    // 2. Instanciamos as classes e guardamos nas variáveis minúsculas
    loginPage = new LoginPage(page);
    inventoryPage = new InventoryPage(page);
    
    // 3. Agora o loginPage (minúsculo) existe e pode chamar o goto()
    await loginPage.goto();
  });

  test.skip('entra com usuario e senha', async () => {
    await loginPage.login(users.standard, PASSWORD);
    await inventoryPage.expectLoaded();
    await inventoryPage.expectProductCount(6);
  });

  test('teste com o usuario lento', async ({ page }) => {
    await loginPage.login(users.glitch, PASSWORD);
    await expect(inventoryPage.title).toBeVisible({ timeout: 10_000 });
  });

  test('mostra mensagem para usuario bloqueado', async () => {
    await loginPage.login(users.locked, PASSWORD);
    await expect(loginPage.error).toBeVisible();
    await loginPage.expectError('locked out');
  });

  const casosDeErro = [
    { nome: 'senha errada', usuario: users.standard, senha: 'secret', erro: 'do not match any user' },
    { nome: 'usuario inexistente', usuario: 'standart_user', senha: PASSWORD, erro: 'do not match any user' },
    { nome: 'campos vazios', usuario: '', senha: '', erro: 'Username is required' },
    { nome: 'sem senha', usuario: users.standard, senha: '', erro: 'Password is required' },
    { nome: 'sem usuario', usuario: '', senha: PASSWORD, erro: 'Username is required' },
  ];

  for (const caso of casosDeErro) {
    test(`mostra erro de validacao: ${caso.nome}`, async ({ page }) => {
      // 4. Corrigido para loginPage (minúsculo)
      await loginPage.login(caso.usuario, caso.senha);
      await loginPage.expectError(caso.erro);
      await expect(page).not.toHaveURL(/inventory\.html/);
    });
  }
});