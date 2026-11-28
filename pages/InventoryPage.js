import { expect } from '@playwright/test';

// Page Object da lista de produtos (tela depois do login).
export class InventoryPage {
  constructor(page) {
    this.page = page;
    this.title = page.getByTestId('title');
    this.addToCartButtons = page.getByRole('button', { name: 'Add to cart' });
  }

  async expectLoaded() {
    await expect(this.page).toHaveURL(/inventory\.html/);
    await expect(this.title).toHaveText('Products');
  }

  async expectProductCount(quantidade) {
    await expect(this.addToCartButtons).toHaveCount(quantidade);
  }
}
