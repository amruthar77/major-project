from location_service import merged_df

area = "MALLESWARAM"

matches = merged_df[
    merged_df["Village_Area_Name"] == area
]

print(matches[["Village_Area_Name", "UnitName"]])