require('dotenv').config();
const express = require('express')
const cors = require('cors')
const app = express()
const admin = require("firebase-admin");

const decoded = Buffer.from(process.env.FB_SERVICE_KEY, 'base64').toString('utf8')
const serviceAccount = JSON.parse(decoded);
// const serviceAccount = require('./firebase-admin-key.json');// when u are using it without environment variables

// const jwt=require('jsonwebtoken')
// const cookieParser = require('cookie-parser')
const port = process.env.PORT || 3000;
const { MongoClient, ServerApiVersion, ObjectId } = require('mongodb');

app.use(cors())
// app.use(cors({
//     origin: ['client side base url'],
//     credentials: true
// }));
app.use(express.json());
// app.use(cookieParser());

const uri = `mongodb+srv://${process.env.DB_USER}:${process.env.DB_PASSWORD}@cluster0.yp67wht.mongodb.net/?retryWrites=true&w=majority&appName=Cluster0`;

const client = new MongoClient(uri, {
    serverApi: {
        version: ServerApiVersion.v1,
        strict: true,
        deprecationErrors: true,
    }
});

admin.initializeApp({
    credential: admin.credential.cert(serviceAccount)
});


const verifyFireBaseToken = async (req, res, next) => {
    const authHeader = req.headers?.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
        return res.status(401).send({ message: 'unauthorized access' })
    }

    const token = authHeader.split(' ')[1];

    try {
        const decoded = await admin.auth().verifyIdToken(token);
        console.log('decoded token', decoded);
        req.decoded = decoded;
        next();
    }
    catch (error) {
        return res.status(401).send({ message: 'unauthorized access' })
    }
}
const verifyTokenEmail = (req, res, next) => {
    const email = req.query.email;
    if (email !== req.decoded.email) {
        return res.status(403).message({ message: 'forbidden access' })
    }
    next();
}

async function run() {
    try {
        // await client.connect();

        const packagesCollection = client.db('packagedb').collection('package');
        const bookingsCollection = client.db('packagedb').collection('bookings');

        // app.get('/packages',verifyFireBaseToken,verifyTokenEmail, async (req, res) => {
        //     const email = req.query.email;
        //     const query = {};
        //     if (email) {
        //         query.guideEmail = email;
        //     }
        //     const cursor = packagesCollection.find(query);
        //     const result = await cursor.toArray();
        //     res.send(result);
        // });

        app.get('/packages', async (req, res) => {
            try {
                const email = req.query.email;
                const authHeader = req.headers?.authorization;

                let query = {};

                if (email) {
                    if (!authHeader || !authHeader.startsWith('Bearer ')) {
                        return res.status(401).send({ message: 'authentication required to filter by email' });
                    }

                    const token = authHeader.split(' ')[1];
                    const decoded = await admin.auth().verifyIdToken(token);

                    if (email !== decoded.email) {
                        return res.status(403).send({ message: 'forbidden access' });
                    }

                    query.guideEmail = email;
                }
                const cursor = packagesCollection.find(query);
                const result = await cursor.toArray();
                res.send(result);
            } catch (error) {
                if (error.code === 'auth/id-token-expired' || error.code === 'auth/id-token-revoked') {
                    return res.status(401).send({ message: 'token expired or revoked' });
                }
                return res.status(500).send({ message: 'server error' });
            }
        });
        app.get('/packages/:id', verifyFireBaseToken, async (req, res) => {
            const id = req.params.id;
            const query = { _id: new ObjectId(id) }
            const result = await packagesCollection.findOne(query);
            res.send(result);
        })

        app.post('/packages', verifyFireBaseToken, async (req, res) => {
            const newPackage = req.body;
            console.log(newPackage);
            const result = await packagesCollection.insertOne(newPackage);
            res.send(result);
        })
        app.patch('/packages/:id/increment-booking', verifyFireBaseToken, async (req, res) => {
            const id = req.params.id;
            try {
                const filter = { _id: new ObjectId(id) };
                const updateDoc = {
                    $inc: { booking_count: 1 }
                };

                const options = { upsert: true };

                const result = await packagesCollection.updateOne(filter, updateDoc, options);
                res.send(result);
            } catch (error) {
                console.error('Error incrementing booking count:', error);
                res.status(500).send({ error: 'Failed to increment booking count' });
            }
        });

        app.delete('/packages/:id', verifyFireBaseToken, async (req, res) => {
            const id = req.params.id;
            const result = await packagesCollection.deleteOne({ _id: new ObjectId(id) });
            res.send(result);
        });

        // bookings api
        app.get('/bookings', verifyFireBaseToken, verifyTokenEmail, async (req, res) => {
            const email = req.query.email;

            const query = {
                userEmail: email
            }
            const result = await bookingsCollection.find(query).toArray();
            res.send(result);
        });

        app.post('/bookings', verifyFireBaseToken, async (req, res) => {
            const bookings = req.body;
            console.log(bookings);
            const result = await bookingsCollection.insertOne(bookings);
            res.send(result);
        });
        app.patch('/bookings/:id', verifyFireBaseToken, async (req, res) => {
            const id = req.params.id;
            const { status } = req.body;

            try {
                const filter = { _id: new ObjectId(id) };
                const updateDoc = {
                    $set: { status: status }
                };

                const result = await bookingsCollection.updateOne(filter, updateDoc);
                res.send(result);
            } catch (error) {
                console.error('Error updating booking:', error);
                res.status(500).send({ error: 'Failed to update booking' });
            }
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