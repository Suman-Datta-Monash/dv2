/**
 * Data Visualization 2: Food Affordability Crisis in Malaysia
 * Main data processing and visualization orchestration module
 *
 * Author: Suman Datta
 * Date: October 2025
 * Course: FIT3179 Data Visualisation
 */

// Import dependencies from CDN
import { csv } from "https://cdn.jsdelivr.net/npm/d3-fetch@3/+esm";
import embed from "https://cdn.jsdelivr.net/npm/vega-embed@7/+esm";

// ============================================================================
// STATE NAME NORMALIZATION
// ============================================================================

const STATE_NORMALIZE = {
  "W.P. Kuala Lumpur": "Kuala Lumpur",
  "WP Kuala Lumpur": "Kuala Lumpur",
  "W.P. Labuan": "Labuan",
  "WP Labuan": "Labuan",
  "W.P. Putrajaya": "Putrajaya",
  "WP Putrajaya": "Putrajaya",
  "Pulau Pinang": "Penang",
};

function normalizeState(state) {
  return STATE_NORMALIZE[state] || state;
}

// ============================================================================
// DATA LOADING AND PROCESSING
// ============================================================================

/**
 * Load and process all datasets
 * Returns combined state-level metrics for 2022/2024
 */
async function loadAndProcessData() {
  try {
    console.log("Loading datasets...");

    // Load all datasets in parallel
    const [cpiData, incomeData, povertyData, lfsData] = await Promise.all([
      csv("./data/food_inflation_filtered.csv"),
      csv("./data/hh_income_state.csv"),
      csv("./data/hh_poverty_state.csv"),
      csv("./data/lfs_qtr_state.csv"),
    ]);

    console.log("Data loaded successfully");

    // Process income data (2022)
    const income2022 = {};
    incomeData
      .filter((d) => d.date === "2022-01-01")
      .forEach((d) => {
        const state = normalizeState(d.state);
        income2022[state] = {
          income_mean: +d.income_mean,
          income_median: +d.income_median,
        };
      });

    // Process poverty data (2022)
    const poverty2022 = {};
    povertyData
      .filter((d) => d.date === "2022-01-01")
      .forEach((d) => {
        const state = normalizeState(d.state);
        poverty2022[state] = {
          poverty_absolute: +d.poverty_absolute || 0,
          poverty_relative: +d.poverty_relative || 0,
        };
      });

    // Process latest unemployment data (Q4 2024)
    const lfsLatest = {};
    lfsData
      .filter((d) => d.date === "2024-10-01")
      .forEach((d) => {
        const state = normalizeState(d.state);
        lfsLatest[state] = {
          unemployment_rate: +d.u_rate,
          participation_rate: +d.p_rate,
        };
      });

    // Process current food inflation (Aug 2025)
    const inflationCurrent = {};
    cpiData
      .filter((d) => d.date === "2025-08-01")
      .forEach((d) => {
        const state = normalizeState(d.state);
        inflationCurrent[state] = +d.inflation_yoy;
      });

    // Combine all metrics
    const allStates = [
      ...new Set([
        ...Object.keys(income2022),
        ...Object.keys(poverty2022),
        ...Object.keys(lfsLatest),
        ...Object.keys(inflationCurrent),
      ]),
    ];

    const combinedData = allStates.map((state) => {
      const income = income2022[state] || {};
      const poverty = poverty2022[state] || {};
      const lfs = lfsLatest[state] || {};
      const inflation = inflationCurrent[state] || 0;

      // Data validation warnings
      const warnings = [];
      if (!income.income_median) warnings.push("income");
      if (poverty.poverty_absolute === undefined || poverty.poverty_absolute === null) warnings.push("poverty");
      if (lfs.unemployment_rate === undefined || lfs.unemployment_rate === null) warnings.push("unemployment");
      if (!inflation) warnings.push("inflation");

      if (warnings.length > 0) {
        console.warn(`⚠️  ${state}: Missing data for ${warnings.join(", ")}`);
      }

      // Calculate Affordability Burden Index
      // Higher index value = worse affordability (greater vulnerability)
      // Lower index value = better affordability (greater economic resilience)
      //
      // Formula: (Poverty*2) + (Unemployment*1.5) + (Inflation*3) - (Income/10000*5)
      //
      // Weight rationale:
      // - Inflation (*3): Most immediate impact on household purchasing power
      // - Poverty (*2): Structural vulnerability indicator
      // - Unemployment (*1.5): Employment stability factor
      // - Income (*5, inverted): Higher income reduces burden; normalized to 0-1 scale via /10000
      //
      // Typical range: 9 (low burden, e.g., KL) to 51 (high burden, e.g., Sabah)
      const affordabilityIndex =
        (poverty.poverty_absolute || 0) * 2 +
        (lfs.unemployment_rate || 0) * 1.5 +
        inflation * 3 -
        ((income.income_median || 0) / 10000) * 5;

      return {
        state,
        income_mean: income.income_mean || null,
        income_median: income.income_median || null,
        poverty_absolute: poverty.poverty_absolute || null,
        poverty_relative: poverty.poverty_relative || null,
        unemployment_rate: lfs.unemployment_rate || null,
        participation_rate: lfs.participation_rate || null,
        food_inflation: inflation,
        affordability_index: affordabilityIndex,
      };
    });

    console.log("Combined data:", combinedData);
    return combinedData;
  } catch (error) {
    console.error("Error loading data:", error);
    return [];
  }
}

/**
 * Load time series data for food inflation (2015-2025)
 */
async function loadTimeSeriesData() {
  try {
    const cpiData = await csv("./data/food_inflation_filtered.csv");

    // Process and normalize
    const processed = cpiData.map((d) => ({
      date: d.date,
      state: normalizeState(d.state),
      inflation_yoy: +d.inflation_yoy,
      inflation_mom: +d.inflation_mom,
    }));

    // Calculate national average for each date
    const byDate = {};
    processed.forEach((d) => {
      if (!byDate[d.date]) byDate[d.date] = [];
      byDate[d.date].push(d.inflation_yoy);
    });

    const nationalAverage = Object.keys(byDate).map((date) => ({
      date,
      state: "National Average",
      inflation_yoy:
        byDate[date].reduce((a, b) => a + b, 0) / byDate[date].length,
    }));

    return [...processed, ...nationalAverage];
  } catch (error) {
    console.error("Error loading time series data:", error);
    return [];
  }
}

// ============================================================================
// VISUALIZATION SPEC LOADERS
// ============================================================================

/**
 * Load and prepare map visualization
 */
async function prepareMapViz(data) {
  try {
    const response = await fetch("./specs/map-viz.json");
    if (!response.ok) {
      throw new Error(`Failed to load map-viz.json: ${response.statusText}`);
    }
    const spec = await response.json();

    // Inject data into lookup
    spec.layer[0].transform[0].from.data.values = data;

    return spec;
  } catch (error) {
    console.error("Error loading map visualization spec:", error);
    throw new Error("Failed to load map visualization. Please check the specs/map-viz.json file.");
  }
}

/**
 * Load and prepare scatter plot
 */
async function prepareScatterViz(data) {
  try {
    const response = await fetch("./specs/scatter-viz.json");
    if (!response.ok) {
      throw new Error(`Failed to load scatter-viz.json: ${response.statusText}`);
    }
    const spec = await response.json();

  // Filter valid data
  const validData = data.filter(
    (d) =>
      d.income_median !== null &&
      d.food_inflation !== null &&
      d.poverty_absolute !== null &&
      d.unemployment_rate !== null
  );

  // Calculate national average inflation
  const avgInflation =
    validData.reduce((sum, d) => sum + d.food_inflation, 0) / validData.length;

  // Find notable states
  const sorted = {
    highInflation: [...validData].sort(
      (a, b) => b.food_inflation - a.food_inflation
    )[0],
    lowInflation: [...validData].sort(
      (a, b) => a.food_inflation - b.food_inflation
    )[0],
    highIncome: [...validData].sort(
      (a, b) => b.income_median - a.income_median
    )[0],
    lowIncome: [...validData].sort(
      (a, b) => a.income_median - b.income_median
    )[0],
    highPoverty: [...validData].sort(
      (a, b) => b.poverty_absolute - a.poverty_absolute
    )[0],
  };

  const notableStates = [
    sorted.highInflation.state,
    sorted.lowInflation.state,
    sorted.highIncome.state,
    sorted.lowIncome.state,
    sorted.highPoverty.state,
  ];

  // Inject data and parameters
  spec.data.values = validData;
  spec.layer[2].encoding.y.datum = avgInflation; // Reference line
  spec.layer[3].encoding.y.datum = avgInflation; // Label
  spec.layer[1].encoding.opacity.condition.test = notableStates
    .map((s) => `datum.state == '${s}'`)
    .join(" || ");

  return spec;
  } catch (error) {
    console.error("Error loading scatter plot spec:", error);
    throw new Error("Failed to load scatter plot. Please check the specs/scatter-viz.json file.");
  }
}

/**
 * Load and prepare time series visualization
 */
async function prepareTimeSeriesViz(timeSeriesData) {
  try {
    const response = await fetch("./specs/timeseries-viz.json");
    if (!response.ok) {
      throw new Error(`Failed to load timeseries-viz.json: ${response.statusText}`);
    }
    const spec = await response.json();

    // Pass ALL time series data - let Vega-Lite handle filtering via interactive params
    spec.data.values = timeSeriesData;

    return spec;
  } catch (error) {
    console.error("Error loading time series spec:", error);
    throw new Error("Failed to load time series visualization. Please check the specs/timeseries-viz.json file.");
  }
}

/**
 * Load and prepare grouped bar chart
 */
async function prepareBarChartViz(data) {
  try {
    const response = await fetch("./specs/barchart-viz.json");
    if (!response.ok) {
      throw new Error(`Failed to load barchart-viz.json: ${response.statusText}`);
    }
    const spec = await response.json();

  // Sort by affordability index (descending = most vulnerable first)
  const sorted = [...data]
    .filter((d) => d.affordability_index !== null)
    .sort((a, b) => b.affordability_index - a.affordability_index);

  // Use ALL states (no filtering - let Vega-Lite selector handle it)
  const allStates = sorted;

  // Normalize metrics to 0-100 scale across ALL states for consistent comparison
  const maxIncome = Math.max(...allStates.map((d) => d.income_median || 0));
  const maxPoverty = Math.max(...allStates.map((d) => d.poverty_absolute || 0));
  const maxUnemployment = Math.max(
    ...allStates.map((d) => d.unemployment_rate || 0)
  );
  const maxInflation = Math.max(...allStates.map((d) => d.food_inflation || 0));

  // Create long-form data for grouped bars with vulnerability rank
  const longFormData = [];
  allStates.forEach((d, index) => {
    // Add vulnerability rank (1 = most vulnerable, 16 = least vulnerable)
    const rank = index + 1;

    longFormData.push(
      {
        state: d.state,
        metric: "Poverty Rate",
        value: ((d.poverty_absolute || 0) / maxPoverty) * 100,
        vulnerability_rank: rank,
        actualValueFormatted: `${(d.poverty_absolute || 0).toFixed(2)}%`,
      },
      {
        state: d.state,
        metric: "Unemployment",
        value: ((d.unemployment_rate || 0) / maxUnemployment) * 100,
        vulnerability_rank: rank,
        actualValueFormatted: `${(d.unemployment_rate || 0).toFixed(2)}%`,
      },
      {
        state: d.state,
        metric: "Food Inflation",
        value: ((d.food_inflation || 0) / maxInflation) * 100,
        vulnerability_rank: rank,
        actualValueFormatted: `${(d.food_inflation || 0).toFixed(2)}%`,
      },
      {
        state: d.state,
        metric: "Income (Inverted)",
        value: 100 - ((d.income_median || 0) / maxIncome) * 100,
        vulnerability_rank: rank,
        actualValueFormatted: `RM ${(d.income_median || 0).toLocaleString('en-MY', { minimumFractionDigits: 0, maximumFractionDigits: 0 })}`,
      }
    );
  });

  spec.data.values = longFormData;

  return spec;
  } catch (error) {
    console.error("Error loading bar chart spec:", error);
    throw new Error("Failed to load bar chart visualization. Please check the specs/barchart-viz.json file.");
  }
}

/**
 * Load and prepare affordability index map
 */
async function prepareIndexMapViz(data) {
  try {
    const response = await fetch("./specs/indexmap-viz.json");
    if (!response.ok) {
      throw new Error(`Failed to load indexmap-viz.json: ${response.statusText}`);
    }
    const spec = await response.json();

  // Sort by affordability index (descending = most vulnerable first)
  const sorted = [...data]
    .filter((d) => d.affordability_index !== null)
    .sort((a, b) => b.affordability_index - a.affordability_index);

  // Add vulnerability rank to each state (1 = most vulnerable, 16 = least vulnerable)
  const rankedData = sorted.map((d, index) => ({
    ...d,
    vulnerability_rank: index + 1,
  }));

  // Inject ranked data
  spec.layer[0].transform[0].from.data.values = rankedData;

  return spec;
  } catch (error) {
    console.error("Error loading index map spec:", error);
    throw new Error("Failed to load affordability index map. Please check the specs/indexmap-viz.json file.");
  }
}

// ============================================================================
// MAIN RENDERING FUNCTION
// ============================================================================

async function renderAllVisualizations() {
  try {
    console.log("Starting visualization rendering...");

    // Load data
    const [combinedData, timeSeriesData] = await Promise.all([
      loadAndProcessData(),
      loadTimeSeriesData(),
    ]);

    // Prepare all specs
    const [mapSpec, scatterSpec, timeSeriesSpec, barChartSpec, indexMapSpec] =
      await Promise.all([
        prepareMapViz(combinedData),
        prepareScatterViz(combinedData),
        prepareTimeSeriesViz(timeSeriesData),
        prepareBarChartViz(combinedData),
        prepareIndexMapViz(combinedData),
      ]);

    // Embed options (consistent across all)
    const embedOptions = {
      actions: {
        export: true,
        source: false,
        compiled: false,
        editor: false,
      },
      renderer: "svg", // Better for print quality
    };

    // Render all visualizations
    await Promise.all([
      embed("#viz-map", mapSpec, embedOptions),
      embed("#viz-scatter", scatterSpec, embedOptions),
      embed("#viz-timeseries", timeSeriesSpec, embedOptions),
      embed("#viz-barchart", barChartSpec, embedOptions),
      embed("#viz-indexmap", indexMapSpec, embedOptions),
    ]);

    console.log("All visualizations rendered successfully!");
  } catch (error) {
    console.error("Error rendering visualizations:", error);
    // Display user-friendly error message
    document.querySelectorAll(".viz-container").forEach((container) => {
      if (container.children.length === 0) {
        container.innerHTML = `
          <div style="padding: 40px; text-align: center; color: #e53e3e; background-color: #fff5f5; border-radius: 8px;">
            <strong>Error loading visualization</strong>
            <p>Please check your internet connection and refresh the page.</p>
          </div>
        `;
      }
    });
  }
}

// ============================================================================
// INITIALIZATION
// ============================================================================

// Run when DOM is ready
if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", renderAllVisualizations);
} else {
  renderAllVisualizations();
}
