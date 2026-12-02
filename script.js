console.log("AeroQuote is ready!");
let selectedAirports = {
    "departure": null,
    "destination": null,
    "return-departure": null,
    "return-destination": null
};
let extraFlights = [];
let nextFlightId = 3;

function getAirportScore(airport, search) {
    let code = airport[0].toLowerCase();
    let city = airport[1].toLowerCase();
    let country = airport[2].toLowerCase();
    let name = airport[3].toLowerCase();

    if (code === search) {
        return 0;
    }

    if (code.startsWith(search)) {
        return 1;
    }

    if (city.startsWith(search)) {
        return 2;
    }

    if (city.includes(search) || name.includes(search) || country.startsWith(search)) {
        return 3;
    }

    return 4;
}
function searchAirports(query) {
    let search = query.trim().toLowerCase();

    if (search === "") {
        return [];
    }

    let results = AIRPORTS.filter(function (airport) {
        return airport[0].toLowerCase().includes(search) ||
            airport[1].toLowerCase().includes(search) ||
            airport[2].toLowerCase().includes(search) ||
            airport[3].toLowerCase().includes(search);
    });

    results.sort(function (a, b) {
        let scoreA = getAirportScore(a, search);
        let scoreB = getAirportScore(b, search);

        if (scoreA === scoreB) {
            return a[0].localeCompare(b[0]);
        }

        return scoreA - scoreB;
    });
    return results;
}
function selectAirport(inputId, airport) {
    let input = document.getElementById(inputId);

    selectedAirports[inputId] = airport;

    input.value = `${airport[1]} (${airport[0]})`;

    let container = document.getElementById(`${inputId}-suggestions`);
    container.hidden = true;

    generateQuote();
}

function renderAirportSuggestions(inputId, query) {
    let container = document.getElementById(`${inputId}-suggestions`);

    container.textContent = "";

    if (query.trim() === "") {
        container.hidden = true;
        return;
    }

    let results = searchAirports(query).slice(0, 8);

    container.hidden = false;

    if (results.length === 0) {
        container.textContent = "No matching airports found";
        return;
    }

    results.forEach(function (airport) {
        let option = document.createElement("div");
        option.className = "airport-option";
        option.textContent = `${airport[0]} - ${airport[1]} | ${airport[3]} | ${airport[2]}`;

        option.addEventListener("click", function () {
            selectAirport(inputId, airport);
        });
        container.appendChild(option);
    });
}
function setupAirportAutocomplete(inputId, signal) {
    let input = document.getElementById(inputId);
    let container = document.getElementById(`${inputId}-suggestions`);

    input.addEventListener("input", function () {
        selectedAirports[inputId] = null;
        renderAirportSuggestions(inputId, this.value);
    }, { signal: signal });

    document.addEventListener("click", function (event) {
        if (!input.contains(event.target) && !container.contains(event.target)) {
            container.hidden = true;
        }
    }, { signal: signal });
}
function formatPrice(amount) {
    let rounded = Math.round(Number(amount));
    return rounded.toLocaleString("en-US");
}
function formatDate(date) {
    if (!date) {
        return "";
    }
    let dateObject = new Date(`${date}T00:00`);
    let formatted = dateObject.toLocaleDateString("en-GB", {
        weekday: "short",
        day: "2-digit",
        month: "short",
        year: "numeric"
    });
    return formatted.replace(",", "");
}

function airportTimeToUTC(date, time, airport) {

    if (!date || !time || !airport) {
        return null;
    }

    if (typeof Temporal === "undefined") {
        return null;
    }

    let iata = airport[0];
    let timezone = AIRPORT_TIMEZONES[iata];

    if (!timezone) {
        return null;
    }

    try {
        let zonedTime = Temporal.ZonedDateTime.from(
            `${date}T${time}[${timezone}]`,
            { disambiguation: "reject" }
        );
        return zonedTime.epochMilliseconds;

    } catch (error) {
        return null;
    }
}

function calculateDurationMinutes(departureDate, departureTime, departureAirport, arrivalDate, arrivalTime, arrivalAirport) {
    let departureUTC = airportTimeToUTC(departureDate, departureTime, departureAirport);
    let arrivalUTC = airportTimeToUTC(arrivalDate, arrivalTime, arrivalAirport);

    if (departureUTC === null || arrivalUTC === null) {
        return null;
    }

    let minutes = (arrivalUTC - departureUTC) / 60000;

    if (minutes <= 0) {
        return null;
    }

    return minutes;

}

function formatDuration(totalMinutes) {

    if (totalMinutes === null || !Number.isFinite(totalMinutes) || totalMinutes <= 0) {
        return "Not available";
    }

    let hours = Math.floor(totalMinutes / 60);
    let minutes = totalMinutes % 60;

    return `${hours} Hrs ${String(minutes).padStart(2, "0")} Mins`;
}

function resolveDuration(automaticMinutes, hoursId, minutesId) {

    let hoursInput = document.getElementById(hoursId);
    let minutesInput = document.getElementById(minutesId);

    if (hoursInput.validity.badInput || minutesInput.validity.badInput) {
        return null;
    }

    let hoursValue = hoursInput.value;
    let minutesValue = minutesInput.value;

    if (hoursValue === "" && minutesValue === "") {
        return automaticMinutes;
    }
    let hours = Number(hoursValue);
    let minutes = Number(minutesValue);

    if (!Number.isInteger(hours) || !Number.isInteger(minutes) ||
        hours < 0 || minutes < 0 || minutes > 59) {
        return null;
    }

    let totalMinutes = hours * 60 + minutes;

    if (totalMinutes <= 0 || !Number.isSafeInteger(totalMinutes)) {
        return null;
    }

    return totalMinutes;
}
function readFlightField(prefix, field) {
    let id = `${prefix}${field}`;
    return document.getElementById(id).value;
}

function readFlightSegment(prefix) {
    let airline = readFlightField(prefix, "airline");
    let flightNumber = readFlightField(prefix, "flight-number").trim();
    let from = readFlightField(prefix, "departure");
    let to = readFlightField(prefix, "destination");
    let departureDate = readFlightField(prefix, "departure-date");
    let departureTime = readFlightField(prefix, "departure-time");
    let arrivalDate = readFlightField(prefix, "arrival-date");
    let arrivalTime = readFlightField(prefix, "arrival-time");

    let fromAirport = selectedAirports[`${prefix}departure`];
    let toAirport = selectedAirports[`${prefix}destination`];

    let automaticMinutes = calculateDurationMinutes(
        departureDate,
        departureTime,
        fromAirport,
        arrivalDate,
        arrivalTime,
        toAirport
    );

    let durationMinutes = resolveDuration(
        automaticMinutes,
        `${prefix}duration-hours`,
        `${prefix}duration-minutes`
    );

    let durationText = formatDuration(durationMinutes);

    return {
        airline,
        flightNumber,
        from,
        to,
        departureDate,
        departureTime,
        arrivalDate,
        arrivalTime,
        fromAirport,
        toAirport,
        durationMinutes,
        durationText
    };
}
function formatFlightName(segment) {
    let airline = segment.airline.trim();
    let flightNumber = segment.flightNumber.trim();

    let parts = [airline, flightNumber].filter(function (part) {
        return part !== "";
    });

    return parts.join(" ");
}

function addFlight() {
    let tripType = document.querySelector(`input[name="trip-type"]:checked`).value;
    if (tripType !== "multi-city") {
        return;
    }


    let template = document.getElementById("flight-template");
    let card = template.content.firstElementChild.cloneNode(true);

    let prefix = `extra-${nextFlightId}-`;
    nextFlightId++;

    let fields = card.querySelectorAll("[data-field]");
    fields.forEach(function (field) {
        field.id = `${prefix}${field.dataset.field}`;
        if (field.tagName === "INPUT") {
            field.name = field.id;
        }
    });

    let labels = card.querySelectorAll("[data-label-for]");
    labels.forEach(function (label) {
        label.htmlFor = `${prefix}${label.dataset.labelFor}`;
    });

    document.getElementById("extra-flights").appendChild(card);

    selectedAirports[`${prefix}departure`] = null;
    selectedAirports[`${prefix}destination`] = null;

    let controller = new AbortController();
    setupAirportAutocomplete(`${prefix}departure`, controller.signal);
    setupAirportAutocomplete(`${prefix}destination`, controller.signal);

    let removeButton = card.querySelector(".remove-flight");
    removeButton.addEventListener("click", function () {
        removeFlight(prefix);
    });

    extraFlights.push({
        prefix: prefix,
        card: card,
        controller: controller
});

    generateQuote();
}

function removeFlight(prefix) {
    let index = extraFlights.findIndex(function (flight) {
        return flight.prefix === prefix;
    });

    if (index === -1) {
        return;
    }

    let flight = extraFlights[index];

    flight.controller.abort();
    flight.card.remove();

    delete selectedAirports[`${prefix}departure`];
    delete selectedAirports[`${prefix}destination`];

    extraFlights.splice(index, 1);

    generateQuote();
}

function updateTripVisibility(tripType) {
    let returnFlight = document.getElementById("return-flight");
    let onwardHeading = document.getElementById("onward-heading");
    let returnHeading = document.getElementById("return-heading");

    if (tripType === "one-way") {
        returnFlight.hidden = true;
        onwardHeading.textContent = "Onward Flight";
        returnHeading.textContent = "Return Flight";
    } else if (tripType === "round-trip") {
        returnFlight.hidden = false;
        onwardHeading.textContent = "Onward Flight";
        returnHeading.textContent = "Return Flight";
    } else if (tripType === "multi-city") {
        returnFlight.hidden = false;
        onwardHeading.textContent = "Flight 1";
        returnHeading.textContent = "Flight 2";
    }

    let isMultiCity = tripType === "multi-city";

    document.getElementById("extra-flights").hidden = !isMultiCity;
    document.getElementById("add-flight").hidden = !isMultiCity;

    extraFlights.forEach(function (flight, index) {
        flight.card.hidden = !isMultiCity;

        if (isMultiCity) {
            let heading = flight.card.querySelector(".extra-flight-heading");
            heading.textContent = `Flight ${index + 3}`;
        }
    });
}

function getActiveFlightSegments(tripType) {
    let segments = [];

    segments.push(readFlightSegment(""));

    if (tripType === "round-trip" || tripType === "multi-city") {
        segments.push(readFlightSegment("return-"));
    }

    if (tripType === "multi-city") {
        extraFlights.forEach(function (flight) {
            segments.push(readFlightSegment(flight.prefix));
        });
    }
    return segments;
}

function getFlightCity(airport, inputText) {
    if (airport) {
        return airport[1];
    }

    return inputText.trim();
}

function buildQuoteTitle(tripType, segments) {
    let first = segments[0];

    if (tripType === "multi-city") {
        let firstCity = getFlightCity(first.fromAirport, first.from);
        let stops = [firstCity === "" ? "From" : firstCity];

        segments.forEach(function (segment) {
            let city = getFlightCity(segment.toAirport, segment.to);
            let lastStop = stops[stops.length - 1];

            if (city !== "" && city !== lastStop) {
                stops.push(city);
            }
        });

        return `Flight Quotation: ${stops.join(" to ")} (Multi-City)`;
    }

    let title = `Flight Quotation: ${first.from} to ${first.to}`;

    if (tripType === "round-trip") {
        title += " (Round Trip)";
    }

    return title;
}

function getJourneyHeading(tripType, index) {
    if (tripType === "multi-city") {
        return `Flight ${index + 1}`;
    }

    if (index === 0) {
        return "Onward Journey";
    }

    return "Return Journey";
}

function generateQuote() {
    let tripType = document.querySelector(`input[name="trip-type"]:checked`).value;
    console.log("Trip type:", tripType);
    let messageFormat = document.querySelector(`input[name="fmt"]:checked`).value;
    console.log("message format:", messageFormat);
    updateTripVisibility(tripType);
    let cabinClass = document.getElementById("cabin").value;
    let segments = getActiveFlightSegments(tripType);
    let ticketPriceInput = document.getElementById("ticket-price").value;
    let childPriceInput = document.getElementById("child-price").value;
    let infantPriceInput = document.getElementById("infant-price").value;
    let hideFee = document.getElementById("hide-fee").checked;
    let showBags = document.getElementById("show-bags").checked;
    let showBreakdown = document.getElementById("show-breakdown").checked;
    let serviceChargeInput = document.getElementById("service-charge").value;
    let baggageAllowance = document.getElementById("baggage").value;
    let cabinBaggage = document.getElementById("cabin-baggage").value;
    let quoteValidity = document.getElementById("validity").value;
    let adults = Number(document.getElementById("adults").value);
    let children = Number(document.getElementById("children").value);
    let infants = Number(document.getElementById("infants").value);
    if (infants > adults) {
        infants = adults;
        document.getElementById("infants").value = infants;
    }
    let totalPassengers = adults + children + infants;
    let passengerText = `${adults} ${adults === 1 ? "Adult" : "Adults"}`;
    if (children > 0) {
        passengerText += `, ${children} ${children === 1 ? "Child" : "Children"}`;
    }
    if (infants > 0) {
        passengerText += `, ${infants} ${infants === 1 ? "Infant" : "Infants"}`;
    }
    document.getElementById("passenger-toggle").textContent = passengerText;
    console.log("Total passengers:", totalPassengers);
    document.getElementById("adults-minus").disabled = adults <= 1;
    document.getElementById("adults-plus").disabled = adults >= 9;
    document.getElementById("children-minus").disabled = children <= 0;
    document.getElementById("children-plus").disabled = children >= 8;
    document.getElementById("infants-minus").disabled = infants <= 0;
    document.getElementById("infants-plus").disabled = infants >= adults;
    document.getElementById("child-price-group").hidden = children === 0;
    document.getElementById("infant-price-group").hidden = infants === 0;
    let adultTotal = adults * Number(ticketPriceInput);
    let childTotal = children * Number(childPriceInput);
    let infantTotal = infants * Number(infantPriceInput);
    let subtotal = adultTotal + childTotal + infantTotal;
    let totalPrice = subtotal + Number(serviceChargeInput);
    let serviceFee = Number(serviceChargeInput);
    let displayAdultPrice = Number(ticketPriceInput);
    let displayAdultTotal = adultTotal;
    if (hideFee) {
        displayAdultTotal += serviceFee;
        if (serviceFee % adults === 0) {
            displayAdultPrice += serviceFee / adults;
        }
    }

    let quoteTitle = buildQuoteTitle(tripType, segments);
    if (messageFormat === "whatsapp") {
        quoteTitle = `*${quoteTitle}*`;
    } else {
        quoteTitle = `Subject: ${quoteTitle}`;
    }

    let quotation = `${quoteTitle}`;

    segments.forEach(function (segment, index) {
        let heading = getJourneyHeading(tripType, index);

        if (messageFormat === "whatsapp") {
            heading = `*${heading}*`;
        }

        let flightName = formatFlightName(segment);
        let flightLine = flightName === "" ? "" : `Flight: ${flightName}\n`;

        quotation += `

${heading}
${flightLine}From: ${segment.from} | ${formatDate(segment.departureDate)}, ${segment.departureTime}
To: ${segment.to} | ${formatDate(segment.arrivalDate)}, ${segment.arrivalTime}
Duration: ${segment.durationText}`;
    });

    quotation += `

Cabin: ${cabinClass}
Passengers: ${passengerText}`;
    if (showBags) {
        quotation += `
Baggage: ${baggageAllowance} kg check-in, ${cabinBaggage} kg cabin`;
    }
    if (showBreakdown) {
        if (totalPassengers === 1) {
            quotation += `
Fare: AED ${formatPrice(displayAdultTotal)}`;
        } else if (hideFee && serviceFee % adults !== 0) {
            quotation += `
Adult Fare (${adults}): AED ${formatPrice(displayAdultTotal)}`;
        } else {
            quotation += `
Adult Fare (${adults} x AED ${formatPrice(displayAdultPrice)}): AED ${formatPrice(displayAdultTotal)}`;
        }
        if (children > 0) {
            quotation += `
Child Fare (${children} x AED ${formatPrice(childPriceInput)}): AED ${formatPrice(childTotal)}`;
        }
        if (infants > 0) {
            if (infantTotal === 0) {
                quotation += `
Infant Fare (${infants}): Free`;
            } else {
                quotation += `
Infant Fare (${infants} x AED ${formatPrice(infantPriceInput)}): AED ${formatPrice(infantTotal)}`;
            }
        }
        if (!hideFee) {
            quotation += `
Service Fee: AED ${formatPrice(serviceChargeInput)}`;
        }
    }
    let totalText = `Total Fare: AED ${formatPrice(totalPrice)}`;
    if (messageFormat === "whatsapp") {
        totalText = `*${totalText}*`;
    }
    quotation += `
${totalText}

Fare valid for ${quoteValidity} and subject to availability at the time of booking.`;


    document.getElementById("quote-result").textContent = quotation;

}

document.getElementById("generate-quotation").addEventListener("click", generateQuote);

document.getElementById("quote-form").addEventListener("input", generateQuote);
document.getElementById("wa").addEventListener("change", generateQuote);
document.getElementById("em").addEventListener("change", generateQuote);
document.getElementById("adults-plus").addEventListener("click", function () {
    document.getElementById("adults").stepUp();
    generateQuote();
});

document.getElementById("adults-minus").addEventListener("click", function () {
    document.getElementById("adults").stepDown();
    generateQuote();
});
document.getElementById("children-plus").addEventListener("click", function () {
    document.getElementById("children").stepUp();
    generateQuote();
});
document.getElementById("children-minus").addEventListener("click", function () {
    document.getElementById("children").stepDown();
    generateQuote();
});
document.getElementById("infants-plus").addEventListener("click", function () {
    document.getElementById("infants").stepUp();
    generateQuote();
});
document.getElementById("infants-minus").addEventListener("click", function () {
    document.getElementById("infants").stepDown();
    generateQuote();
});
document.getElementById("passenger-toggle").addEventListener("click", function () {
    let passengerDetails = document.getElementById("passenger-details");
    passengerDetails.hidden = !passengerDetails.hidden;
});
document.addEventListener("click", function (event) {
    let passengerDetails = document.getElementById("passenger-details");
    let passengerToggle = document.getElementById("passenger-toggle");
    if (!passengerDetails.contains(event.target) && !passengerToggle.contains(event.target)) {
        passengerDetails.hidden = true;
    }
});
document.getElementById("passenger-done").addEventListener("click", function () {
    document.getElementById("passenger-details").hidden = true;
});
document.getElementById("copy-quotation").addEventListener("click", function () {
    let message = document.getElementById("quote-result").textContent;
    let copyButton = document.getElementById("copy-quotation");

    navigator.clipboard.writeText(message).then(function () {
        copyButton.textContent = "Copied!";

        setTimeout(function () {
            copyButton.textContent = "Copy message";
        }, 2000);
    }).catch(function () {
        alert("Unable to copy message.");
    });
});
document.getElementById("share-whatsapp").addEventListener("click", function () {
    let message = document.getElementById("quote-result").textContent;
    let encodedMessage = encodeURIComponent(message);
    let whatsappUrl = `https://wa.me/?text=${encodedMessage}`;
    window.open(whatsappUrl, "_blank", "noopener,noreferrer");
});
setupAirportAutocomplete("departure");
setupAirportAutocomplete("destination");
setupAirportAutocomplete("return-departure");
setupAirportAutocomplete("return-destination");
document.getElementById("add-flight").addEventListener("click", addFlight);
generateQuote();