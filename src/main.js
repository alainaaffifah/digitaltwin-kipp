
import * as Cesium from 'cesium';
import 'cesium/Build/Cesium/Widgets/widgets.css';
import './style.css';

Cesium.Ion.defaultAccessToken = import.meta.env.VITE_CESIUM_ION_TOKEN;

const latitude = -0.9722;
const longitude = 116.7080;

let viewer = null;
let buildings = null;
let terrain = null;
let orthoLayer = null;
let latestEnvironmentData = null;

let buildingBoundingSphere = null;

// ==============================
// DASHBOARD
// ==============================

document.querySelector('#app').innerHTML = `
  <div id="cesiumContainer"></div>

  <header class="topbar">
    <div class="brand">
      <div class="brand-icon">IKN</div>
      <div>
        <h1>Digital Twin KIPP</h1>
        <p>GEOSPATIAL MONITORING PLATFORM</p>
      </div>
    </div>
    <div class="topbar-right">
      <span class="live-indicator"></span>
      <span>3D Visualization</span>
    </div>
  </header>

  <aside id="info" class="dashboard-panel">
    <div class="panel-heading">
      <div>
        <span class="eyebrow">PROJECT OVERVIEW</span>
        <h2>Kawasan Inti Pusat Pemerintahan</h2>
        <p>IKN · Kalimantan Timur</p>
      </div>
    </div>

    <div class="dashboard-status">
      <span class="status-dot"></span>
      <span id="status">Memuat data...</span>
    </div>

    <section class="dashboard-section">
      <div class="section-heading">
        <h3>Statistik Bangunan</h3>
        <span class="section-tag">3D ASSETS</span>
      </div>

      <div class="stat-card main-stat">
        <span>Total Bangunan</span>
        <strong id="totalBangunan">0</strong>
        <small>Objek bangunan terpetakan</small>
      </div>

      <div class="stat-grid">
        <div class="stat-card">
          <span>Rata-rata Tinggi</span>
          <strong id="rataTinggi">0 m</strong>
        </div>
        <div class="stat-card">
          <span>Tertinggi</span>
          <strong id="tinggiMaks">0 m</strong>
        </div>
        <div class="stat-card">
          <span>Terendah</span>
          <strong id="tinggiMin">0 m</strong>
        </div>
        <div class="stat-card">
          <span>Model 3D</span>
          <strong id="modelStatus">Aktif</strong>
        </div>
      </div>
    </section>

    <section class="dashboard-section">
      <div class="section-heading"><h3>Informasi Peta</h3></div>
      <div class="info-item"><span>Terrain</span><strong>DTM 3D</strong></div>
      <div class="info-item"><span>Visualisasi</span><strong>CesiumJS</strong></div>
      <div class="info-item"><span>Objek bangunan</span><strong>GeoJSON</strong></div>
      <div class="info-item"><span>Citra</span><strong>Orthophoto XYZ</strong></div>
    </section>

    <section class="dashboard-section">
      <div class="section-heading">
        <h3>Kontrol Navigasi</h3>
        <span class="section-tag">CAMERA</span>
      </div>

      <div class="navigation-controls">
        <button class="navigation-button primary" id="zoomArea">
          <span>⌖</span>
          Zoom to Area
        </button>

        <button class="navigation-button" id="zoomBuildings">
          <span>▦</span>
          Zoom to Buildings
        </button>

        <button class="navigation-button" id="zoomOrtho">
          <span>▧</span>
          Zoom to Orthophoto
        </button>

        <button class="navigation-button reset-button" id="resetView">
          <span>↺</span>
          Reset View
        </button>
      </div>
    </section>

    <section class="dashboard-section">
      <div class="section-heading">
        <h3>Kontrol Layer</h3>
        <span class="section-tag">MAP LAYERS</span>
      </div>

      <label class="layer-item">
        <input type="checkbox" id="orthoToggle" checked>
        <span>Orthophoto</span>
      </label>

      <label class="layer-item">
        <input type="checkbox" id="terrainToggle" checked>
        <span>Terrain 3D</span>
      </label>

      <label class="layer-item">
        <input type="checkbox" id="buildingToggle" checked>
        <span>Bangunan 3D</span>
      </label>
    </section>

    <section class="dashboard-section">
      <div class="section-heading">
        <h3>Monitoring Lingkungan</h3>
        <span class="section-tag">LIVE DATA</span>
      </div>

      <div class="stat-card main-stat">
        <span>Suhu Udara</span>
        <strong id="temperature">-- °C</strong>
        <small>Temperatur udara 2 meter</small>
      </div>

      <div class="stat-grid">
        <div class="stat-card">
          <span>Kelembapan</span>
          <strong id="humidity">-- %</strong>
        </div>
        <div class="stat-card">
          <span>Curah Hujan</span>
          <strong id="rainfall">-- mm</strong>
        </div>
        <div class="stat-card">
          <span>Kecepatan Angin</span>
          <strong id="wind">-- km/jam</strong>
        </div>
        <div class="stat-card">
          <span>PM2.5</span>
          <strong id="pm25">-- µg/m³</strong>
        </div>
        <div class="stat-card">
          <span>PM10</span>
          <strong id="pm10">-- µg/m³</strong>
        </div>
        <div class="stat-card">
          <span>US AQI</span>
          <strong id="aqi">--</strong>
        </div>
      </div>

      <p id="apiUpdate" class="api-update">Menunggu data API...</p>
    </section>

    <div class="panel-footer">
      DIGITAL TWIN KIPP IKN
      <span>GEOSPATIAL WEB APPLICATION</span>
    </div>
  </aside>

  <div id="environmentHud" class="environment-hud">
    <div class="environment-hud-header">
      <div class="environment-icon">TEMP</div>
      <div>
        <span class="environment-kicker">ENVIRONMENTAL MONITORING</span>
        <span class="environment-location">KIPP IKN · LIVE DATA</span>
      </div>
      <span class="environment-live">LIVE</span>
    </div>

    <div class="environment-main">
      <div>
        <span class="environment-caption">SUHU UDARA SAAT INI</span>
        <div class="environment-temperature" id="hudTemperature">--°</div>
        <span class="environment-unit">Celsius</span>
      </div>
      <div class="environment-divider"></div>
      <div class="environment-aqi">
        <span class="environment-caption">AIR QUALITY INDEX</span>
        <strong id="hudAqi">--</strong>
        <span>US AQI</span>
      </div>
    </div>

    <div class="environment-bottom">
      <div><span>KELEMBAPAN</span><strong id="hudHumidity">--%</strong></div>
      <div><span>KECEPATAN ANGIN</span><strong id="hudWind">-- km/jam</strong></div>
      <div><span>PM2.5</span><strong id="hudPm25">-- µg/m³</strong></div>
    </div>

    <div class="environment-source">
      Data diperbarui otomatis setiap 15 menit
    </div>
  </div>
`;

// ==============================
// FUNGSI NAVIGASI KAMERA
// ==============================

// Zoom ke seluruh area bangunan dengan titik pusat yang sama
function flyToArea() {
  if (!viewer || !buildingBoundingSphere) return;

  viewer.camera.flyToBoundingSphere(
    buildingBoundingSphere,
    {
      duration: 2,
      offset: new Cesium.HeadingPitchRange(
        Cesium.Math.toRadians(0),
        Cesium.Math.toRadians(-45),
        Math.max(buildingBoundingSphere.radius * 3, 1500)
      )
    }
  );
}

// Zoom lebih dekat ke kumpulan bangunan
function flyToBuildings() {
  if (!viewer || !buildingBoundingSphere) return;

  viewer.camera.flyToBoundingSphere(
    buildingBoundingSphere,
    {
      duration: 2,
      offset: new Cesium.HeadingPitchRange(
        Cesium.Math.toRadians(0),
        Cesium.Math.toRadians(-40),
        Math.max(buildingBoundingSphere.radius * 1.8, 300)
      )
    }
  );
}

// Zoom lebih tinggi untuk melihat area orthophoto
function flyToOrthophoto() {
  if (!viewer || !buildingBoundingSphere) return;

  viewer.camera.flyToBoundingSphere(
    buildingBoundingSphere,
    {
      duration: 2,
      offset: new Cesium.HeadingPitchRange(
        Cesium.Math.toRadians(0),
        Cesium.Math.toRadians(-70),
        Math.max(buildingBoundingSphere.radius * 5, 2000)
      )
    }
  );
}

// Reset kembali ke tampilan area proyek
function resetCamera() {
  flyToArea();
}

// ==============================
// API LINGKUNGAN
// ==============================

async function loadEnvironmentalData() {
  const updateElement = document.querySelector('#apiUpdate');

  try {
    updateElement.textContent = 'Mengambil data dari API...';

    const weatherURL =
      `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&current=temperature_2m,relative_humidity_2m,precipitation,wind_speed_10m&timezone=Asia%2FJakarta`;

    const airURL =
      `https://air-quality-api.open-meteo.com/v1/air-quality?latitude=${latitude}&longitude=${longitude}&current=pm2_5,pm10,us_aqi&timezone=Asia%2FJakarta`;

    const [weatherResponse, airResponse] = await Promise.all([
      fetch(weatherURL),
      fetch(airURL)
    ]);

    if (!weatherResponse.ok || !airResponse.ok) {
      throw new Error('API tidak memberikan respons berhasil.');
    }

    const weatherData = await weatherResponse.json();
    const airData = await airResponse.json();

    const weather = weatherData.current;
    const air = airData.current;

    if (!weather || !air) {
      throw new Error('Data lingkungan belum tersedia.');
    }

    latestEnvironmentData = {
      temperature: weather.temperature_2m,
      humidity: weather.relative_humidity_2m,
      rainfall: weather.precipitation,
      wind: weather.wind_speed_10m,
      pm25: air.pm2_5,
      pm10: air.pm10,
      aqi: air.us_aqi
    };

    document.querySelector('#temperature').textContent =
      `${weather.temperature_2m} °C`;

    document.querySelector('#humidity').textContent =
      `${weather.relative_humidity_2m} %`;

    document.querySelector('#rainfall').textContent =
      `${weather.precipitation} mm`;

    document.querySelector('#wind').textContent =
      `${weather.wind_speed_10m} km/jam`;

    document.querySelector('#pm25').textContent =
      `${air.pm2_5} µg/m³`;

    document.querySelector('#pm10').textContent =
      `${air.pm10} µg/m³`;

    document.querySelector('#aqi').textContent = air.us_aqi;

    updateEnvironmentHud();

    updateElement.textContent =
      `Pembaruan terakhir: ${new Date().toLocaleString('id-ID', {
        timeZone: 'Asia/Jakarta'
      })} WIB`;

    console.log('Data cuaca:', weatherData);
    console.log('Data kualitas udara:', airData);

  } catch (error) {
    console.error('Kesalahan API lingkungan:', error);

    updateElement.textContent =
      'Gagal mengambil data API. Akan dicoba kembali.';
  }
}

function updateEnvironmentHud() {
  if (!latestEnvironmentData) return;

  const data = latestEnvironmentData;

  document.querySelector('#hudTemperature').textContent =
    `${data.temperature}°`;

  document.querySelector('#hudAqi').textContent = data.aqi;

  document.querySelector('#hudHumidity').textContent =
    `${data.humidity}%`;

  document.querySelector('#hudWind').textContent =
    `${data.wind} km/jam`;

  document.querySelector('#hudPm25').textContent =
    `${data.pm25} µg/m³`;
}

// ==============================
// CESIUM
// ==============================

async function initCesium() {
  const statusElement = document.querySelector('#status');

  try {
    // ==========================
    // TERRAIN
    // ==========================

    statusElement.textContent = 'Memuat terrain DTM...';

    terrain = await Cesium.CesiumTerrainProvider.fromIonAssetId(
      6244271
    );

    viewer = new Cesium.Viewer('cesiumContainer', {
      terrainProvider: terrain,
      baseLayerPicker: false,
      animation: false,
      timeline: false,
      geocoder: false,
      homeButton: true,
      sceneModePicker: true,
      navigationHelpButton: true,
      infoBox: true,
      selectionIndicator: true
    });

    viewer.scene.globe.maximumScreenSpaceError = 4;
    viewer.scene.globe.tileCacheSize = 100;

    // ==========================
    // ORTHOPHOTO
    // ==========================

    orthoLayer = viewer.imageryLayers.addImageryProvider(
      new Cesium.UrlTemplateImageryProvider({
        url: '/ortho/{z}/{x}/{y}.png',
        tilingScheme: new Cesium.WebMercatorTilingScheme()
      })
    );

    orthoLayer.alpha = 1;
    orthoLayer.show = true;

    orthoLayer.imageryProvider.errorEvent.addEventListener((error) => {
      console.error('Kesalahan tile orthophoto:', error);
    });

    document.querySelector('#orthoToggle').addEventListener(
      'change',
      (event) => {
        orthoLayer.show = event.target.checked;
      }
    );

    // ==========================
    // GEOJSON BANGUNAN
    // ==========================

    statusElement.textContent = 'Memuat bangunan...';

    buildings = await Cesium.GeoJsonDataSource.load(
      '/data/bangunan_ikn_wgs84.geojson',
      {
        clampToGround: false
      }
    );

    viewer.dataSources.add(buildings);

    let jumlah = 0;
    let totalTinggi = 0;
    let tinggiMaks = 0;
    let tinggiMin = Infinity;

    const positions = [];
    const buildingData = [];

    // ==========================
    // MEMBACA POLYGON BANGUNAN
    // ==========================

    buildings.entities.values.forEach((entity) => {
      if (!entity.polygon) return;

      const nama =
        entity.properties?.nama?.getValue() ?? 'Tanpa nama';

      const jenis =
        entity.properties?.jenis?.getValue() ?? 'Tidak diketahui';

      let tinggi = Number(
        entity.properties?.tinggi_m?.getValue() ?? 5
      );

      if (!Number.isFinite(tinggi) || tinggi <= 0) {
        tinggi = 5;
      }

      entity.name = String(nama);

      entity.description = `
        <table class="cesium-infoBox-defaultTable">
          <tr><th>Nama Bangunan</th><td>${nama}</td></tr>
          <tr><th>Jenis</th><td>${jenis}</td></tr>
          <tr><th>Tinggi</th><td>${tinggi} m</td></tr>
        </table>
      `;

      entity.polygon.material =
        Cesium.Color.YELLOW.withAlpha(0.85);

      entity.polygon.outline = true;
      entity.polygon.outlineColor = Cesium.Color.BLACK;

      const hierarchy = entity.polygon.hierarchy.getValue(
        Cesium.JulianDate.now()
      );

      if (hierarchy && hierarchy.positions.length > 0) {
        positions.push(...hierarchy.positions);

        const cartographics = hierarchy.positions.map(
          (position) => Cesium.Cartographic.fromCartesian(position)
        );

        const centerLongitude =
          cartographics.reduce(
            (sum, position) => sum + position.longitude, 0
          ) / cartographics.length;

        const centerLatitude =
          cartographics.reduce(
            (sum, position) => sum + position.latitude, 0
          ) / cartographics.length;

        buildingData.push({
          entity,
          tinggi,
          center: new Cesium.Cartographic(
            centerLongitude,
            centerLatitude
          )
        });
      }

      totalTinggi += tinggi;
      tinggiMaks = Math.max(tinggiMaks, tinggi);
      tinggiMin = Math.min(tinggiMin, tinggi);

      jumlah++;
    });

    // ==========================
    // SAMPLING ELEVASI DTM
    // ==========================

    statusElement.textContent =
      'Menyesuaikan elevasi bangunan dengan DTM...';

    if (buildingData.length > 0) {
      const samplePositions = buildingData.map(
        (item) => item.center
      );

      await Cesium.sampleTerrainMostDetailed(
        terrain,
        samplePositions
      );

      buildingData.forEach((item) => {
        const groundHeight = item.center.height;

        if (!Number.isFinite(groundHeight)) {
          console.warn(
            'Elevasi terrain tidak tersedia:',
            item.entity.name
          );
          return;
        }

        item.entity.polygon.height = groundHeight;

        item.entity.polygon.extrudedHeight =
          groundHeight + item.tinggi;

        console.log('Elevasi bangunan:', {
          nama: item.entity.name,
          elevasiTanah: groundHeight,
          tinggiBangunan: item.tinggi,
          elevasiAtap: groundHeight + item.tinggi
        });
      });
    }

    // ==========================
    // STATISTIK BANGUNAN
    // ==========================

    document.querySelector('#totalBangunan').textContent =
      jumlah;

    document.querySelector('#rataTinggi').textContent =
      jumlah
        ? `${(totalTinggi / jumlah).toFixed(2)} m`
        : '0 m';

    document.querySelector('#tinggiMaks').textContent =
      jumlah
        ? `${tinggiMaks.toFixed(2)} m`
        : '0 m';

    document.querySelector('#tinggiMin').textContent =
      jumlah
        ? `${tinggiMin.toFixed(2)} m`
        : '0 m';

    // ==========================
    // KONTROL TERRAIN
    // ==========================

    document.querySelector('#terrainToggle').addEventListener(
      'change',
      (event) => {
        viewer.terrainProvider = event.target.checked
          ? terrain
          : new Cesium.EllipsoidTerrainProvider();
      }
    );

    // ==========================
    // KONTROL BANGUNAN
    // ==========================

    document.querySelector('#buildingToggle').addEventListener(
      'change',
      (event) => {
        buildings.show = event.target.checked;
      }
    );

    // ==========================
    // HITUNG BATAS AREA BANGUNAN
    // ==========================

    if (positions.length > 0) {
      buildingBoundingSphere =
        Cesium.BoundingSphere.fromPoints(positions);

      console.log('Bounding sphere area:', {
        center: buildingBoundingSphere.center,
        radius: buildingBoundingSphere.radius
      });

      // Tampilan awal menggunakan fungsi Zoom to Area
      flyToArea();

    } else {
      console.warn(
        'Tidak ditemukan koordinat polygon bangunan.'
      );
    }

    // ==========================
    // EVENT TOMBOL NAVIGASI
    // ==========================

    document.querySelector('#zoomArea').addEventListener(
      'click',
      flyToArea
    );

    document.querySelector('#zoomBuildings').addEventListener(
      'click',
      flyToBuildings
    );

    document.querySelector('#zoomOrtho').addEventListener(
      'click',
      flyToOrthophoto
    );

    document.querySelector('#resetView').addEventListener(
      'click',
      resetCamera
    );

    statusElement.textContent =
      `${jumlah} bangunan berhasil dimuat`;

    console.log('Jumlah bangunan:', jumlah);
    console.log('Jumlah posisi polygon:', positions.length);

  } catch (error) {
    console.error('Kesalahan inisialisasi Cesium:', error);

    statusElement.textContent =
      'Gagal memuat data. Periksa Console.';
  }
}

// ==============================
// JALANKAN APLIKASI
// ==============================

initCesium();

loadEnvironmentalData();

setInterval(
  loadEnvironmentalData,
  15 * 60 * 1000
);
