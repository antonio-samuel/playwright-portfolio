import { expect } from '@playwright/test';

// Page Object da tela de login do SauceDemo.
// Ideia: os locators e as ações ficam AQUI, e os testes só "contam a história".
export class LoginPage {
  constructor(page) {
    this.page = page;
    this.username = page.getByTestId('username');
    this.password = page.getByTestId('password');
    this.loginButton = page.getByTestId('login-button');
    this.error = page.getByTestId('error');
  }

  async goto() {
    await this.page.goto('/');
  }

  async login(usuario, senha) {
    await this.username.fill(usuario);
    await this.password.fill(senha);
    await this.loginButton.click();
  }

  async expectError(texto) {
    await expect(this.error).toContainText(texto);
  }
}