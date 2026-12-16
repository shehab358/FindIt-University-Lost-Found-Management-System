# Postman collection

Import `FindIt-local.postman_collection.json` into Postman. Set the collection variables:

- `baseUrl`: normally `http://localhost:3000`
- `adminUsername`: the `ADMIN_USERNAME` configured in the local `.env`
- `adminPassword`: the `ADMIN_PASSWORD` configured in the local `.env`

Run requests in numerical order. The valid create request stores the returned report ID in the `createdItemId` collection variable. Postman keeps the administrator session cookie after the login request. The collection deletes the created demo report near the end, so it does not leave that test record in the database.

Do not export the collection with real passwords or actual student contact information.
