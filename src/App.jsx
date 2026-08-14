import { useEffect, useState } from "react";
import axios from "axios";

const BACKEND_URL =
  "https://e7dca3c0-b882-4df9-b794-58b81ca9e6f3-00-rsxlobw00zvr.pike.replit.dev";

function App() {
  const [weather, setWeather] = useState(null);

  useEffect(() => {
    axios
      .get(`${BACKEND_URL}/api/weather/Chennai`)
      .then((res) => setWeather(res.data));
  }, []);

  return (
    <div style={{ padding: 20 }}>
      <h1>CityShield AI</h1>
      {weather ? (
        <p>Live temp in Chennai: {weather.main?.temp}°C</p>
      ) : (
        <p>Loading...</p>
      )}
    </div>
  );
}

export default App;
