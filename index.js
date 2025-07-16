require('dotenv').config();
const express = require('express')
const cors = require('cors')
const app = express()
// const jwt=require('jsonwebtoken')
const cookieParser = require('cookie-parser')
const port = process.env.PORT || 3000;
const { MongoClient, ServerApiVersion, ObjectId } = require('mongodb');


app.use(cors())
// app.use(cors({
//     origin: ['client side base url'],
//     credentials: true
// }));
app.use(express.json());
app.use(cookieParser());

const uri = `mongodb+srv://${process.env.DB_USER}:${process.env.DB_PASSWORD}@cluster0.yp67wht.mongodb.net/?retryWrites=true&w=majority&appName=Cluster0`;
// Create a MongoClient with a MongoClientOptions object to set the Stable API version
const client = new MongoClient(uri, {
    serverApi: {
        version: ServerApiVersion.v1,
        strict: true,
        deprecationErrors: true,
    }
});
async function run() {
    try {
// await client.connect();

        const packagesCollection = client.db('packagedb').collection('package');
        const bookingsCollection = client.db('packagedb').collection('bookings');


        app.get('/packages', async (req, res) => {

            const email = req.query.email;
            const query = {};
            if (email) {
                query.guide_email = email;
            }

            const cursor = packagesCollection.find(query);
            const result = await cursor.toArray();
            // const result = await packagesCollection.find().toArray();
            res.send(result);
        });
        app.get('/packages/:id', async (req, res) => {
            const id = req.params.id;
            const query = { _id: new ObjectId(id) }
            const result = await packagesCollection.findOne(query);
            res.send(result);
        })


        app.post('/packages', async (req, res) => {
            const newPackage = req.body;
            console.log(newPackage);
            const result = await packagesCollection.insertOne(newPackage);
            res.send(result);
        })


        // bookings api
        app.get('/bookings', async (req, res) => {
            const email = req.query.email;

            const query = {
                buyer_email : email
            }
            const result = await bookingsCollection.find(query).toArray();

            // bad way to aggregate data
            // for (const booking of result) {
            //     const jobId = application.jobId;
            //     const jobQuery = { _id: new ObjectId(jobId) }
            //     const job = await jobsCollection.findOne(jobQuery);
            //     application.company = job.company
            //     application.title = job.title
            //     application.company_logo = job.company_logo
            // }

            res.send(result);
        });

        app.post('/bookings', async (req, res) => {
            const bookings = req.body;
            console.log(bookings);
            const result = await bookingsCollection.insertOne(bookings);
            res.send(result);
        });


        // Connect the client to the server	(optional starting in v4.7)
        // await client.connect();
        // Send a ping to confirm a successful connection
        // await client.db("admin").command({ ping: 1 });
        console.log("Pinged your deployment. You successfully connected to MongoDB!");
    } finally {
        // Ensures that the client will close when you finish/error
        // await client.close();
    }
}
run().catch(console.dir);


app.get('/', (req, res) => {
    res.send('Tour Cooking')
});

app.listen(port, () => {
    console.log(`Tour package Booking Management API listening on port ${port}`)
});