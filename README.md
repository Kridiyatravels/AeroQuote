# AeroQuote

A flight quote generator I'm building for travel agents. you pick the airports, dates and it makes a quote.

im building this while learning HTML, CSS and JavaScript.

## Airport data

The airport list comes from Openflights:
https://openflights.org/data.php

its licenced under the Open Database License (ODbL 1.0):
https://opendatacommons.org/licenses/odbl/1-0/

i used a small python script (import_airports.py) to keep only IATA code and turn the data into airports.js. the script also saves each airports time zone from openflights (like DXB= Asia/dubai) so the flight duration is worked out correctly even when the airports are in different time zones.