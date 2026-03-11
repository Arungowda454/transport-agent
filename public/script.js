let map;
let directionsService;
let directionsRenderer;
let isSignUp = false;

/**
 * SECURITY: This function fetches the API key from your Node.js backend
 * and dynamically injects the Google Maps script into the HTML.
 */
async function loadGoogleMaps() {
    try {
        const response = await fetch('/api/maps-config');
        const data = await response.json();
        
        if (!data.key) {
            console.error("API Key not found in server response.");
            return;
        }

        const script = document.createElement('script');
        script.src = `https://maps.googleapis.com/maps/api/js?key=${data.key}&callback=initMap`;
        script.async = true;
        script.defer = true;
        document.head.appendChild(script);
    } catch (error) {
        console.error("Could not load Google Maps API key from backend:", error);
    }
}

// Initialize the loading process immediately
loadGoogleMaps();

function enterApp() {
    const welcome = document.getElementById('welcome-screen');
    const login = document.getElementById('login-screen');
    welcome.style.opacity = '0';
    setTimeout(() => {
        welcome.style.display = 'none';
        login.style.display = 'flex';
        setTimeout(() => login.style.opacity = '1', 50);
    }, 500);
}

function toggleAuth() {
    isSignUp = !isSignUp;
    const title = document.getElementById('auth-title');
    const submitBtn = document.getElementById('auth-submit');
    const toggleText = document.getElementById('toggle-text');
    const forgotLink = document.getElementById('forgot-link');

    if (isSignUp) {
        title.innerText = "Sign Up";
        submitBtn.innerText = "CREATE ACCOUNT";
        toggleText.innerHTML = `Already have an account? <span class="sign-up" onclick="toggleAuth()">Sign in</span>`;
        forgotLink.style.visibility = "hidden";
    } else {
        title.innerText = "Sign In";
        submitBtn.innerText = "LOGIN";
        toggleText.innerHTML = `Don't have an Account? <span class="sign-up" onclick="toggleAuth()">Sign up</span>`;
        forgotLink.style.visibility = "visible";
    }
}

function handleLogin() {
    const emailEl = document.getElementById('email');
    const passEl = document.getElementById('password');

    if (!emailEl.checkValidity() || !passEl.checkValidity()) {
        emailEl.reportValidity() || passEl.reportValidity();
        return;
    }

    const login = document.getElementById('login-screen');
    const app = document.getElementById('main-app');
    login.style.opacity = '0';
    setTimeout(() => {
        login.style.display = 'none';
        app.style.display = 'flex';
        setTimeout(() => {
            app.style.opacity = '1';
            if (!map) {
                initMap();
            } else {
                google.maps.event.trigger(map, "resize");
                map.setCenter({ lat: 12.9716, lng: 77.5946 });
            }
        }, 50);
    }, 500);
}

function initMap() {
    const mapDiv = document.getElementById("map");
    if (!mapDiv) return;

    map = new google.maps.Map(mapDiv, {
        center: { lat: 12.9716, lng: 77.5946 },
        zoom: 12,
        styles: [
            { elementType: "geometry", stylers: [{ color: "#242f3e" }] },
            { elementType: "labels.text.stroke", stylers: [{ color: "#242f3e" }] },
            { elementType: "labels.text.fill", stylers: [{ color: "#746855" }] },
            {
                featureType: "administrative.locality",
                elementType: "labels.text.fill",
                stylers: [{ color: "#d59563" }, { visibility: "on" }]
            },
            {
                featureType: "poi",
                elementType: "labels.text.fill",
                stylers: [{ color: "#d59563" }]
            },
            {
                featureType: "road",
                elementType: "geometry",
                stylers: [{ color: "#38414e" }]
            },
            {
                featureType: "water",
                elementType: "geometry",
                stylers: [{ color: "#17263c" }]
            }
        ]
    });

    directionsService = new google.maps.DirectionsService();
    directionsRenderer = new google.maps.DirectionsRenderer();
    directionsRenderer.setMap(map);
}

async function findRoutes() {
    const originInput = document.getElementById('origin');
    const destInput = document.getElementById('destination');

    if (!originInput.checkValidity() || !destInput.checkValidity()) {
        originInput.reportValidity() || destInput.reportValidity();
        return;
    }

    const origin = originInput.value;
    const destination = destInput.value;
    const resultsDiv = document.getElementById('results');

    resultsDiv.innerHTML = "<p style='color:white'>Searching BMTC & Metro...</p>";

    try {
        const response = await fetch('/api/get-routes', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ origin, destination })
        });
        const data = await response.json();
        resultsDiv.innerHTML = "";

        data.forEach((route, index) => {
            const div = document.createElement('div');
            div.className = 'route-card';
            let icon = route.vehicleType === "SUBWAY" ? "🚇" : "🚌";
            div.innerHTML = `
                <div class="route-header">
                    <span>${icon}</span>
                    <div>
                        <strong>${route.agency}</strong><br>
                        <small>${route.lineName} - ${route.duration}</small>
                    </div>
                </div>
                <button class="nav-btn" onclick="navigatePath('${origin}', '${destination}', ${index})">Navigate</button>
            `;
            resultsDiv.appendChild(div);
        });
    } catch (e) { 
        resultsDiv.innerHTML = "<p style='color:red'>Error fetching routes.</p>"; 
    }
}

function navigatePath(origin, destination, index) {
    directionsService.route({
        origin: origin,
        destination: destination,
        travelMode: google.maps.TravelMode.TRANSIT
    }, (result, status) => {
        if (status === 'OK') {
            directionsRenderer.setDirections(result);
        } else {
            alert("Directions request failed due to " + status);
        }
    });
}