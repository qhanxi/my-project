import { test, expect } from '@playwright/test'
import fs from 'fs/promises'
import path from 'path'
import './playwright-coverage.js'
const BASE_URL = 'http://localhost:5050';

const RECIPES_FILE = path.resolve('utils/recipes.json')
let backupData;
// save a copy of the real data once at the start
test.beforeAll(async () => {
  backupData = await fs.readFile(RECIPES_FILE, 'utf8')
})
test.beforeEach(async () => {
  const initialData = [//what the recipes.json 'file' contains
    {
      "id": "1",
      "name": "Fried Rice",
      "description": "Quick dinner",
      "servings": 2,
      "ingredients": [
        {
          "name": "rice",
          "quantity": 2,
          "unit": "cup",
          "mandatory": true
        },
        {
          "name": "egg",
          "quantity": 2,
          "unit": "pcs",
          "mandatory": false
        }
      ]
    },
  ]
  await fs.writeFile(RECIPES_FILE, JSON.stringify(initialData, null, 2), 'utf-8')
  console.log('recipes.json initialized');
});
//put the real data back
test.afterAll(async () => {
  await fs.writeFile(RECIPES_FILE, backupData, 'utf8')
});
test.describe('CapyCook Remove Ingredient Frontend Tests', () => {
  test('Remove Ingredient should remove an optional ingredient', async ({ page }) => {
    await page.goto(BASE_URL);
    //click the Fried Rice row in the recipe table
    await page.locator('#tableContent tr', { hasText: 'Fried Rice' }).click();
    //wait until the details page open
    await expect(page).toHaveURL(/recipe-details\.html\?id=1/);
    //open the Remove Ingredient pop-up
    await page.locator('#removeIngredientBtn').click();
    //wait until the pop-up is fully shown before typing preventing conflicts
    await page.locator('#removeIngredientModal').waitFor({ state: 'visible', timeout: 10000 })
    //check egg is in the list before removing
    await expect(page.locator('#removeList li', { hasText: 'egg' })).toHaveCount(1);
    //type the ingredient name to remove
    await page.locator('#removeName').fill('egg')
    //click the Remove Button inside the pop up
    await page.locator('#removeIngredientModal button:has-text("Remove Ingredient")').click();
    //check that the success message is shown
    await expect(page.locator('#removeMessage')).toHaveText('Ingredient removed successfully')
    //check message is green
    await expect(page.locator('#removeMessage')).toHaveClass(/alert-success/);

    //check that egg is no longer in the list
    //toHaveCount keeps checking the page to see if have egg, because egg does not disappear instantly
    //browser send request, wait for server then re renders the list, so we wait since it can take awhile
    //only fails if egg is still there after 10 sec
    await expect(page.locator('#removeList li', { hasText: 'egg' })).toHaveCount(0, { timeout: 10000 })
    //check that still got rice in the list
    await expect(page.locator('#removeList li', { hasText: 'rice' })).toHaveCount(1);
    //check the page ingredients table , not pop-up to ensure it refreshed without egg also
    await expect(page.locator('#ingredientsContent tr', { hasText: 'egg' })).toHaveCount(0);
  })

  test('Remove Ingredient should show an error when the ingredient name is empty', async ({ page }) => {
    await page.goto(BASE_URL + '/recipe-details.html?id=1')

    await page.locator('#removeIngredientBtn').click();

    await page.locator('#removeIngredientModal').waitFor({ state: 'visible', timeout: 10000 })

    await expect(page.locator('#removeList li', { hasText: 'egg' })).toHaveCount(1);

    await page.locator('#removeName').fill('')
    //click the Remove Button inside the pop up
    await page.locator('#removeIngredientModal button:has-text("Remove Ingredient")').click();
    //check that the error message is shown
    await expect(page.locator('#removeMessage')).toHaveText('Ingredient name is required')
    //check message is red
    await expect(page.locator('#removeMessage')).toHaveClass(/alert-danger/);

    //egg still in the pop-up list because nothing removed
    await expect(page.locator('#removeList li', { hasText: 'egg' })).toHaveCount(1, { timeout: 10000 })
    //check that still got rice in the list
    await expect(page.locator('#removeList li', { hasText: 'rice' })).toHaveCount(1);
    //egg still in the page ingredients table as well
    await expect(page.locator('#ingredientsContent tr', { hasText: 'egg' })).toHaveCount(1);
  })

  test('Remove Ingredient should show an error when the ingredient name is invalid', async ({ page }) => {
    await page.goto(BASE_URL + '/recipe-details.html?id=1')

    await page.locator('#removeIngredientBtn').click();

    await page.locator('#removeIngredientModal').waitFor({ state: 'visible', timeout: 10000 })

    await expect(page.locator('#removeList li', { hasText: 'egg' })).toHaveCount(1);

    await page.locator('#removeName').fill('egg123')
    //click the Remove Button inside the pop up
    await page.locator('#removeIngredientModal button:has-text("Remove Ingredient")').click();
    //check that the error message is shown
    await expect(page.locator('#removeMessage')).toHaveText('Name can only contain letters and spaces, up to 30 characters')
    //check message is red
    await expect(page.locator('#removeMessage')).toHaveClass(/alert-danger/);

    //egg still in the pop-up list because nothing removed
    await expect(page.locator('#removeList li', { hasText: 'egg' })).toHaveCount(1, { timeout: 10000 })
    //check that still got rice in the list
    await expect(page.locator('#removeList li', { hasText: 'rice' })).toHaveCount(1);
    //egg still in the page  ingredients table as well
    await expect(page.locator('#ingredientsContent tr', { hasText: 'egg' })).toHaveCount(1);
  })
  test('Remove Ingredient should show an error when the ingredient name is over 30 characters', async ({ page }) => {
    await page.goto(BASE_URL + '/recipe-details.html?id=1')

    await page.locator('#removeIngredientBtn').click();

    await page.locator('#removeIngredientModal').waitFor({ state: 'visible', timeout: 10000 })

    await expect(page.locator('#removeList li', { hasText: 'egg' })).toHaveCount(1);

    await page.locator('#removeName').fill('a'.repeat(31))
    //click the Remove Button inside the pop up
    await page.locator('#removeIngredientModal button:has-text("Remove Ingredient")').click();
    //check that the error message is shown
    await expect(page.locator('#removeMessage')).toHaveText('Name can only contain letters and spaces, up to 30 characters')
    //check message is red
    await expect(page.locator('#removeMessage')).toHaveClass(/alert-danger/);

    //egg still in the pop-up list because nothing removed
    await expect(page.locator('#removeList li', { hasText: 'egg' })).toHaveCount(1, { timeout: 10000 })
    //check that still got rice in the list
    await expect(page.locator('#removeList li', { hasText: 'rice' })).toHaveCount(1);
    //egg still in the page  ingredients table as well
    await expect(page.locator('#ingredientsContent tr', { hasText: 'egg' })).toHaveCount(1);
  })
  test('Remove Ingredient should show an error when removing a mandatory ingredient', async ({ page }) => {
    await page.goto(BASE_URL + '/recipe-details.html?id=1')

    await page.locator('#removeIngredientBtn').click();

    await page.locator('#removeIngredientModal').waitFor({ state: 'visible', timeout: 10000 })

    await expect(page.locator('#removeList li', { hasText: 'egg' })).toHaveCount(1);

    await page.locator('#removeName').fill('rice')
    //click the Remove Button inside the pop up
    await page.locator('#removeIngredientModal button:has-text("Remove Ingredient")').click();
    //check that the error message is shown
    await expect(page.locator('#removeMessage')).toHaveText('Cannot remove a mandatory ingredient')
    //check message is red
    await expect(page.locator('#removeMessage')).toHaveClass(/alert-danger/);

    //egg still in the pop-up list because nothing removed
    await expect(page.locator('#removeList li', { hasText: 'egg' })).toHaveCount(1, { timeout: 10000 })
    //check that still got rice in the list
    await expect(page.locator('#removeList li', { hasText: 'rice' })).toHaveCount(1);
    //egg still in the page  ingredients table as well
    await expect(page.locator('#ingredientsContent tr', { hasText: 'egg' })).toHaveCount(1);
  })

  test('Remove Ingredient should show an error when server cannot be reached', async ({ page }) => {
    await page.goto(BASE_URL + '/recipe-details.html?id=1')
    //cancle the remove request so it fail as if the server cant be reached
    await page.route('**/remove-ingredient/**', route => route.abort());

    await page.locator('#removeIngredientBtn').click();

    await page.locator('#removeIngredientModal').waitFor({ state: 'visible', timeout: 10000 })

    await expect(page.locator('#removeList li', { hasText: 'egg' })).toHaveCount(1);

    await page.locator('#removeName').fill('egg')
    //click the Remove Button inside the pop up
    await page.locator('#removeIngredientModal button:has-text("Remove Ingredient")').click();
    //check that the error message is shown
    await expect(page.locator('#removeMessage')).toHaveText('Could not connect to server')
    //check message is red
    await expect(page.locator('#removeMessage')).toHaveClass(/alert-danger/);

    //egg still in the pop-up list because nothing removed
    await expect(page.locator('#removeList li', { hasText: 'egg' })).toHaveCount(1, { timeout: 10000 })
    //check that still got rice in the list
    await expect(page.locator('#removeList li', { hasText: 'rice' })).toHaveCount(1);
    //egg still in the page  ingredients table as well
    await expect(page.locator('#ingredientsContent tr', { hasText: 'egg' })).toHaveCount(1);
  })
})