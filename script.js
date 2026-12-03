// Get weather description and icon from weather code
function getWeatherInfo(code) {
    if (code === 0) return { description: "Clear sky", icon: "☀️" };
    if (code === 1) return { description: "Mostly clear", icon: "🌤️" };
    if (code === 2) return { description: "Partly cloudy", icon: "⛅" };
    if (code === 3) return { description: "Overcast", icon: "☁️" };
    if (code === 45 || code === 48) return { description: "Fog", icon: "🌫️" };
    if (code >= 51 && code <= 57) return { description: "Drizzle", icon: "🌦️" };
    if (code >= 61 && code <= 67) return { description: "Rain", icon: "🌧️" };
    if (code >= 71 && code <= 77) return { description: "Snow", icon: "❄️" };
    if (code >= 80 && code <= 82) return { description: "Rain showers", icon: "🌧️" };
    if (code >= 85 && code <= 86) return { description: "Snow showers", icon: "🌨️" };
    if (code >= 95) return { description: "Thunderstorm", icon: "⛈️" };

    return { description: "Unknown weather", icon: "🌡️" };
}

// Find city coordinates using city name
async function getCityCoordinates(city) {

    const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1&language=en&format=json`;

    const response = await fetch(url);
    const data = await response.json();

    if (!data.results || data.results.length === 0) {
        throw new Error("City not found!");
    }
    return data.results[0];
}

// Fetch weather data using latitude and longitude
async function getWeather(latitude, longitude, cityName) {

    const url = `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&current=temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m&hourly=temperature_2m,weather_code&daily=weather_code,temperature_2m_max,temperature_2m_min&forecast_days=5&timezone=auto`;

    const response = await fetch(url);
    const data = await response.json();

    showCurrentWeather(data, cityName);
    showHourlyWeather(data);
    showDailyWeather(data);
}

// Display current weather
function showCurrentWeather(data, cityName) {

    const current = data.current;
    const weather = getWeatherInfo(current.weather_code);

    document.getElementById("city-name").textContent = cityName;

    document.getElementById("date").textContent =
        new Date(current.time).toLocaleString();

    document.getElementById("weather-icon").textContent =
        weather.icon;

    document.getElementById("temperature").textContent =
        Math.round(current.temperature_2m) + "°C";

    document.getElementById("description").textContent =
        weather.description;

    document.getElementById("feels-like").textContent =
        Math.round(current.apparent_temperature) + "°C";

    document.getElementById("humidity").textContent =
        current.relative_humidity_2m + "%";

    document.getElementById("wind").textContent =
        current.wind_speed_10m + " km/h";
}

// Display hourly forecast
function showHourlyWeather(data) {

    const container = document.getElementById("hourly-forecast");

    container.innerHTML = "";

    // Find the current hour in the hourly data
    const startIndex = data.hourly.time.indexOf(data.current.time);

    for (let i = 0; i < 6; i++) {

        const index = startIndex + i;

        const time = data.hourly.time[index];
        const temperature = data.hourly.temperature_2m[index];
        const code = data.hourly.weather_code[index];

        const weather = getWeatherInfo(code);

        const hour = new Date(time).toLocaleTimeString([], {
            hour: "numeric"
        });

        const card = document.createElement("div");

        card.className = "hour";

        card.innerHTML = `
            <p>${hour}</p>
            <p class="icon">${weather.icon}</p>
            <p>${Math.round(temperature)}°</p>
        `;

        container.appendChild(card);
    }
}

// Display 5-day forecast
function showDailyWeather(data) {

    const container = document.getElementById("daily-forecast");

    container.innerHTML = "";

    for (let i = 0; i < 5; i++) {

        const date = new Date(data.daily.time[i] + "T12:00:00");

        const dayName = i === 0
            ? "Today"
            : date.toLocaleDateString([], {
                weekday: "long"
            });

        const weather = getWeatherInfo(data.daily.weather_code[i]);

        const high = Math.round(data.daily.temperature_2m_max[i]);
        const low = Math.round(data.daily.temperature_2m_min[i]);

        const card = document.createElement("div");

        card.className = "day";

        card.innerHTML = `
            <span>${dayName}</span>
            <span class="day-icon">${weather.icon}</span>
            <span>${weather.description}</span>
            <span class="day-temperatures">${high}° / ${low}°</span>
        `;

        container.appendChild(card);
    }
}

// Handle city search
document.getElementById("search-form").addEventListener("submit", async function(event) {

    event.preventDefault();

    const city = document.getElementById("city-input").value.trim();
    const message = document.getElementById("message");

    if (city === "") return;

    message.textContent = "Loading...";

    try {

        const cityData = await getCityCoordinates(city);

        const fullName = cityData.name + ", " + cityData.country;

        await getWeather(
            cityData.latitude,
            cityData.longitude,
            fullName
        );

        message.textContent = "";

    } catch (error) {

        message.textContent = error.message;
    }
});

// Use current location
document.getElementById("location-button").addEventListener("click", function() {

    const message = document.getElementById("message");

    if (!navigator.geolocation) {
        message.textContent = "Location is not supported.";
        return;
    }

    message.textContent = "Getting location...";

    navigator.geolocation.getCurrentPosition(async function(position) {

        const latitude = position.coords.latitude;
        const longitude = position.coords.longitude;

        try {

            await getWeather(latitude, longitude, "Your location");

            message.textContent = "";

        } catch (error) {

            message.textContent = "Weather loading failed.";
        }

    }, function() {

        message.textContent = "Location permission denied.";
    });
});
// Load Kolkata weather when website opens
getWeather(22.5726, 88.3639, "Kolkata, India");