console.log("AeroQuote is ready!");
let selectedAirports = {
    "departure": null,
    "destination": null,
    "return-departure": null,
    "return-destination": null
};

function getAirportScore(airport, search){
    let code = airport[0].toLowerCase();
    let city = airport[1].toLowerCase();
    let country = airport[2].toLowerCase();
    let name = airport[3].toLowerCase();

    if (code === search){
        return 0;
    }

    if (code.startsWith(search)){
        return 1;
    }

    if (city.startsWith(search)){
        return 2;
    }

    if (city.includes(search) || name.includes(search) || country.startsWith(search)){
        return 3;
    }

    return 4;
}
function searchAirports(query){
    let search = query.trim().toLowerCase();

    if (search === "") {
        return [];
    }

    let results = AIRPORTS.filter(function(airport){
        return airport[0].toLowerCase().includes(search)  ||
               airport[1].toLowerCase().includes(search)  ||
               airport[2].toLowerCase().includes(search)  ||
               airport[3].toLowerCase().includes(search);
    });

    results.sort(function(a, b){
        let scoreA = getAirportScore(a, search);
        let scoreB = getAirportScore(b, search);

        if (scoreA === scoreB){
            return a[0].localeCompare(b[0]);
        }

        return scoreA - scoreB;
    });
    return results;
}
function selectAirport(inputId,airport){
    let input = document.getElementById(inputId);

    selectedAirports[inputId] = airport;

    input.value = `${airport[1]} (${airport[0]})`;

    let container = document.getElementById(`${inputId}-suggestions`);
    container.hidden = true;

    generateQuote();
}

function renderAirportSuggestions(inputId, query){
    let container = document.getElementById(`${inputId}-suggestions`);

    container.textContent = "";

    if (query.trim() === ""){
        container.hidden = true;
        return;
    }

    let results = searchAirports(query).slice(0, 8);

    container.hidden = false;

    if (results.length === 0){
        container.textContent = "No matching airports found";
        return;
    }

    results.forEach(function(airport){
        let option = document.createElement("div");
        option.className = "airport-option";
        option.textContent = `${airport[0]} - ${airport[1]} | ${airport[3]} | ${airport[2]}`;
        
        option.addEventListener("click", function(){
            selectAirport(inputId, airport);
        });
        container.appendChild(option);
    });
}
function setupAirportAutocomplete(inputId){
    let input = document.getElementById(inputId);
    let container = document.getElementById(`${inputId}-suggestions`);

    input.addEventListener("input", function(){
        selectedAirports[inputId] = null;
        renderAirportSuggestions(inputId, this.value);
    });

    document.addEventListener("click", function(event){
        if (!input.contains(event.target) && !container.contains(event.target)){
            container.hidden = true;
        }
    });
}
function formatPrice(amount){
    let rounded= Math.round(Number(amount));
    return rounded.toLocaleString("en-US");
}
function formatDate(date){
    if (!date){
        return "";
    }
    let dateObject= new Date(`${date}T00:00`);
    let formatted= dateObject.toLocaleDateString("en-GB", {
        weekday: "short",
        day: "2-digit",
        month: "short",
        year: "numeric"
    });
    return formatted.replace(",", "");
}

function airportTimeToUTC(date, time, airport){

    if (!date || !time || !airport){
        return null;
    }

    if (typeof Temporal === "undefined"){
        return null;
    }

    let iata = airport[0];
    let timezone = AIRPORT_TIMEZONES[iata];

    if (!timezone){
        return null;
    }

    try {
        let zonedTime = Temporal.ZonedDateTime.from(
            `${date}T${time}[${timezone}]`,
            { disambiguation: "reject" } 
        );
        return zonedTime.epochMilliseconds;

    }catch (error){
        return null;
    }
}

function calculateDurationMinutes(departureDate, departureTime, departureAirport, arrivalDate, arrivalTime, arrivalAirport){
    let departureUTC = airportTimeToUTC(departureDate, departureTime, departureAirport);
    let arrivalUTC = airportTimeToUTC(arrivalDate, arrivalTime, arrivalAirport);

    if (departureUTC === null || arrivalUTC === null){
        return null;
    }

    let minutes = (arrivalUTC - departureUTC) / 60000;

    if (minutes <=0){
        return null;
    }

    return minutes;

}

function formatDuration(totalMinutes){

    if (totalMinutes === null || !Number.isFinite(totalMinutes) || totalMinutes <=0){
        return "Not available";
    }

    let hours = Math.floor(totalMinutes / 60);
    let minutes = totalMinutes % 60;

    return `${hours} Hrs ${String(minutes).padStart(2, "0")} Mins`;
}

function resolveDuration(automaticMinutes, hoursId, minutesId){

    let hoursInput = document.getElementById(hoursId);
    let minutesInput = document.getElementById(minutesId);

    if (hoursInput.validity.badInput || minutesInput.validity.badInput){
        return null;
    }

    let hoursValue = hoursInput.value;
    let minutesValue = minutesInput.value;
    
    if (hoursValue === "" && minutesValue === ""){
        return automaticMinutes;
    }
    let hours = Number(hoursValue);
    let minutes = Number(minutesValue);

    if (!Number.isInteger(hours) || !Number.isInteger(minutes) ||
        hours < 0 || minutes < 0 || minutes > 59){
        return null;
        }

        let totalMinutes = hours * 60 + minutes;

        if (totalMinutes <= 0 || !Number.isSafeInteger(totalMinutes)){
            return null;
        }

        return totalMinutes;
}

function generateQuote(){
    let tripType= document.querySelector( `input[name="trip-type"]:checked`).value;
    console.log("Trip type:", tripType);
    let messageFormat= document.querySelector(`input[name="fmt"]:checked`).value;
    console.log("message format:", messageFormat);
    if (tripType==="one-way"){
        document.getElementById("return-flight").hidden=true;
    }else{
        document.getElementById("return-flight").hidden=false;
    }
    let airlineName= document.getElementById("airline").value;
    let cabinClass= document.getElementById("cabin").value;
    let departureCity= document.getElementById("departure").value;
    let destinationCity= document.getElementById("destination").value;
    let departureDate= document.getElementById("departure-date").value;
    let departureTime= document.getElementById("departure-time").value;
let arrivalDate= document.getElementById("arrival-date").value;
let arrivalTime= document.getElementById("arrival-time").value;
let ticketPriceInput= document.getElementById("ticket-price").value;
let childPriceInput= document.getElementById("child-price").value;
let infantPriceInput= document.getElementById("infant-price").value;
let hideFee = document.getElementById("hide-fee").checked;
let showBags= document.getElementById("show-bags").checked;
let showBreakdown= document.getElementById("show-breakdown").checked;
let serviceChargeInput= document.getElementById("service-charge").value;
let baggageAllowance= document.getElementById("baggage").value;
let cabinBaggage= document.getElementById("cabin-baggage").value;
let quoteValidity= document.getElementById("validity").value;
let adults= Number(document.getElementById("adults").value);
let children= Number(document.getElementById("children").value);
let infants=Number(document.getElementById("infants").value);
if (infants > adults){
    infants= adults;
    document.getElementById("infants").value= infants;
}
let totalPassengers= adults + children + infants;
let passengerText= `${adults} ${adults===1? "Adult": "Adults"}`;
if (children>0){
    passengerText += `, ${children} ${children===1? "Child" :"Children"}`;
}
if (infants>0){
    passengerText += `, ${infants} ${infants ===1? "Infant": "Infants"}`;
}
document.getElementById("passenger-toggle").textContent= passengerText;
console.log("Total passengers:", totalPassengers);
document.getElementById("adults-minus").disabled= adults <= 1;
document.getElementById("adults-plus").disabled= adults >= 9;
document.getElementById("children-minus").disabled= children <= 0;
document.getElementById("children-plus").disabled= children >= 8;
document.getElementById("infants-minus").disabled= infants <= 0;
document.getElementById("infants-plus").disabled= infants >= adults;
document.getElementById("child-price-group").hidden= children === 0;
document.getElementById("infant-price-group").hidden= infants === 0;
let returnAirline= document.getElementById("return-airline").value;
let returnDepartureCity= document.getElementById("return-departure").value;
let returnDestinationCity= document.getElementById("return-destination").value;
let returnDepartureDate= document.getElementById("return-departure-date").value;
let returnDepartureTime= document.getElementById("return-departure-time").value;
let returnArrivalDate= document.getElementById("return-arrival-date").value;
let returnArrivalTime=document.getElementById("return-arrival-time").value;
let adultTotal=adults * Number(ticketPriceInput);
let childTotal= children* Number(childPriceInput);
let infantTotal= infants * Number(infantPriceInput);
let subtotal= adultTotal + childTotal + infantTotal;
let totalPrice= subtotal + Number(serviceChargeInput);
let serviceFee= Number(serviceChargeInput);
let displayAdultPrice= Number(ticketPriceInput);
let displayAdultTotal= adultTotal;
if (hideFee){
    displayAdultTotal += serviceFee;
    if (serviceFee % adults === 0){
        displayAdultPrice += serviceFee / adults;
    }
}
let durationMinutes = calculateDurationMinutes(
    departureDate,
    departureTime,
    selectedAirports["departure"],
    arrivalDate,
    arrivalTime,
    selectedAirports["destination"]
);

let finalDurationMinutes = resolveDuration(
    durationMinutes,
    "duration-hours",
    "duration-minutes"
);

let durationText= formatDuration(finalDurationMinutes);

let returnDurationMinutes = calculateDurationMinutes(
    returnDepartureDate,
    returnDepartureTime,
    selectedAirports["return-departure"],
    returnArrivalDate,
    returnArrivalTime,
    selectedAirports["return-destination"]
);

let finalReturnDurationMinutes = resolveDuration(
    returnDurationMinutes,
    "return-duration-hours",
    "return-duration-minutes"

);

let returnDurationText= formatDuration(finalReturnDurationMinutes);

let quoteTitle= `Flight Quotation: ${departureCity} to ${destinationCity}`;
if (tripType==="round-trip"){
    quoteTitle += " (Round Trip)";
}
if (messageFormat==="whatsapp"){
    quoteTitle= `*${quoteTitle}*`;
}else{
    quoteTitle= `Subject: ${quoteTitle}`;
}
let outboundHeading= "Onward Journey";
let returnHeading= "Return Journey";
if (messageFormat==="whatsapp"){
    outboundHeading= `*${outboundHeading}*`;
    returnHeading= `*${returnHeading}*`;
}
let quotation= `${quoteTitle}

${outboundHeading}
Flight: ${airlineName}
From: ${departureCity} | ${formatDate(departureDate)}, ${departureTime}
To: ${destinationCity} | ${formatDate(arrivalDate)}, ${arrivalTime}
Duration: ${durationText}`;
if (tripType==="round-trip"){
    quotation+=`

${returnHeading}
Flight: ${returnAirline}
From: ${returnDepartureCity} | ${formatDate(returnDepartureDate)}, ${returnDepartureTime}
To: ${returnDestinationCity} | ${formatDate(returnArrivalDate)}, ${returnArrivalTime}
Duration: ${returnDurationText}`;
}
quotation +=`

Cabin: ${cabinClass}
Passengers: ${passengerText}`;
if (showBags){
quotation +=`
Baggage: ${baggageAllowance} kg check-in, ${cabinBaggage} kg cabin`;
}
if (showBreakdown){ 
if (totalPassengers === 1){
    quotation +=`
Fare: AED ${formatPrice(displayAdultTotal)}`;
} else if (hideFee && serviceFee % adults !== 0){
    quotation +=`
Adult Fare (${adults}): AED ${formatPrice(displayAdultTotal)}`;
} else{
    quotation +=`
Adult Fare (${adults} x AED ${formatPrice(displayAdultPrice)}): AED ${formatPrice(displayAdultTotal)}`;
}
if (children >0){
    quotation +=`
Child Fare (${children} x AED ${formatPrice(childPriceInput)}): AED ${formatPrice(childTotal)}`;
}
if (infants >0){
    if (infantTotal === 0){
        quotation +=`
Infant Fare (${infants}): Free`;
    } else{
    quotation +=`
Infant Fare (${infants} x AED ${formatPrice(infantPriceInput)}): AED ${formatPrice(infantTotal)}`;
    }
}
if (!hideFee){
    quotation +=`
Service Fee: AED ${formatPrice(serviceChargeInput)}`;
}
}
let totalText= `Total Fare: AED ${formatPrice(totalPrice)}`;
if (messageFormat==="whatsapp"){
    totalText= `*${totalText}*`;
}
quotation +=`
${totalText}

Fare valid for ${quoteValidity} and subject to availability at the time of booking.`;


document.getElementById("quote-result").textContent=quotation;

}

document.getElementById("generate-quotation").addEventListener("click",generateQuote);

document.getElementById("quote-form").addEventListener("input",generateQuote);
document.getElementById("wa").addEventListener("change",generateQuote);
document.getElementById("em").addEventListener("change",generateQuote);
document.getElementById("adults-plus").addEventListener("click", function(){
    document.getElementById("adults").stepUp();
    generateQuote();
});

document.getElementById("adults-minus").addEventListener("click", function(){
    document.getElementById("adults").stepDown();
    generateQuote();
});
document.getElementById("children-plus").addEventListener("click", function(){
    document.getElementById("children").stepUp();
    generateQuote();
});
document.getElementById("children-minus").addEventListener("click",function(){
  document.getElementById("children").stepDown();
  generateQuote();  
});
document.getElementById("infants-plus").addEventListener("click", function(){
    document.getElementById("infants").stepUp();
    generateQuote();
});
document.getElementById("infants-minus").addEventListener("click", function(){
    document.getElementById("infants").stepDown();
    generateQuote();
});
document.getElementById("passenger-toggle").addEventListener("click", function(){
    let passengerDetails= document.getElementById("passenger-details");
    passengerDetails.hidden= !passengerDetails.hidden;
});
document.addEventListener("click", function(event){
    let passengerDetails= document.getElementById("passenger-details");
    let passengerToggle= document.getElementById("passenger-toggle");
    if (!passengerDetails.contains(event.target)&& !passengerToggle.contains(event.target)){
        passengerDetails.hidden= true;
    }
});
document.getElementById("passenger-done").addEventListener("click", function(){
    document.getElementById("passenger-details").hidden= true;
});
document.getElementById("copy-quotation").addEventListener("click", function(){
    let message = document.getElementById("quote-result").textContent;
    let copyButton = document.getElementById("copy-quotation");

    navigator.clipboard.writeText(message).then(function(){
        copyButton.textContent = "Copied!";

        setTimeout(function(){
            copyButton.textContent ="Copy message";
        }, 2000);
        }).catch(function(){
            alert("Unable to copy message.");
        });
    });
document.getElementById("share-whatsapp").addEventListener("click", function(){
    let message = document.getElementById("quote-result").textContent;
    let encodedMessage = encodeURIComponent(message);
    let whatsappUrl = `https://wa.me/?text=${encodedMessage}`;
    window.open(whatsappUrl, "_blank", "noopener,noreferrer");
});
setupAirportAutocomplete("departure");
setupAirportAutocomplete("destination");
setupAirportAutocomplete("return-departure");
setupAirportAutocomplete("return-destination");
generateQuote();