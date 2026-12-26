//import the required modules and utilities
const fs = require('fs').promises;
const { removeIngredient } = require('../utils/QuekHanXiUtil')
// Mock the 'fs' module so we don't interact with the real file system.
// Instead, we simulate how readFile and writeFile should behave.
jest.mock('fs', () => ({ //in the test file whenever any code asks for fs, swap the real one for blank fakes
    //doesnt give the mock data its given later in fs.readFile.mockResolevdValue(mockData)
    promises: {
        readFile: jest.fn(), //does nothing and returns nothing for both
        writeFile: jest.fn(),
    }
}));
describe('Unit Tests for removeIngredient', () => {
    const mockData = JSON.stringify([//what the recipes.json 'file' contains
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
    ])
    //reset the mock file functions to avoid data leaking between tests
    beforeEach(() => {
        jest.resetAllMocks()
    });

    it('removeIngredient should remove an optional ingredient', async () => {

        //when code reads the file, give it the mock data, data in utils becomes the mockdata 
        fs.readFile.mockResolvedValue(mockData);
        //when code saves, pretent that it worked, await fs.writeFile in util, where the save just finishes successfully nothing is written aynwhere
        fs.writeFile.mockResolvedValue();

        const req = { params: { recipeId: '1' }, body: { name: 'egg' } };
        //mock the response
        //mockReturnThis() makes status hand back res itself
        const res = { status: jest.fn().mockReturnThis(), json: jest.fn() };
        //call removeIngredient with the req and res above
        await removeIngredient(req, res);
        //assertion
        //checks the function sets the correct HTTP status code, so the ingredient successfully removed
        expect(res.status).toHaveBeenCalledWith(200);
        //extract response
        const response = res.json.mock.calls[0][0];
        //verify the success message 

        expect(response.message).toEqual('Ingredient removed successfully');

        //validation
        expect(response.recipe.ingredients.length).toEqual(1);
        expect(response.recipe.ingredients[0].name).toEqual('rice');

        expect(fs.writeFile).toHaveBeenCalled();
    })
    it('removeIngredient should not remove a mandatory ingredient', async () => {
        fs.readFile.mockResolvedValue(mockData);

        fs.writeFile.mockResolvedValue();

        const req = { params: { recipeId: '1' }, body: { name: 'rice' } };
        const res = { status: jest.fn().mockReturnThis(), json: jest.fn() };

        await removeIngredient(req, res);

        //400 because mandatory ingredients are blocked
        expect(res.status).toHaveBeenCalledWith(400);

        const response = res.json.mock.calls[0][0];

        expect(response.message).toEqual('Cannot remove a mandatory ingredient');
        //rice is blocked so nothing should be saved
        expect(fs.writeFile).not.toHaveBeenCalled();
    })
    it('removeIngredient should not remove an ingredient not in the recipe', async () => {

        fs.readFile.mockResolvedValue(mockData);

        fs.writeFile.mockResolvedValue();

        const req = { params: { recipeId: '1' }, body: { name: 'chicken' } };
        const res = { status: jest.fn().mockReturnThis(), json: jest.fn() };

        await removeIngredient(req, res);

        expect(res.status).toHaveBeenCalledWith(404);

        const response = res.json.mock.calls[0][0];

        expect(response.message).toEqual('Ingredient not found in this recipe');
        //chicken is not in the recipe so nothing should be saved
        expect(fs.writeFile).not.toHaveBeenCalled();
    })
    it('removeIngredient should return 404 when recipe does not exist', async () => {

        fs.readFile.mockResolvedValue(mockData);

        fs.writeFile.mockResolvedValue();

        const req = { params: { recipeId: '999' }, body: { name: 'egg' } };
        const res = { status: jest.fn().mockReturnThis(), json: jest.fn() };

        await removeIngredient(req, res);
        //404 because no recipe with ID 999
        expect(res.status).toHaveBeenCalledWith(404);

        const response = res.json.mock.calls[0][0];

        expect(response.message).toEqual('Recipe not found');
        //nothing should be saved
        expect(fs.writeFile).not.toHaveBeenCalled();
    })
    it('removeIngredient should return 400 when ingredient name is empty', async () => {

        fs.readFile.mockResolvedValue(mockData);

        fs.writeFile.mockResolvedValue();

        const req = { params: { recipeId: '1' }, body: { name: '' } };
        const res = { status: jest.fn().mockReturnThis(), json: jest.fn() };

        await removeIngredient(req, res);
        //400 because no ingredient inputted
        expect(res.status).toHaveBeenCalledWith(400);

        const response = res.json.mock.calls[0][0];

        expect(response.message).toEqual('Ingredient name is required');
        //nothing should be saved since nothing is written
        expect(fs.writeFile).not.toHaveBeenCalled();
        // empty name is checked before opening the file, thus the file is never opened
        expect(fs.readFile).not.toHaveBeenCalled();
    })
    it('removeIngredient should return 400 when ingredient name is invalid', async () => {

        fs.readFile.mockResolvedValue(mockData);

        fs.writeFile.mockResolvedValue();

        const req = { params: { recipeId: '1' }, body: { name: 'egg123' } };
        const res = { status: jest.fn().mockReturnThis(), json: jest.fn() };

        await removeIngredient(req, res);
        //400 because invalid name inputted
        expect(res.status).toHaveBeenCalledWith(400);

        const response = res.json.mock.calls[0][0];

        expect(response.message).toEqual('Name can only contain letters and spaces, up to 30 characters');
        //nothing should be saved since nothing is written
        expect(fs.writeFile).not.toHaveBeenCalled();
        // invalid is checked before opening the file, thus the file is never opened
        expect(fs.readFile).not.toHaveBeenCalled();
    })
    it('removeIngredient should return 404 when recipes.json doesnt exist', async () => {
        //create a new error object
        const error = new Error('File not found')
        //ENOENT = no such file
        error.code = 'ENOENT';
        //readFile fails with this error
        fs.readFile.mockRejectedValue(error);

        fs.writeFile.mockResolvedValue();

        const req = { params: { recipeId: '1' }, body: { name: 'egg' } };
        const res = { status: jest.fn().mockReturnThis(), json: jest.fn() };

        await removeIngredient(req, res);
        //404 because recipes.json missing
        expect(res.status).toHaveBeenCalledWith(404);

        const response = res.json.mock.calls[0][0];

        expect(response.message).toEqual('No recipes found');
        //nothing should be saved since nothing is written
        expect(fs.writeFile).not.toHaveBeenCalled();

    })
    it('removeIngredient should return 500 when there is a server error', async () => {
        // if its not a no file found error, throw err in catch
        fs.readFile.mockRejectedValue(new Error('Disk Error'));

        fs.writeFile.mockResolvedValue();

        const req = { params: { recipeId: '1' }, body: { name: 'egg' } };
        const res = { status: jest.fn().mockReturnThis(), json: jest.fn() };

        await removeIngredient(req, res);

        expect(res.status).toHaveBeenCalledWith(500);

        const response = res.json.mock.calls[0][0];

        expect(response.message).toEqual('Disk Error');
        //nothing should be saved since nothing is written
        expect(fs.writeFile).not.toHaveBeenCalled();

    })
    it('removeIngredient should return 400 ingredient name is over 30 characters', async () => {

        fs.readFile.mockResolvedValue(mockData)

        fs.writeFile.mockResolvedValue();
        const req = { params: { recipeId: '1' }, body: { name: 'a'.repeat(31) } };
        const res = { status: jest.fn().mockReturnThis(), json: jest.fn() };

        await removeIngredient(req, res);
        //400 because name is over 30 characters
        expect(res.status).toHaveBeenCalledWith(400);

        const response = res.json.mock.calls[0][0];

        expect(response.message).toEqual('Name can only contain letters and spaces, up to 30 characters');
        //nothing should be saved since nothing is written
        expect(fs.writeFile).not.toHaveBeenCalled();

        expect(fs.readFile).not.toHaveBeenCalled();
    })
    it('removeIngredient should accept a name of exactly 30 characters', async () => {

        fs.readFile.mockResolvedValue(mockData)

        fs.writeFile.mockResolvedValue();
        const req = { params: { recipeId: '1' }, body: { name: 'a'.repeat(30) } };
        const res = { status: jest.fn().mockReturnThis(), json: jest.fn() };

        await removeIngredient(req, res);
        //404 because the 30 letter name passed the checks, it just is not in the recipe
        expect(res.status).toHaveBeenCalledWith(404);

        const response = res.json.mock.calls[0][0];

        expect(response.message).toEqual('Ingredient not found in this recipe');
        expect(fs.writeFile).not.toHaveBeenCalled();
        //prove that file was opened, so it got past the name checks
        expect(fs.readFile).toHaveBeenCalled();


    })
    it('removeIngredient should return 404 when the recipe has no ingredients list', async () => {

        fs.readFile.mockResolvedValue(JSON.stringify([
            //no ingredients list, therefore gives an [], nothing is found
            { id: '1', name: 'Plain Toast' }
        ]));

        fs.writeFile.mockResolvedValue();

        const req = { params: { recipeId: '1' }, body: { name: 'egg' } };
        const res = { status: jest.fn().mockReturnThis(), json: jest.fn() };

        await removeIngredient(req, res);
        //404 becasue there is no ingredients list
        expect(res.status).toHaveBeenCalledWith(404);

        const response = res.json.mock.calls[0][0];

        expect(response.message).toEqual('Ingredient not found in this recipe');

        expect(fs.writeFile).not.toHaveBeenCalled();
    })
    it('removeIngredient should return 404 when an ingredient in the recipe has no name', async () => {

        fs.readFile.mockResolvedValue(JSON.stringify([
            //ingredient has no name
            { id: '1', name: 'Plain Toast', ingredients: [{ quantity: 1, unit: 'pcs', mandatory: false }] }
        ]));

        fs.writeFile.mockResolvedValue();

        const req = { params: { recipeId: '1' }, body: { name: 'egg' } };
        const res = { status: jest.fn().mockReturnThis(), json: jest.fn() };

        await removeIngredient(req, res);
        //ingredient has no name so || '' treats it as empty text which doesnt match egg
        expect(res.status).toHaveBeenCalledWith(404);

        const response = res.json.mock.calls[0][0];

        expect(response.message).toEqual('Ingredient not found in this recipe');
        
        expect(fs.writeFile).not.toHaveBeenCalled();
    })
    it('removeIngredient should return 400 when request has no body', async () => {

        fs.readFile.mockResolvedValue(mockData);

        fs.writeFile.mockResolvedValue();

        const req = { params: { recipeId: '1' } };
        const res = { status: jest.fn().mockReturnThis(), json: jest.fn() };

        await removeIngredient(req, res);
        //400 because no body inputted, turns name in to empty text
        expect(res.status).toHaveBeenCalledWith(400);

        const response = res.json.mock.calls[0][0];

        expect(response.message).toEqual('Ingredient name is required');
        //nothing should be saved since nothing is written
        expect(fs.writeFile).not.toHaveBeenCalled();
        // empty name is checked before opening the file, thus the file is never opened
        expect(fs.readFile).not.toHaveBeenCalled();
    })

})
