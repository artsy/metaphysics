## artist

API: Gravity
Endpoint: GET "/api/v1/artist/{id}"

## artistSeriesConnection

API: Gravity
Endpoint: GET: "/api/v1/artist_series"

Query params:

- `artist_id`: `artistID` arg
- `artwork_id`: `artworkID` arg
- `exclude_ids`: `excludeIDs` arg

## exchangeRates

API: Gravity
Endpoint: GET: "/api/v1/exchange_rates"

The response is a flat map, e.g. {"USD": 1.0, "EUR": 0.87}, so convert it to a list
