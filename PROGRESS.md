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

## Lesson 15.3 - Multi-city trips

- Added a Multi-city option next to One-way and Round-trip
- The quote now loops through each flight instead of having separate onward and return blocks
- Round-trip quotes show Onward Journey and Return Journey, and multicity quotes show Flight 1 and Flight 2
- Cabin, passengers and the total fare only show once at the bottom
- Fixed extra spaces at the start of quote lines

## Lesson 15.4 Multi-city flight cards
- added an Add Flight button, only shows when multi-city is picked
- new flight get made from a templete with ids like extra-3-departure
- every new card has airport search and a remove button
- when you remove one the other cards renumber again 
- extra flights show up in the quote and the title has the new cities
- if you switch back to one-way or round trip the extra cards hide
- tested it, everything works and the 16 airports tests still pass

## Lesson 15.5 Connecting flights

- added an Add Connecting button under each journey card
- each journey can have up to 3 flights now, then the button hides
- every connection has its own airport search, date and remove button
- removing a flight also remove its connection
- the quote shows each flight and a layover line with the city in between 
- tested it, everything works and the old tests still pass

## Lesson 15.6 Layover alingment

- changed the layover text so it matches the reference now, like "Layover: Dubai, 3 Hrs 15 Mins"
- added small layover chips between the connecting flights, they show the city and how long the gap is
- if thr layover is under 45 mins the chip goes peach
- had a few typos to fix (comma instead of a dot in a selector, spelt background wrond lol)