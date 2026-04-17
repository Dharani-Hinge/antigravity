export const COUNTRIES_CITIES = {
  "Remote": ["Remote"],
  "India": [
    "Agra", "Ahmedabad", "Bangalore", "Bhopal", "Bhubaneswar", "Chandigarh",
    "Chennai", "Coimbatore", "Delhi", "Gurgaon", "Guwahati", "Hyderabad",
    "Indore", "Jaipur", "Jamshedpur", "Kochi", "Kolkata", "Lucknow",
    "Ludhiana", "Mumbai", "Mysore", "Nagpur", "Noida", "Patna",
    "Pune", "Surat", "Thiruvananthapuram", "Vadodara", "Varanasi", "Visakhapatnam"
  ],
  "United States": [
    "Atlanta", "Austin", "Baltimore", "Boston", "Charlotte", "Chicago",
    "Columbus", "Dallas", "Denver", "Detroit", "Houston", "Indianapolis",
    "Jacksonville", "Las Vegas", "Los Angeles", "Memphis", "Miami",
    "Minneapolis", "Nashville", "New York", "Philadelphia", "Phoenix",
    "Portland", "Raleigh", "Sacramento", "San Antonio", "San Diego",
    "San Francisco", "San Jose", "Seattle", "Washington DC"
  ],
  "United Kingdom": [
    "Belfast", "Birmingham", "Bristol", "Cambridge", "Cardiff", "Edinburgh",
    "Glasgow", "Leeds", "Leicester", "Liverpool", "London", "Manchester",
    "Newcastle", "Nottingham", "Oxford", "Sheffield", "Southampton"
  ],
  "Canada": [
    "Calgary", "Edmonton", "Halifax", "London", "Montreal",
    "Ottawa", "Quebec City", "Regina", "Saskatoon", "Toronto",
    "Vancouver", "Victoria", "Winnipeg"
  ],
  "Australia": [
    "Adelaide", "Brisbane", "Canberra", "Darwin",
    "Gold Coast", "Hobart", "Melbourne", "Newcastle",
    "Perth", "Sydney", "Wollongong"
  ],
  "Germany": [
    "Berlin", "Bielefeld", "Bonn", "Bremen", "Cologne", "Dortmund",
    "Dresden", "Düsseldorf", "Essen", "Frankfurt", "Hamburg",
    "Hannover", "Leipzig", "Munich", "Nuremberg", "Stuttgart"
  ],
  "France": [
    "Bordeaux", "Grenoble", "Lille", "Lyon", "Marseille",
    "Montpellier", "Nantes", "Nice", "Paris", "Rennes",
    "Strasbourg", "Toulon", "Toulouse"
  ],
  "Netherlands": [
    "Amsterdam", "Eindhoven", "Groningen", "Rotterdam", "The Hague", "Utrecht"
  ],
  "Sweden": ["Gothenburg", "Malmö", "Stockholm", "Uppsala", "Västerås"],
  "Switzerland": ["Basel", "Bern", "Geneva", "Lausanne", "Zurich"],
  "Ireland": ["Cork", "Dublin", "Galway", "Limerick", "Waterford"],
  "Singapore": ["Singapore"],
  "UAE": ["Abu Dhabi", "Ajman", "Dubai", "Ras Al Khaimah", "Sharjah"],
  "Saudi Arabia": ["Dammam", "Jeddah", "Mecca", "Medina", "Riyadh"],
  "Japan": [
    "Fukuoka", "Hiroshima", "Kobe", "Kyoto",
    "Nagoya", "Osaka", "Sapporo", "Sendai", "Tokyo", "Yokohama"
  ],
  "South Korea": ["Busan", "Daegu", "Gwangju", "Incheon", "Seoul"],
  "China": [
    "Beijing", "Chengdu", "Chongqing", "Guangzhou", "Hangzhou",
    "Nanjing", "Shanghai", "Shenzhen", "Tianjin", "Wuhan", "Xi'an"
  ],
  "Malaysia": [
    "George Town", "Johor Bahru", "Kota Kinabalu",
    "Kuala Lumpur", "Kuching", "Petaling Jaya"
  ],
  "Philippines": ["Cebu City", "Davao City", "Manila", "Quezon City", "Taguig"],
  "Indonesia": ["Bandung", "Jakarta", "Makassar", "Medan", "Surabaya", "Yogyakarta"],
  "Thailand": ["Bangkok", "Chiang Mai", "Chiang Rai", "Khon Kaen", "Phuket"],
  "New Zealand": ["Auckland", "Christchurch", "Hamilton", "Wellington"],
  "Brazil": [
    "Belo Horizonte", "Brasília", "Curitiba", "Fortaleza",
    "Manaus", "Porto Alegre", "Recife", "Rio de Janeiro",
    "Salvador", "São Paulo"
  ],
  "Mexico": [
    "Guadalajara", "Juárez", "León", "Mexico City",
    "Monterrey", "Puebla", "Tijuana"
  ],
  "Argentina": ["Buenos Aires", "Córdoba", "Mendoza", "Rosario"],
  "South Africa": ["Cape Town", "Durban", "Johannesburg", "Port Elizabeth", "Pretoria"],
  "Nigeria": ["Abuja", "Ibadan", "Kano", "Lagos", "Port Harcourt"],
  "Kenya": ["Kisumu", "Mombasa", "Nairobi"],
  "Egypt": ["Alexandria", "Cairo", "Giza"],
  "Pakistan": ["Islamabad", "Karachi", "Lahore", "Peshawar", "Quetta"],
  "Bangladesh": ["Chittagong", "Dhaka", "Rajshahi", "Sylhet"],
  "Sri Lanka": ["Colombo", "Kandy", "Negombo"],
  "Israel": ["Haifa", "Jerusalem", "Tel Aviv"],
  "Turkey": ["Ankara", "Antalya", "Bursa", "Istanbul", "Izmir"],
  "Poland": ["Kraków", "Łódź", "Poznań", "Warsaw", "Wrocław"],
  "Spain": ["Barcelona", "Bilbao", "Madrid", "Málaga", "Seville", "Valencia"],
  "Italy": ["Bologna", "Florence", "Milan", "Naples", "Rome", "Turin", "Venice"],
  "Portugal": ["Braga", "Lisbon", "Porto"],
  "Belgium": ["Antwerp", "Brussels", "Ghent", "Liège"],
  "Denmark": ["Aarhus", "Copenhagen", "Odense"],
  "Finland": ["Espoo", "Helsinki", "Tampere", "Turku"],
  "Norway": ["Bergen", "Oslo", "Stavanger", "Trondheim"],
  "Austria": ["Graz", "Innsbruck", "Linz", "Vienna"],
  "Czech Republic": ["Brno", "Ostrava", "Prague"],
  "Romania": ["Bucharest", "Cluj-Napoca", "Iași", "Timișoara"],
  "Ukraine": ["Dnipro", "Kharkiv", "Kyiv", "Lviv", "Odessa"],
  "Russia": ["Kazan", "Moscow", "Novosibirsk", "Saint Petersburg", "Yekaterinburg"],
};

export const COUNTRY_LIST = Object.keys(COUNTRIES_CITIES).sort((a, b) => {
  // Keep Remote at top, then alphabetical
  if (a === "Remote") return -1;
  if (b === "Remote") return 1;
  return a.localeCompare(b);
});
