import React, { useState, useEffect } from "react";
import {
  Search, Globe2, Layers3, MapPin, Satellite,
  Compass, Settings, Crosshair, Image as ImageIcon,
  X, ExternalLink, Info
} from "lucide-react";

import Earth from "./components/Earth";
const CesiumEarth = React.lazy(() => import("./components/CesiumEarth"));
import "./App.css";

const descriptions = {
  "Atacama Desert": "One of Earth's driest regions, known for extreme aridity, salt flats, high-altitude terrain and Mars-like landscapes. It is valuable for studying how life and geology respond to very dry environments.",
  "Iceland Highlands": "A dramatic volcanic region with lava fields, glaciers and geothermal activity. Its unusual geology makes it useful for studying volcanic processes and planetary terrain.",
  "Ladakh": "A high-altitude Himalayan region with cold deserts, rocky mountains and sparse vegetation. Its thin atmosphere and extreme terrain provide interesting comparisons for planetary environments.",
  "Namib Desert": "An ancient coastal desert with enormous dunes, gravel plains and very low rainfall. Its extreme dryness and unique landscapes make it an important Earth analog.",
  "Hawaii": "A volcanic island chain shaped by active and ancient volcanic processes. Its lava fields and basaltic landscapes help researchers understand volcanic terrain on other worlds."
};

const PLANETARY_ANALOGS = {
  "Atacama Desert": {
    mars: {
      name: "Atacama Desert → Mars",
      match: "Strong environmental analog",
      description:
        "The Atacama is one of Earth's most extreme deserts. Its hyper-arid conditions, salt-rich soils and exposed minerals make it valuable for testing Mars exploration instruments and studying the limits of life.",
      similarities: [
        "Extreme aridity",
        "Salt-rich soils",
        "Exposed minerals",
        "Harsh environmental conditions"
      ],
      imageQuery: "NASA Mars Perseverance rover landscape"
    },
    moon: {
      name: "Atacama Desert → Moon",
      match: "Limited terrain analog",
      description:
        "The Atacama is not geologically equivalent to the Moon. However, its barren and extremely dry terrain provides a useful environment for testing field equipment, navigation and exploration operations.",
      similarities: [
        "Dry exposed terrain",
        "Sparse vegetation",
        "Harsh field conditions",
        "Equipment testing"
      ],
      
      imageQuery: "NASA Apollo lunar surface Moon"
    }
  },

  "Ladakh": {
    mars: {
      name: "Ladakh to Mars",
      match: "High-altitude cold desert analog",
      description:
        "Ladakh's high-altitude cold desert, rocky terrain, low humidity and sparse vegetation provide useful terrestrial comparisons for studying Martian surface environments. Its extreme conditions also make it valuable for testing exploration equipment. It is not an exact replica of Mars.",
      similarities: [
        "Cold desert environment",
        "Rocky and barren terrain",
        "Low humidity",
        "Sparse vegetation",
        "High-altitude field testing"
      ],
      imageQuery: "NASA Mars rocky barren landscape Perseverance rover"
    },
    moon: {
      name: "Ladakh to Moon",
      match: "Limited terrain and operations analog",
      description:
        "Ladakh's barren mountain terrain and remote high-altitude environment provide useful comparisons for field exploration, navigation and equipment testing. Its atmosphere, gravity and geological history are very different from the Moon.",
      similarities: [
        "Barren rocky terrain",
        "Sparse vegetation",
        "Remote exploration conditions",
        "Field equipment testing"
      ],
      imageQuery: "NASA Apollo lunar surface rocky Moon landscape"
    }
  },

  "Namib Desert": {

    mars: {
      name: "Namib Desert → Mars",
      match: "Terrain analog",
      description:
        "The Namib's extensive dune fields and wind-shaped surfaces provide useful comparisons with aeolian landforms observed on Mars.",
      similarities: ["Sand dunes", "Wind-shaped surfaces", "Desert terrain"],
      imageQuery: "NASA Mars sand dunes"
    }
  },
  "Iceland Highlands": {
    mars: {
      name: "Iceland Highlands → Mars",
      match: "Volcanic terrain analog",
      description:
        "Iceland's basaltic lava fields, volcanic landscapes and cold-climate landforms offer useful comparisons for interpreting Martian geology.",
      similarities: ["Basaltic lava", "Volcanic landforms", "Cold-climate processes"],
      imageQuery: "NASA Mars volcanic landscape"
    }
  },
  "Hawaii": {
    mars: {
      name: "Hawaii → Mars",
      match: "Volcanic terrain analog",
      description:
        "Hawaiian volcanic landscapes help researchers understand basaltic lava flows and volcanic processes relevant to Martian geology.",
      similarities: ["Basaltic rocks", "Lava flows", "Volcanic landforms"],
      imageQuery: "NASA Mars Olympus Mons volcanic landscape"
    },
    moon: {
      name: "Hawaii → Moon",
      match: "Volcanic terrain analog",
      description:
        "Hawaiian basaltic lava flows provide terrestrial comparisons for studying volcanic materials and some geological processes relevant to lunar basaltic regions.",
      similarities: ["Basaltic rocks", "Lava flows", "Volcanic materials"],
      imageQuery: "NASA Apollo Moon lunar basalt"
    }
  }
};

function PlanetaryImage({ query, alt }) {
  const [imageUrl, setImageUrl] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;

    async function loadImage() {
      setLoading(true);
      setImageUrl("");

      try {
        const response = await fetch(
          `https://images-api.nasa.gov/search?q=${encodeURIComponent(query)}&media_type=image&page_size=5`
        );

        if (!response.ok) throw new Error("NASA image request failed");

        const data = await response.json();
        const items = data.collection?.items || [];
        const image = items.find(item =>
          item.links?.some(link => link.rel === "preview")
        );

        const url = image?.links?.find(
          link => link.rel === "preview"
        )?.href;

        if (!cancelled) setImageUrl(url || "");
      } catch {
        if (!cancelled) setImageUrl("");
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    loadImage();

    return () => {
      cancelled = true;
    };
  }, [query]);

  return (
    <div style={{
      height: "155px",
      background: "#111c2b",
      borderRadius: "10px",
      overflow: "hidden",
      display: "flex",
      alignItems: "center",
      justifyContent: "center"
    }}>
      {imageUrl ? (
        <img
          src={imageUrl}
          alt={alt}
          loading="lazy"
          style={{
            width: "100%",
            height: "100%",
            objectFit: "cover"
          }}
        />
      ) : (
        <span style={{ color: "#9caec2", fontSize: "12px" }}>
          {loading ? "Loading NASA imagery..." : "NASA image unavailable"}
        </span>
      )}
    </div>
  );
}

const TERRA_TOPOGRAPHY_PROFILES = {
  "Atacama Desert": {
    elevation: "Approximately 2,400â€“4,000 m",
    landform: "High-altitude desert and Andean plateau",
    slope: "Variable; gentle basin floors with steep mountain slopes",
    relief: "Salt flats, volcanic peaks, rocky ridges and enclosed basins",
    analysis: "The region has strong elevation contrasts, dry drainage basins and extensive exposed rock. Volcanic and tectonic landforms dominate the surrounding Andes."
  },
  "Iceland Highlands": {
    elevation: "Approximately 400â€“1,500 m",
    landform: "Volcanic plateau and mountainous uplands",
    slope: "Rolling uplands with steep volcanic and glacial slopes",
    relief: "Lava fields, volcanic ridges, valleys and glacial landforms",
    analysis: "The highlands contain young volcanic terrain shaped by lava flows, erosion and glaciation. Elevation changes significantly around volcanic mountains and valleys."
  },
  "Ladakh": {
    elevation: "Approximately 3,000â€“5,500 m",
    landform: "High-altitude mountain valleys and plateaus",
    slope: "Steep mountain slopes with relatively gentle valley floors",
    relief: "Himalayan ranges, deep river valleys and rocky ridgelines",
    analysis: "The landscape is dominated by high mountain relief. The Indus and its tributaries have carved valleys between rugged mountain ranges."
  },
  "Namib Desert": {
    elevation: "Approximately 0â€“1,000 m",
    landform: "Coastal desert, dune fields and gravel plains",
    slope: "Gentle desert plains with steeper dune faces",
    relief: "Sand dunes, rocky inselbergs, dry river channels and plains",
    analysis: "The landscape transitions from coastal lowlands to inland elevated terrain. Wind-shaped dunes and dry drainage channels are major landforms."
  },
  "Hawaii": {
    elevation: "Approximately 2,000â€“3,000 m near the selected highland area",
    landform: "Volcanic mountain slopes and lava terrain",
    slope: "Moderate to steep volcanic slopes",
    relief: "Volcanic ridges, lava fields, craters and deeply eroded valleys",
    analysis: "The terrain is built from overlapping volcanic formations. Lava flows create broad slopes, while erosion forms valleys and rugged drainage patterns."
  }
};
export default function App() {
  const [selectedLocation, setSelectedLocation] = useState(null);
  const [search, setSearch] = useState("");
  const [photos, setPhotos] = useState([]);
  const [loadingPhotos, setLoadingPhotos] = useState(false);
  const [photoError, setPhotoError] = useState("");
  const [mapMode, setMapMode] = useState("satellite");
  const [showResearchSites, setShowResearchSites] = useState(true);
  const [mapRenderer, setMapRenderer] = useState("maplibre");
  const [locationSuggestions, setLocationSuggestions] = useState([]);
  const [geocodeLoading, setGeocodeLoading] = useState(false);
  const [geocodeError, setGeocodeError] = useState("");

  // Global location search using OpenStreetMap Nominatim.
  useEffect(() => {
    const query = search.trim();

    setLocationSuggestions([]);
    setGeocodeError("");

    if (query.length < 3) {
      setGeocodeLoading(false);
      return;
    }

    const controller = new AbortController();

    const timer = setTimeout(async () => {
      setGeocodeLoading(true);

      try {
        const url = new URL("https://nominatim.openstreetmap.org/search");
        url.searchParams.set("format", "jsonv2");
        url.searchParams.set("addressdetails", "1");
        url.searchParams.set("limit", "6");
        url.searchParams.set("q", query);

        const response = await fetch(url.toString(), {
          signal: controller.signal,
          headers: {
            "Accept": "application/json"
          }
        });

        if (!response.ok) {
          throw new Error("Location search is temporarily unavailable.");
        }

        const results = await response.json();

        const normalized = results
          .map((item) => ({
            name: item.name || item.display_name?.split(",")[0] || "Unknown location",
            country: item.address?.country || "Country unavailable",
            lat: Number(item.lat),
            lng: Number(item.lon),
            type: "Global location",
            score: null,
            displayName: item.display_name || item.name || "Location"
          }))
          .filter((item) =>
            Number.isFinite(item.lat) &&
            Number.isFinite(item.lng) &&
            item.lat >= -90 &&
            item.lat <= 90 &&
            item.lng >= -180 &&
            item.lng <= 180
          );

        setLocationSuggestions(normalized);

        if (normalized.length === 0) {
          setGeocodeError("No matching locations found. Try another search.");
        }
      } catch (error) {
        if (error.name !== "AbortError") {
          setGeocodeError("Could not search locations. Please try again.");
        }
      } finally {
        if (!controller.signal.aborted) {
          setGeocodeLoading(false);
        }
      }
    }, 600);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [search]);

  useEffect(() => {
  if (!selectedLocation) {
    setPhotos([]);
    return;
  }

  let cancelled = false;

  const locationSearches = {
    "Iceland Highlands": [
      { query: "Landmannalaugar Iceland", keywords: ["landmannalaugar"] },
      { query: "Askja Iceland volcano", keywords: ["askja"] },
      { query: "Kerlingarfjoll Iceland", keywords: ["kerlingarfjoll", "kerlingarfjÃ¶ll"] },
      { query: "Thorsmork Iceland valley", keywords: ["thorsmork", "Ã¾Ã³rsmÃ¶rk"] },
      { query: "Sprengisandur Iceland", keywords: ["sprengisandur"] }
    ],

    "Atacama Desert": [
      { query: "Valle de la Luna Atacama", keywords: ["valle de la luna", "valle_de_la_luna"] },
      { query: "Laguna Miscanti Atacama", keywords: ["miscanti"] },
      { query: "Laguna Chaxa Atacama", keywords: ["chaxa"] },
      { query: "El Tatio geysers Chile", keywords: ["el tatio", "tatio"] },
      { query: "Salar de Atacama Chile", keywords: ["salar de atacama", "salar_de_atacama"] }
    ],

    "Ladakh": [
      { query: "Pangong Lake Ladakh", keywords: ["pangong"] },
      { query: "Tso Moriri Ladakh", keywords: ["tso moriri", "tso_moriri", "moriri"] },
      { query: "Nubra Valley Ladakh", keywords: ["nubra"] },
      { query: "Magnetic Hill Leh Ladakh", keywords: ["magnetic hill", "magnetic_hill"] },
      { query: "Khardung La Ladakh", keywords: ["khardung"] }
    ],

    "Namib Desert": [
      { query: "Deadvlei Namibia", keywords: ["deadvlei", "dead vlei"] },
      { query: "Sossusvlei Namibia dunes", keywords: ["sossusvlei", "sossus vlei"] },
      { query: "Sandwich Harbour Namibia", keywords: ["sandwich harbour", "sandwich_harbour"] },
      { query: "Sesriem Canyon Namibia", keywords: ["sesriem"] },
      { query: "Namib Naukluft National Park", keywords: ["naukluft"] }
    ],

    "Hawaii": [
      { query: "Kilauea volcano Hawaii", keywords: ["kilauea", "kÄ«lauea"] },
      { query: "Haleakala crater Maui", keywords: ["haleakala", "haleakalÄ"] },
      { query: "Mauna Loa volcano Hawaii", keywords: ["mauna loa", "mauna_loa"] },
      { query: "Waipio Valley Hawaii", keywords: ["waipio", "waipiÊ»o"] },
      { query: "Na Pali Coast Kauai", keywords: ["na pali", "napali"] }
    ]
  };

  async function loadPhotos() {
    setLoadingPhotos(true);
    setPhotoError("");

    const searches = locationSearches[selectedLocation.name] || [
      {
        query: `${selectedLocation.name} ${selectedLocation.country}`,
        keywords: [selectedLocation.name.toLowerCase()]
      }
    ];

    try {
      const collected = [];

      for (const search of searches) {
        const params = new URLSearchParams({
          action: "query",
          generator: "search",
          gsrsearch: search.query,
          gsrnamespace: "6",
          gsrlimit: "15",
          prop: "imageinfo",
          iiprop: "url|extmetadata",
          iiurlwidth: "1000",
          format: "json",
          origin: "*"
        });

        const response = await fetch(
          `https://commons.wikimedia.org/w/api.php?${params}`
        );

        if (!response.ok) continue;

        const data = await response.json();
        const pages = Object.values(data.query?.pages || {});

        for (const page of pages) {
          const info = page.imageinfo?.[0];
          const imageUrl = info?.thumburl || info?.url;

          if (!imageUrl) continue;

          const title = page.title.replace(/^File:/i, "");
          const normalizedTitle = title
            .toLowerCase()
            .normalize("NFD")
            .replace(/[\u0300-\u036f]/g, "");

          // Wikimedia already searched using the selected landmark.
          // Do not reject relevant images just because their filenames
          // do not contain the landmark name.

          if (collected.some(photo => photo.url === imageUrl)) continue;

          collected.push({
            title,
            url: imageUrl,
            pageUrl: `https://commons.wikimedia.org/wiki/${encodeURIComponent(
              page.title.replace(/ /g, "_")
            )}`,
            license:
              info?.extmetadata?.LicenseShortName?.value || "See source"
          });
        }
      }

      if (!cancelled) {
        setPhotos(collected.slice(0, 8));

        if (collected.length === 0) {
          setPhotoError(
            "No matching landmark photographs found. Please try again later."
          );
        }
      }
    } catch (error) {
      console.error("Photo loading error:", error);

      if (!cancelled) {
        setPhotoError(
          "Unable to load photographs. Check your internet connection."
        );
      }
    } finally {
      if (!cancelled) setLoadingPhotos(false);
    }
  }

  loadPhotos();

  return () => {
    cancelled = true;
  };
}, [selectedLocation]);

  return (
    <main className="terra-app">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-icon"><Globe2 size={27} /></div>
          <div>
            <h1>TERRA AI</h1>
            <span>PLANETARY INTELLIGENCE</span>
          </div>
        </div>

        <div className="sidebar-section">
          <span className="section-label">EXPLORATION</span>
          <button className="nav-item active"><Globe2 size={18}/> Earth Explorer</button>
          <button className={`nav-item ${mapRenderer === "maplibre" ? "active" : ""}`} onClick={() => setMapRenderer("maplibre")}>MapLibre Map</button>
          <button className={`nav-item ${mapRenderer === "cesium" ? "active" : ""}`} onClick={() => setMapRenderer("cesium")}>Cesium 3D Globe</button>
          <button className={`nav-item ${mapMode === "satellite" ? "active" : ""}`} onClick={() => setMapMode("satellite")}><Satellite size={18}/> Satellite View</button>
          <button className={`nav-item ${mapMode === "terrain" ? "active" : ""}`} onClick={() => setMapMode("terrain")}><Layers3 size={18}/> Terrain Layers</button>
          <button className={`nav-item ${showResearchSites ? "active" : ""}`} onClick={() => setShowResearchSites(value => !value)}><Compass size={18}/> Research Sites <span style={{marginLeft:"auto",fontSize:"10px"}}>{showResearchSites ? "ON" : "OFF"}</span></button>
        </div>

        <div className="sidebar-section">
          <span className="section-label">CURRENT TARGET</span>
          <div className="analysis-card">
            <span className="status-dot"/>
            <div>
              <strong>{selectedLocation?.name || "Earth"}</strong>
              <small>{selectedLocation ? "Research target selected" : "Exploration active"}</small>
            </div>
          </div>
        </div>

        <div className="sidebar-bottom">
          <Settings size={17}/>
          <span>System settings</span>
        </div>
      </aside>

      <section className="exploration">
        <header className="topbar">
          <div className="breadcrumb">
            <span>MISSION CONTROL</span>
            <span>/</span>
            <strong>EARTH EXPLORER</strong>
          </div>
          <div className="live-status">
            <span className="status-dot"/> SYSTEM ONLINE
          </div>
        </header>

        <div className="search-container">
          <Search size={19}/>
          <input
            value={search}
            onChange={event => {
              setSearch(event.target.value);
              setSelectedLocation(null);
            }}
            placeholder="Search any place on Earth..."
            autoComplete="off"
            aria-label="Search any location"
          />
          <span className="search-shortcut">
            {geocodeLoading ? "SEARCHING..." : "GLOBAL SEARCH"}
          </span>

          {search.trim().length >= 3 &&
            (geocodeLoading || locationSuggestions.length > 0 || geocodeError) && (
              <div className="location-search-results">
                {geocodeLoading && (
                  <div className="location-search-message">
                    Searching locations around the world...
                  </div>
                )}

                {locationSuggestions.map((location, index) => (
                  <button
                    type="button"
                    className="location-search-result"
                    key={`${location.name}-${location.lat}-${location.lng}-${index}`}
                    onClick={() => {
                      setSelectedLocation(location);
                      setLocationSuggestions([]);
                      setGeocodeError("");
                    }}
                  >
                    <MapPin size={16}/>
                    <span>
                      <strong>{location.name}</strong>
                      <small>{location.displayName}</small>
                    </span>
                  </button>
                ))}

                {geocodeError && (
                  <div className="location-search-message">
                    {geocodeError}
                  </div>
                )}
              </div>
            )}
        </div>

        <div className="globe-heading">
          <span>GLOBAL TERRAIN INTELLIGENCE</span>
          <h2>Explore Earth.</h2>
          <p>Discover environments. Understand other worlds.</p>
        </div>

        <div className={`explorer-workspace ${selectedLocation ? "has-selection" : ""}`}>
          <div className="globe-area">
            {mapRenderer === "maplibre" ? (
              <Earth
                search={search}
                onSelectLocation={setSelectedLocation}
                selectedLocation={selectedLocation}
                mapMode={mapMode}
                showResearchSites={showResearchSites}
              />
            ) : (
              <React.Suspense fallback={<div className="cesium-loading">Loading Cesium 3D Globe...</div>}>
                <CesiumEarth
                  search={search}
                  onSelectLocation={setSelectedLocation}
                  showResearchSites={showResearchSites}
                  selectedLocation={selectedLocation}
                />
              </React.Suspense>
            )}
          </div>

          <aside className={`location-panel ${selectedLocation ? "panel-open" : ""}`}>
            {selectedLocation && (
              <>
                <div className="panel-heading">
                  <div>
                    <span className="section-label">LOCATION INTELLIGENCE</span>
                    <h3>{selectedLocation.name}</h3>
                    <p className="panel-country">
                      <MapPin size={13}/> {selectedLocation.country}
                    </p>
                  </div>

                  <button
                    className="panel-close"
                    onClick={() => setSelectedLocation(null)}
                    aria-label="Close location panel"
                    title="Close panel"
                  >
                    <X size={19}/>
                  </button>
                </div>

                {mapMode === "terrain" ? (
                  <div className="description-section">
                    <div className="photo-heading">
                      <Compass size={17}/>
                      <h4>TOPOGRAPHY ANALYSIS</h4>
                    </div>

                    {(() => {
                      const profile = TERRA_TOPOGRAPHY_PROFILES[selectedLocation.name] || {
                        elevation: "Not available",
                        landform: "Regional terrain profile unavailable",
                        slope: "Requires elevation data",
                        relief: "Requires elevation data",
                        analysis: "A detailed topographic profile for this location has not yet been added."
                      };

                      return (
                        <>
                          <div className="location-details">
                            <div>
                              <small>ELEVATION RANGE</small>
                              <strong>{profile.elevation}</strong>
                            </div>
                            <div>
                              <small>LAND FORM</small>
                              <strong>{profile.landform}</strong>
                            </div>
                            <div>
                              <small>SLOPE CHARACTER</small>
                              <strong>{profile.slope}</strong>
                            </div>
                            <div>
                              <small>SURROUNDING RELIEF</small>
                              <strong>{profile.relief}</strong>
                            </div>
                          </div>

                          <div className="description-section">
                            <div className="photo-heading">
                              <Info size={17}/>
                              <h4>GEOGRAPHICAL ANALYSIS</h4>
                            </div>
                            <p>{profile.analysis}</p>
                          </div>

                          <div className="photo-section">
                            <div className="photo-heading">
                              <ImageIcon size={18}/>
                              <h4>TOPOGRAPHY PHOTOGRAPHS</h4>
                            </div>

                            {loadingPhotos && (
                              <p className="photo-message">
                                Loading topography photographs...
                              </p>
                            )}

                            {photoError && (
                              <p className="photo-message">{photoError}</p>
                            )}

                            {photos.length > 0 && (
                              <div className="photo-grid">
                                {photos.map((photo, index) => (
                                  <a
                                    key={photo.url}
                                    href={photo.pageUrl}
                                    target="_blank"
                                    rel="noreferrer"
                                    title="View photograph source"
                                  >
                                    <img
                                      src={photo.url}
                                      alt={`${selectedLocation.name} topography ${index + 1}`}
                                      loading="lazy"
                                    />
                                    <span>{photo.title}</span>
                                    <small>
                                      <ExternalLink size={11}/> Wikimedia Commons
                                    </small>
                                  </a>
                                ))}
                              </div>
                            )}

                            {!loadingPhotos && !photoError && photos.length === 0 && (
                              <p className="photo-message">
                                No topography photographs are currently available.
                              </p>
                            )}

                            <small className="photo-credit">
                              Location-specific photographs from Wikimedia Commons.
                            </small>
                          </div>

                          <small className="photo-credit">
                            Regional estimates for exploration purposes. These are not live measurements at the clicked coordinates.
                          </small>
                        </>
                      );
                    })()}
                  </div>
                ) : (
                  <>
                    <div className="panel-score">
                  <div>
                    <span className="section-label">TERRA AI ANALOG SCORE</span>
                    {selectedLocation.score != null ? ( <strong>{selectedLocation.score}<small>/100</small></strong> ) : ( <strong>Not assessed</strong> )}
                  </div>
                  <div className="score-track">
                    <span style={{ width: `${selectedLocation.score ?? 0}%` }}/>
                  </div>
                  <small className="score-note">Demonstration score Â· not a validated scientific assessment</small>
                </div>

                <div className="location-details">
                  <div>
                    <small>ENVIRONMENT</small>
                    <strong>{selectedLocation.type}</strong>
                  </div>
                  <div>
                    <small>LATITUDE</small>
                    <strong>{selectedLocation.lat}Â°</strong>
                  </div>
                  <div>
                    <small>LONGITUDE</small>
                    <strong>{selectedLocation.lng}Â°</strong>
                  </div>
                </div>

                <div className="description-section">
                  <div className="photo-heading">
                    <Info size={17}/>
                    <h4>ABOUT THIS LOCATION</h4>
                  </div>
                  <p>{descriptions[selectedLocation.name] || "Explore this research location and examine its environmental characteristics."}</p>
                </div>

                {/* PLANETARY ANALOG EXPLORER */}
                <div className="description-section" style={{
                  marginTop: "18px",
                  padding: "14px",
                  border: "1px solid rgba(45,212,191,0.35)",
                  borderRadius: "12px",
                  background: "rgba(13,148,136,0.06)"
                }}>
                  <div className="photo-heading">
                    <Globe2 size={18}/>
                    <h4>PLANETARY ANALOG DISCOVERY</h4>
                  </div>

                  <p style={{fontSize:"12px", color:"#94a3b8"}}>
                    Discover geological and environmental similarities
                    between Earth, Mars and the Moon.
                  </p>

                  {(() => {
                    const analogs = PLANETARY_ANALOGS[selectedLocation.name];

                    if (!analogs) {
                      return (
                        <p className="photo-message">
                          Curated planetary analog information for this
                          location is coming soon.
                        </p>
                      );
                    }

                    return (
                      <div style={{
                        display:"grid",
                        gap:"16px",
                        marginTop:"14px"
                      }}>
                        {Object.entries(analogs).map(([planet, analog]) => (
                          <div key={planet} style={{
                            background:"rgba(15,23,42,0.75)",
                            border:"1px solid rgba(148,163,184,0.2)",
                            borderRadius:"11px",
                            padding:"11px"
                          }}>
                            <strong style={{
                              color:planet === "mars" ? "#fb9875" : "#d5d9e2",
                              fontSize:"13px"
                            }}>
                              {planet === "mars" ? "🔴 MARS ANALOG" : "🌕 MOON ANALOG"}
                            </strong>

                            <p style={{
                              color:"#5eead4",
                              fontSize:"10px",
                              margin:"7px 0"
                            }}>
                              {analog.match}
                            </p>

                            <PlanetaryImage
                              query={analog.imageQuery}
                              alt={`${planet} planetary landscape`}
                            />

                            <h4 style={{
                              color:"#e2e8f0",
                              fontSize:"13px",
                              marginTop:"12px"
                            }}>
                              {analog.name}
                            </h4>

                            <p style={{
                              color:"#bdcbdc",
                              fontSize:"11px",
                              lineHeight:"1.7"
                            }}>
                              {analog.description}
                            </p>

                            <strong style={{
                              color:"#5eead4",
                              fontSize:"10px"
                            }}>
                              KEY SIMILARITIES
                            </strong>

                            <div style={{
                              display:"flex",
                              flexWrap:"wrap",
                              gap:"6px",
                              marginTop:"8px"
                            }}>
                              {analog.similarities.map((item,index) => (
                                <span key={index} style={{
                                  background:"rgba(20,184,166,0.12)",
                                  border:"1px solid rgba(45,212,191,0.2)",
                                  color:"#99f6e4",
                                  borderRadius:"20px",
                                  padding:"5px 8px",
                                  fontSize:"9px"
                                }}>
                                  {item}
                                </span>
                              ))}
                            </div>

                            <a
                              href={planet === "mars"
                                ? "https://science.nasa.gov/mars/"
                                : "https://science.nasa.gov/moon/"}
                              target="_blank"
                              rel="noreferrer"
                              style={{
                                display:"inline-block",
                                marginTop:"12px",
                                fontSize:"10px",
                                color:"#5eead4",
                                textDecoration:"none"
                              }}
                            >
                              Explore NASA research ↗
                            </a>
                          </div>
                        ))}
                      </div>
                    );
                  })()}

                  <p style={{
                    fontSize:"9px",
                    color:"#94a3b8",
                    marginTop:"12px",
                    lineHeight:"1.5"
                  }}>
                    Scientific note: Planetary analogs represent selected
                    environmental or geological similarities, not exact
                    planetary equivalents.
                  </p>
                </div>

                <div className="photo-section">
                  <div className="photo-heading">
                    <ImageIcon size={18}/>
                    <h4>LOCATION PHOTOGRAPHS</h4>
                  </div>

                  {loadingPhotos && (
                    <p className="photo-message">Loading location photographs...</p>
                  )}

                  {photoError && (
                    <p className="photo-message">{photoError}</p>
                  )}

                  {photos.length > 0 && (
                    <div className="photo-grid">
                      {photos.map((photo, index) => (
                        <a
                          className="photo-card"
                          key={photo.url}
                          href={photo.pageUrl}
                          target="_blank"
                          rel="noreferrer"
                          title="View image source"
                        >
                          <img
                            src={photo.url}
                            alt={`${selectedLocation.name} photograph ${index + 1}`}
                            loading="lazy"
                          />
                          <span>{photo.title}</span>
                          <small><ExternalLink size={11}/> Wikimedia Commons</small>
                        </a>
                      ))}
                    </div>
                  )}

                  <small className="photo-credit">
                    Images from Wikimedia Commons. Image relevance and individual licenses should be checked at the source.
                  </small>
                </div>
              </>
            )}
              </>
            )}
          </aside>
        </div>

        {!selectedLocation && (
          <div className="selection-hint">
            <Crosshair size={14}/>
            SELECT A GLOWING LOCATION MARKER TO BEGIN EXPLORATION
          </div>
        )}

        <div className="bottom-note">
          <Crosshair size={13}/>
          TERRA AI Â· PLANETARY EXPLORATION SYSTEM
        </div>
      </section>
    </main>
  );
}







