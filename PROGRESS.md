# AeroQuote Progress

## Lesson 14.4 - Form Layout
- split the form into 3 sections (trip, flights, fare and baggages)
- put onward and return flight in their own cards
- used css grid so from/to and date sit side by side
- on mobile (under 600px) the fields stack
- tested everything again, all 16 airport test pass

## Lesson 15.2 - Flight Numbers
- added optional flight number field to onward and return cards
- put airline, flight number and date in a 3 column row (goes to 1 column on phone)
- readFlightSegment now also gives flightNumber
- made formatFlightName with filter and join so empty parts are skipped
- Flight line is hidden in the quote when airline and number are both empty
- tested, everything still works and all 16 airport tests pass