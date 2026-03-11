const express = require('express');
const admin = require('firebase-admin');
const { Client } = require("@googlemaps/google-maps-services-js");
require('dotenv').config();

const app = express();
app.use(express.json());
app.use(express.static('public'));

const serviceAccount = require("./firebase-service-account.json");
admin.initializeApp({ credential: admin.credential.cert(serviceAccount) });
const db = admin.firestore();

const client = new Client({});
const GOOGLE_MAPS_API_KEY = process.env.GOOGLE_MAPS_API_KEY;

// NEW: Endpoint to provide the API key to the frontend securely
app.get('/api/maps-config', (req, res) => {
    res.json({ key: GOOGLE_MAPS_API_KEY });
});

app.post('/api/get-routes', async (req, res) => {
    const { origin, destination } = req.body;
    try {
        const response = await client.directions({
            params: {
                origin,
                destination,
                mode: 'transit',
                alternatives: true,
                key: GOOGLE_MAPS_API_KEY
            }
        });

        const routes = response.data.routes.map(route => {
            const leg = route.legs[0];
            const transitStep = leg.steps.find(s => s.transit_details);
            const details = transitStep ? transitStep.transit_details : null;

            return {
                duration: leg.duration.text,
                distance: leg.distance.text,
                agency: details ? details.line.agencies[0].name : 'Public Transport',
                lineName: details ? details.line.short_name || details.line.name : 'Direct Route',
                vehicleType: details ? details.line.vehicle.type : 'BUS'
            };
        });

        await db.collection('searches').add({ origin, destination, timestamp: new Date() });
        res.json(routes);
    } catch (e) {
        res.status(500).json({ error: e.message });
    }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Server running on http://localhost:${PORT}`));