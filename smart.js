// Lightweight mock data generator for the dashboard
(function(global){
  const bbox = { // arbitrary city bounds (lat,lng)
    north: 14.710, south: 14.640, west: 121.000, east: 121.080
  };

  function rand(min, max){ return Math.random()*(max-min)+min }

  function generateTrafficSeries(hours=24){
    const now = Date.now();
    const labels = [];
    const data = [];
    for(let i=hours-1;i>=0;i--){
      labels.push(i+ 'h');
      data.push(Math.round(40 + Math.sin(i/3)*20 + rand(-8,12)));
    }
    return {labels:labels.reverse(),data:data.reverse()};
  }

  function generateIncidents(count=120){
    const types = ['Theft','Assault','Vandalism','Burglary','Accident'];
    const points = [];
    for(let i=0;i<count;i++){
      points.push({
        id: i+1,
        type: types[Math.floor(rand(0,types.length))],
        severity: Math.ceil(rand(1,4)),
        lat: rand(bbox.south,bbox.north),
        lng: rand(bbox.west,bbox.east),
        timestamp: Date.now() - Math.floor(rand(0,1000*60*60*24))
      });
    }
    return points;
  }

  function generateFloodSensors(){
    return [
      {loc:'Riverside',level:rand(0.5,3.0)},
      {loc:'Downtown',level:rand(0.2,2.0)},
      {loc:'Lakeshore',level:rand(0.1,1.2)}
    ];
  }

  function generateRainfallSeries(hours=24){
    const labels = [];
    const data = [];
    for(let i=hours-1;i>=0;i--){
      labels.push(i+'h');
      data.push(parseFloat((Math.max(0, Math.sin(i/4)*4 + rand(-1.5,2))).toFixed(2)));
    }
    return { labels: labels.reverse(), data: data.reverse() };
  }

  function generateEmergencyCalls(count=40){
    const types = ['Medical', 'Fire', 'Police', 'Rescue', 'Utility'];
    const calls = [];
    for(let i=0;i<count;i++){
      calls.push({
        id: `E${1000+i}`,
        type: types[Math.floor(rand(0,types.length))],
        priority: Math.ceil(rand(1,4)),
        lat: rand(bbox.south,bbox.north),
        lng: rand(bbox.west,bbox.east),
        timestamp: Date.now() - Math.floor(rand(0,1000*60*45))
      });
    }
    return calls;
  }

  function estimateRisk(floodSensors, rainfallSeries, incidents, populationPoints){
    const populationWeight = populationPoints.length > 0 ? 1 : 0;
    return floodSensors.map((sensor,index)=>{
      const severity = sensor.level / 3;
      const rainAvg = rainfallSeries.data.reduce((sum,v)=>sum+v,0) / rainfallSeries.data.length;
      const incidentScore = Math.min(1, incidents.filter(i=>Math.abs(i.lat - sensor.lat) < 0.02 && Math.abs(i.lng - sensor.lng) < 0.02).length / 4);
      const popScore = Math.min(1, populationPoints.length / 250);
      const score = Math.min(1, severity*0.45 + (rainAvg/6)*0.25 + incidentScore*0.15 + popScore*0.15);
      const lat = sensor.lat || rand(bbox.south,bbox.north);
      const lng = sensor.lng || rand(bbox.west,bbox.east);
      return [lat, lng, score];
    }).concat(populationPoints.slice(0,40).map(p=>[p[0], p[1], 0.12]));
  }

  function generatePopulationPoints(count=200){
    const pts = [];
    for(let i=0;i<count;i++) pts.push([rand(bbox.south,bbox.north), rand(bbox.west,bbox.east), rand(0.2,1.0)]);
    return pts;
  }

  global.MockData = {
    generateTrafficSeries,
    generateIncidents,
    generateFloodSensors,
    generateRainfallSeries,
    generateEmergencyCalls,
    generatePopulationPoints,
    estimateRisk,
    bbox
  };
})(window);