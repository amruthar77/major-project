# import os
# import re
# import pandas as pd
# import numpy as np
# from functools import lru_cache


# # =========================================================
# # PATH
# # =========================================================

# BASE_DIR = os.path.dirname(os.path.abspath(__file__))

# FIR_FILE = os.path.join(
#     BASE_DIR,
#     "..",
#     "data",
#     "FIR_Details_Data.csv"
# )


# # =========================================================
# # SMART CITIES
# # =========================================================

# SMART_CITY_ALIASES = {

#     "Bengaluru": [
#         "BENGALURU",
#         "BANGALORE"
#     ],

#     "Belagavi": [
#         "BELAGAVI",
#         "BELGAUM"
#     ],

#     "Davanagere": [
#         "DAVANAGERE",
#         "DAVANGERE"
#     ],

#     "Hubballi-Dharwad": [
#         "HUBBALLI-DHARWAD",
#         "HUBLI-DHARWAD",
#         "HUBBALLI",
#         "HUBLI",
#         "DHARWAD"
#     ],

#     "Mangaluru": [
#         "MANGALURU",
#         "MANGALORE"
#     ],

#     "Mysuru": [
#         "MYSURU",
#         "MYSORE",
#         "MYSURU DIST",
#         "MYSURU CITY"
#     ],

#     "Shivamogga": [
#         "SHIVAMOGGA",
#         "SHIMOGA"
#     ],

#     "Tumakuru": [
#         "TUMAKURU",
#         "TUMKUR"
#     ]
# }


# # =========================================================
# # NORMALIZATION
# # =========================================================

# def normalize(value):

#     value = str(value).upper().strip()

#     value = re.sub(
#         r"[^A-Z0-9]+",
#         " ",
#         value
#     )

#     return re.sub(
#         r"\s+",
#         " ",
#         value
#     ).strip()


# # =========================================================
# # IDENTIFY SMART CITY
# # =========================================================

# def identify_city(value):

#     text = normalize(value)

#     for city, aliases in SMART_CITY_ALIASES.items():

#         for alias in aliases:

#             alias_normalized = normalize(alias)

#             if alias_normalized in text:
#                 return city

#     return None


# # =========================================================
# # LOAD FIR DATA
# # =========================================================

# print("Loading FIR dataset...")

# fir_df = pd.read_csv(
#     FIR_FILE,
#     low_memory=False
# )

# print(
#     f"Total FIR records loaded: {len(fir_df)}"
# )


# # =========================================================
# # FILTER ONLY 2023–2024
# # =========================================================

# if "FIR_YEAR" not in fir_df.columns:

#     raise RuntimeError(
#         "FIR_YEAR column not found in FIR dataset."
#     )


# fir_df["FIR_YEAR"] = pd.to_numeric(
#     fir_df["FIR_YEAR"],
#     errors="coerce"
# )


# fir_df = fir_df[
#     fir_df["FIR_YEAR"].between(
#         2023,
#         2024
#     )
# ].copy()


# print(
#     f"Using FIR records from 2023-2024: "
#     f"{len(fir_df)} records"
# )


# # =========================================================
# # DETECT LOCATION COLUMN
# # =========================================================

# district_col = next(
#     (
#         c
#         for c in fir_df.columns
#         if normalize(c) in [
#             "DISTRICT NAME",
#             "DISTRICT",
#             "CITY",
#             "CITY NAME"
#         ]
#     ),
#     None
# )


# # =========================================================
# # DETECT LATITUDE
# # =========================================================

# lat_col = next(
#     (
#         c
#         for c in fir_df.columns
#         if normalize(c) in [
#             "LATITUDE",
#             "LAT"
#         ]
#     ),
#     None
# )


# # =========================================================
# # DETECT LONGITUDE
# # =========================================================

# lng_col = next(
#     (
#         c
#         for c in fir_df.columns
#         if normalize(c) in [
#             "LONGITUDE",
#             "LONG",
#             "LON"
#         ]
#     ),
#     None
# )


# # =========================================================
# # VALIDATE COLUMNS
# # =========================================================

# if not district_col:

#     raise RuntimeError(
#         "District/City column not found in FIR dataset."
#     )


# if not lat_col or not lng_col:

#     raise RuntimeError(
#         "Latitude/Longitude columns not found."
#     )


# print(
#     f"Location column: {district_col}"
# )

# print(
#     f"Latitude column: {lat_col}"
# )

# print(
#     f"Longitude column: {lng_col}"
# )


# # =========================================================
# # CONVERT COORDINATES
# # =========================================================

# fir_df[lat_col] = pd.to_numeric(
#     fir_df[lat_col],
#     errors="coerce"
# )

# fir_df[lng_col] = pd.to_numeric(
#     fir_df[lng_col],
#     errors="coerce"
# )


# # =========================================================
# # REMOVE INVALID COORDINATES
# # =========================================================

# fir_df = fir_df.dropna(
#     subset=[
#         lat_col,
#         lng_col
#     ]
# ).copy()


# fir_df = fir_df[
#     fir_df[lat_col].between(
#         -90,
#         90
#     )
#     &
#     fir_df[lng_col].between(
#         -180,
#         180
#     )
# ].copy()


# # =========================================================
# # IDENTIFY SMART CITY
# # =========================================================

# print(
#     "Identifying Smart City records..."
# )


# fir_df["smart_city"] = (
#     fir_df[district_col]
#     .apply(identify_city)
# )


# # =========================================================
# # KEEP ONLY SMART CITY RECORDS
# # =========================================================

# fir_df = fir_df[
#     fir_df["smart_city"].notna()
# ].copy()


# print(
#     f"Smart City FIR records: "
#     f"{len(fir_df)}"
# )


# # =========================================================
# # SHOW CITY COUNTS
# # =========================================================

# print("\nSmart City FIR counts:")

# for city in SMART_CITY_ALIASES:

#     count = (
#         fir_df["smart_city"]
#         .eq(city)
#         .sum()
#     )

#     print(
#         f"  {city}: {count}"
#     )


# # =========================================================
# # GENERATE HOTSPOTS
# # =========================================================

# @lru_cache(maxsize=None)
# def get_smart_city_hotspots(city):

#     # -----------------------------------------------------
#     # VALID CITY
#     # -----------------------------------------------------

#     if city not in SMART_CITY_ALIASES:

#         return []


#     # -----------------------------------------------------
#     # SELECT CITY DATA
#     # -----------------------------------------------------

#     city_df = fir_df[
#         fir_df["smart_city"] == city
#     ].copy()


#     if city_df.empty:

#         return []


#     # -----------------------------------------------------
#     # GRID SIZE
#     # -----------------------------------------------------

#     # Approximately 1 km scale.
#     GRID_SIZE = 0.01


#     # -----------------------------------------------------
#     # CREATE GRID CELLS
#     # -----------------------------------------------------

#     city_df["lat_grid"] = (
#         np.floor(
#             city_df[lat_col] /
#             GRID_SIZE
#         )
#         * GRID_SIZE
#     )


#     city_df["lng_grid"] = (
#         np.floor(
#             city_df[lng_col] /
#             GRID_SIZE
#         )
#         * GRID_SIZE
#     )


#     # -----------------------------------------------------
#     # COUNT FIRs IN EACH GRID
#     # -----------------------------------------------------

#     grouped = (
#         city_df
#         .groupby(
#             [
#                 "lat_grid",
#                 "lng_grid"
#             ],
#             as_index=False
#         )
#         .size()
#         .rename(
#             columns={
#                 "size": "crime_count"
#             }
#         )
#     )


#     if grouped.empty:

#         return []


#     # -----------------------------------------------------
#     # REMOVE VERY LOW FREQUENCY CELLS
#     # -----------------------------------------------------

#     grouped = grouped[
#         grouped["crime_count"] >= 2
#     ].copy()


#     if grouped.empty:

#         return []


#     # -----------------------------------------------------
#     # NORMALIZE HEATMAP WEIGHT
#     # -----------------------------------------------------

#     max_count = (
#         grouped["crime_count"]
#         .max()
#     )


#     if max_count > 0:

#         grouped["weight"] = (
#             grouped["crime_count"]
#             / max_count
#         )

#     else:

#         grouped["weight"] = 0.1


#     # -----------------------------------------------------
#     # SORT HOTTEST AREAS FIRST
#     # -----------------------------------------------------

#     grouped = grouped.sort_values(
#         "crime_count",
#         ascending=False
#     )


#     # -----------------------------------------------------
#     # LIMIT NUMBER OF POINTS
#     # -----------------------------------------------------

#     grouped = grouped.head(1500)


#     # -----------------------------------------------------
#     # CONVERT TO FRONTEND FORMAT
#     # -----------------------------------------------------

#     result = []


#     for _, row in grouped.iterrows():

#         result.append({

#             "lat": round(
#                 float(
#                     row["lat_grid"]
#                     + GRID_SIZE / 2
#                 ),
#                 6
#             ),

#             "lng": round(
#                 float(
#                     row["lng_grid"]
#                     + GRID_SIZE / 2
#                 ),
#                 6
#             ),

#             "weight": round(
#                 float(
#                     row["weight"]
#                 ),
#                 4
#             ),

#             "crime_count": int(
#                 row["crime_count"]
#             )

#         })


#     return result


# # =========================================================
# # SMART CITY SUMMARY
# # =========================================================

# def get_smart_city_summary():

#     result = {}


#     for city in SMART_CITY_ALIASES:

#         city_df = fir_df[
#             fir_df["smart_city"] == city
#         ]


#         result[city] = len(
#             city_df
#         )


#     return result