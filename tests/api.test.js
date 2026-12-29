const fs = require('fs').promises;
const path = require('path');
//file address
const RECIPES_FILE = path.join('utils', 'recipes.json')
//import supertest library
//import app and server, exported from index.js
const request = require('supertest')
const { app, server } = require('../index');
//test data written into the real recipes.json before each test
const testData = [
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

let backupData;
// save a copy of the real data once at the start
beforeAll(async () => {
    backupData = await fs.readFile(RECIPES_FILE, 'utf8')
})
// before every test reset the file to the test data
beforeEach(async () => {
    await fs.writeFile(RECIPES_FILE, JSON.stringify(testData, null, 2), 'utf-8')
})

//put the real data back close the server connection after all the test completed
afterAll(async () => {
    await fs.writeFile(RECIPES_FILE, backupData, 'utf8')
    server.close()
});
//using describe to add test suites to group related test cases
describe('CapyCook Recipe Management API', () => {
    it('DELETE /remove-ingredient/:recipeId should remove an optional ingredient', async () => {
        const res = await request(app).delete(`/remove-ingredient/1`).send({ name: 'egg' })
        //confirm the api return a 200 ok status
        expect(res.status).toBe(200);
        //verify the success message 
        expect(res.body.message).toEqual('Ingredient removed successfully');
        //send a GET request to confirm the ingredient has been removed
        const getRec = await request(app).get('/view-recipes/1');
        //verify that the deleted ingredient no longer exists in the list
        expect(getRec.body.ingredients.some(i => i.name === 'egg')).toBe(false)
        expect(getRec.body.ingredients.some(i => i.name === 'rice')).toBe(true)
    })
    it('DELETE /remove-ingredient/:recipeId should not remove a mandatory ingredient', async () => {
        const res = await request(app).delete(`/remove-ingredient/1`).send({ name: 'rice' })
        //confirm the api return a 400
        expect(res.status).toBe(400);
        //verify the error message 
        expect(res.body.message).toEqual('Cannot remove a mandatory ingredient');
        //send a GET request to confirm nothing was removed
        const getRec = await request(app).get('/view-recipes/1');
        //verify that both ingredients are still there
        expect(getRec.body.ingredients.some(i => i.name === 'egg')).toBe(true)
        expect(getRec.body.ingredients.some(i => i.name === 'rice')).toBe(true)
    })
    it('DELETE /remove-ingredient/:recipeId should return 404 when the ingredient is not in the recipe', async () => {
        const res = await request(app).delete(`/remove-ingredient/1`).send({ name: 'chicken' })
        //confirm the api return a 404
        expect(res.status).toBe(404);
        //verify the error message 
        expect(res.body.message).toEqual('Ingredient not found in this recipe');
        //send a GET request to confirm nothing was removed
        const getRec = await request(app).get('/view-recipes/1');
        //verify that both ingredients are still there
        expect(getRec.body.ingredients.some(i => i.name === 'egg')).toBe(true)
        expect(getRec.body.ingredients.some(i => i.name === 'rice')).toBe(true)
    })
    it('DELETE /remove-ingredient/:recipeId should return 404 when recipe does not exist', async () => {
        const res = await request(app).delete(`/remove-ingredient/999`).send({ name: 'egg' })
        //confirm the api return a 404
        expect(res.status).toBe(404);
        //verify the error message 
        expect(res.body.message).toEqual('Recipe not found');
        //send a GET request to confirm nothing was removed
        const getRec = await request(app).get('/view-recipes/1');
        //verify that both ingredients are still there
        expect(getRec.body.ingredients.some(i => i.name === 'egg')).toBe(true)
        expect(getRec.body.ingredients.some(i => i.name === 'rice')).toBe(true)
    })
    it('DELETE /remove-ingredient/:recipeId should return 400 when the ingredient name is invalid', async () => {
        const res = await request(app).delete(`/remove-ingredient/1`).send({ name: 'egg123' })
        //confirm the api return a 400
        expect(res.status).toBe(400);
        //verify the error message 
        expect(res.body.message).toEqual('Name can only contain letters and spaces, up to 30 characters');
        //send a GET request to confirm nothing was removed
        const getRec = await request(app).get('/view-recipes/1');
        //verify that both ingredients are still there
        expect(getRec.body.ingredients.some(i => i.name === 'egg')).toBe(true)
        expect(getRec.body.ingredients.some(i => i.name === 'rice')).toBe(true)
    })
    it('DELETE /remove-ingredient/:recipeId should return 400 when request has no body', async () => {
        const res = await request(app).delete(`/remove-ingredient/1`)
        //confirm the api return a 400
        expect(res.status).toBe(400);
        //verify the error message 
        expect(res.body.message).toEqual('Ingredient name is required');
        //send a GET request to confirm nothing was removed
        const getRec = await request(app).get('/view-recipes/1');
        //verify that both ingredients are still there
        expect(getRec.body.ingredients.some(i => i.name === 'egg')).toBe(true)
        expect(getRec.body.ingredients.some(i => i.name === 'rice')).toBe(true)
    })
    it('DELETE /remove-ingredient/:recipeId should return 404 when recipes.json does not exist', async () => {
        await fs.unlink(RECIPES_FILE) //delete recipes.json only for this test
        const res = await request(app).delete(`/remove-ingredient/1`).send({ name: 'egg' })
        //confirm the api return a 404, recipes.json was deleted, so the readFile in removeIngredient fails with ENOENT
        expect(res.status).toBe(404);
        //verify the error message 
        expect(res.body.message).toEqual('No recipes found');

    })

    it('DELETE /remove-ingredient/:recipeId should return 404 when the recipe has no ingredients list', async () => {
        await fs.writeFile(RECIPES_FILE, JSON.stringify([{ id: '1', name: 'Plain Toast' }]), 'utf-8')
        const res = await request(app).delete('/remove-ingredient/1').send({ name: 'egg' })
        // 404 because || [] gives an empty list so egg not found
        expect(res.status).toBe(404);
        expect(res.body.message).toEqual('Ingredient not found in this recipe')
    })
})