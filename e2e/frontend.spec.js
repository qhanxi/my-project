import { test, expect } from '@playwright/test'
import fs from 'fs/promises'
import path from 'path'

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
  test('Remove Ingredient', async ({ page }) => {

  })
})