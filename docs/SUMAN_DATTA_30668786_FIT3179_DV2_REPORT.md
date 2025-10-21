# Data Visualization Report

## The Unequal Burden of Rising Food Costs in Malaysia

**Course:** FIT3179 Data Visualization 2
**Author:** Suman Datta
**Date:** October 2025
**Word Count:** 500 words

---

## Domain, Why, and Who

This visualization examines **Malaysian household food affordability** through the intersection of food inflation (August 2025), income inequality, poverty (2022), and unemployment (Q4 2024) across Malaysia's 16 states and federal territories. While national food inflation hovers at 2-3%, this aggregate masks profound geographic disparities, states with similar inflation experience vastly different impacts based on median income, poverty rates, and employment conditions.

The analysis targets **Malaysian policymakers, social welfare organizations, and economic researchers** requiring evidence-based insights for resource allocation and targeted interventions. Specific audiences include Economic Planning Unit officials, Ministry of Domestic Trade policymakers, household economics researchers, and food security advocacy organizations. The visualizations answer critical questions: Which states need urgent intervention? Why are some states more vulnerable despite similar inflation? How has food affordability evolved over the past decade?

---

## Data Sources and Relevance

This visualization integrates **five authoritative datasets from the Department of Statistics Malaysia (DOSM)**:

1. **Consumer Price Index by State (2015-2025):** Monthly food inflation data (Division 01) covering 133 months across 16 states (65KB), enabling decade-long temporal analysis.

2. **Household Income Survey 2022:** State-level median household income from DOSM's biennial survey (8.9KB), revealing disparities from RM3,614 (Kelantan) to RM10,201 (Putrajaya).

3. **Poverty in Malaysia 2022:** Absolute poverty rates by state (9.3KB), highlighting extreme disparities, Sabah's 19.7% versus Putrajaya's 0.1%.

4. **Labour Force Survey Q4 2024:** Quarterly unemployment rates by state (27KB), providing current employment context.

5. **Malaysia State Boundaries (TopoJSON):** Geographic data for cartographic visualization (4.7KB).

**Total: 115KB** (within 1MB constraint). All datasets represent the most recent available data from Malaysia's authoritative statistical agency, ensuring reliability and policy relevance.

---

## Visualization Idioms and Rationale

**1. Multi-Metric Interactive Choropleth Map:** Area marks with color encoding visualize five economic indicators via dropdown selector (food inflation, poverty, unemployment, income, affordability index). Dynamic extent transforms calculate min/max values for each metric, adapting legend domains automatically. The perceptually uniform Viridis color scheme (purple/blue → green → yellow) ensures clear visual distinction across the full range of values. This reveals Malaysia's east-west economic divide across multiple dimensions.

**2. Four-Dimensional Scatter Plot:** Circle marks encode income (X-position), inflation (Y-position), poverty (size), and unemployment (color). This exploits position as the most accurate perceptual channel (Cleveland & McGill) for primary metrics. Interactive income threshold slider enables segment-specific analysis. Conditional labels highlight outliers (Sabah, Kelantan, Selangor, Putrajaya).

**3. Multi-Line Time Series with State Groups:** Line marks reveal decade-long inflation trajectories. Interactive dropdown selects state groups (high vulnerability, high income, geographic regions, or all 16 states). Dashed outline rectangle in neutral gray annotates COVID-19 period (March 2020 - May 2023) with colour-blind-friendly pattern encoding, demonstrating uniform national inflation patterns despite regional income disparities.

**4. Grouped Bar Chart with Interactive Filtering:** Four normalized metrics (0-100 scale) displayed as grouped horizontal bars. Interactive dropdown selects state groups (default 9, all 16, vulnerability-based, or geographic regions). Tooltips show both actual values with units and normalized vulnerability scores.

**5. Affordability Burden Index Map with Regional Highlighting:** Viridis color scheme (purple/blue for lower burden → yellow-green for higher burden) visualizes weighted composite index: `(Poverty * 2) + (Unemployment * 1.5) + (Inflation * 3) - (Income/10000 * 5)`. Interactive dropdown highlights vulnerability-based groups (top/bottom 8 by rank) or geographic regions using conditional stroke width and opacity encoding.

---

## Conclusion

This multi-visualization approach demonstrates that food affordability requires examining inflation alongside income, poverty, and employment. The interactive framework enables evidence-based, geographically targeted interventions for Malaysian food security policy.
