const { expect } = require('chai')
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


//using describe to add test suites to group related test cases
describe('CapyCook Recipe Management API (Mocha + Chai)', () => {
    let backupData;
    // save a copy of the real data once at the start
    before(async () => {
        backupData = await fs.readFile(RECIPES_FILE, 'utf8')
    })
    // before every test reset the file to the test data
    beforeEach(async () => {
        await fs.writeFile(RECIPES_FILE, JSON.stringify(testData, null, 2), 'utf-8')
    })

    //put the real data back close the server connection after all the test completed
    after(async () => {
        await fs.writeFile(RECIPES_FILE, backupData, 'utf8')
        server.close()
    });
    it('DELETE /remove-ingredient/:recipeId should remove an optional ingredient', async () => {
        const res = await request(app).delete(`/remove-ingredient/1`).send({ name: 'egg' })
        //confirm the api return a 200 ok status
        expect(res.status).to.equal(200);
        //verify the success message 
        expect(res.body.message).to.equal('Ingredient removed successfully');
        //send a GET request to confirm the ingredient has been removed
        const getRec = await request(app).get('/view-recipes/1');
        //verify that the deleted ingredient no longer exists in the list
        expect(getRec.body.ingredients.some(i => i.name === 'egg')).to.be.false
        expect(getRec.body.ingredients.some(i => i.name === 'rice')).to.be.true
    })
    it('DELETE /remove-ingredient/:recipeId should not remove a mandatory ingredient', async () => {
        const res = await request(app).delete(`/remove-ingredient/1`).send({ name: 'rice' })
        //confirm the api return a 400
        expect(res.status).to.equal(400);
        //verify the error message 
        expect(res.body.message).to.equal('Cannot remove a mandatory ingredient');
        //send a GET request to confirm nothing was removed
        const getRec = await request(app).get('/view-recipes/1');
        //verify that both ingredients are still there
        expect(getRec.body.ingredients.some(i => i.name === 'egg')).to.be.true
        expect(getRec.body.ingredients.some(i => i.name === 'rice')).to.be.true
    })
    it('DELETE /remove-ingredient/:recipeId should return 404 when the ingredient is not in the recipe', async () => {
        const res = await request(app).delete(`/remove-ingredient/1`).send({ name: 'chicken' })
        //confirm the api return a 404
        expect(res.status).to.equal(404);
        //verify the error message 
        expect(res.body.message).to.equal('Ingredient not found in this recipe');
        //send a GET request to confirm nothing was removed
        const getRec = await request(app).get('/view-recipes/1');
        //verify that both ingredients are still there
        expect(getRec.body.ingredients.some(i => i.name === 'egg')).to.be.true
        expect(getRec.body.ingredients.some(i => i.name === 'rice')).to.be.true
    })
    it('DELETE /remove-ingredient/:recipeId should return 404 when recipe does not exist', async () => {
        const res = await request(app).delete(`/remove-ingredient/999`).send({ name: 'egg' })
        //confirm the api return a 404
        expect(res.status).to.equal(404);
        //verify the error message 
        expect(res.body.message).to.equal('Recipe not found');
        //send a GET request to confirm nothing was removed
        const getRec = await request(app).get('/view-recipes/1');
        //verify that both ingredients are still there
        expect(getRec.body.ingredients.some(i => i.name === 'egg')).to.be.true
        expect(getRec.body.ingredients.some(i => i.name === 'rice')).to.be.true
    })
    it('DELETE /remove-ingredient/:recipeId should return 400 when the ingredient name is invalid', async () => {
        const res = await request(app).delete(`/remove-ingredient/1`).send({ name: 'egg123' })
        //confirm the api return a 400
        expect(res.status).to.equal(400);
        //verify the error message 
        expect(res.body.message).to.equal('Name can only contain letters and spaces, up to 30 characters');
        //send a GET request to confirm nothing was removed
        const getRec = await request(app).get('/view-recipes/1');
        //verify that both ingredients are still there
        expect(getRec.body.ingredients.some(i => i.name === 'egg')).to.be.true
        expect(getRec.body.ingredients.some(i => i.name === 'rice')).to.be.true
    })
    it('DELETE /remove-ingredient/:recipeId should return 400 when request has no body', async () => {
        const res = await request(app).delete(`/remove-ingredient/1`)
        //confirm the api return a 400
        expect(res.status).to.equal(400);
        //verify the error message 
        expect(res.body.message).to.equal('Ingredient name is required');
        //send a GET request to confirm nothing was removed
        const getRec = await request(app).get('/view-recipes/1');
        //verify that both ingredients are still there
        expect(getRec.body.ingredients.some(i => i.name === 'egg')).to.be.true
        expect(getRec.body.ingredients.some(i => i.name === 'rice')).to.be.true
    })
    it('DELETE /remove-ingredient/:recipeId should return 404 when recipes.json does not exist', async () => {
        await fs.unlink(RECIPES_FILE) //delete recipes.json only for this test
        const res = await request(app).delete(`/remove-ingredient/1`).send({ name: 'egg' })
        //confirm the api return a 404, recipes.json was deleted, so the readFile in removeIngredient fails with ENOENT
        expect(res.status).to.equal(404);
        //verify the error message 
        expect(res.body.message).to.equal('No recipes found');

    })
    it('DELETE /remove-ingredient/:recipeId should return 404 when the recipe has no ingredients list', async () => {
        await fs.writeFile(RECIPES_FILE, JSON.stringify([{ id: '1', name: 'Plain Toast' }]), 'utf-8')
        const res = await request(app).delete('/remove-ingredient/1').send({ name: 'egg' })
        // 404 because || [] gives an empty list so egg not found
        expect(res.status).to.equal(404);
        expect(res.body.message).to.equal('Ingredient not found in this recipe')
    })
})