// Configure real-time API providers here
// Add your own API keys for traffic/population providers as needed.
const DashboardConfig = {
  weather: {
    provider: 'open-meteo'
  },
  traffic: {
    provider: 'tomtom',
    tomtomApiKey: '' // add your TomTom Traffic API key here
  },
  population: {
    provider: 'geonames',
    geonamesUsername: 'demo' // replace with your GeoNames username for more requests
  }
};