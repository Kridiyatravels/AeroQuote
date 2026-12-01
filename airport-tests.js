    function runAirportTests(){

    let passed = 0;
    let failed = 0;

    function test(name, condition){

        if (condition){
            passed++;
            console.log("PASS:", name);
        } else {
            failed++;
            console.error("FAIL:", name);
        }

    }

    function hasCode(results, code){
        return results.some(function(airport){
                return airport[0] === code;
            });
    }

    test("Airport database loaded", AIRPORTS.length > 0);
    test("Empty search", searchAirports("").length ===0);
    test("Whitespace search", searchAirports("   ").length ===0);
    test("database record count",AIRPORTS.length === 6071);
    test("valid record structure", AIRPORTS.every(function(airport){
        return airport.length === 5;
    }));
    test("Invalid airport search", searchAirports("zzzzzzzzz").length ===0);
    test("dubai airport search", hasCode(searchAirports("dubai"), "DXB"));
    test("Lowercase airport search", hasCode(searchAirports("dxb"), "DXB"));
    test("Search with spaces", hasCode(searchAirports("  DXB  "), "DXB"));
    test("Country search", searchAirports("India").length > 1);
    test("Nepal airports search", hasCode(searchAirports("Nepal"),  "KTM"));
    test("Exact MAA ranking", searchAirports("MAA")[0][0] === "MAA");
    test("Exact DXB ranking", searchAirports("DXB")[0][0] === "DXB");
    test("Lowercase ranking", searchAirports("maa")[0][0] === "MAA");
    test("Whitespace ranking", searchAirports(" MAA ")[0][0] === "MAA");
    test("City prefix ranking", searchAirports("Chennai")[0][0] === "MAA");

    console.log("Total tests:", passed + failed);
    console.log("Passed:", passed);
    console.log("Failed:", failed);
}