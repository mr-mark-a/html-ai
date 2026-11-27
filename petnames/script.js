// Vocabulary lists to generate 1,000 unique, number-free names per animal (3,000 total)
const prefixes = [
"Mochi", "Luna", "Sky", "Momo", "Coco", "Leo", "Barley", "Chestnut", "Choco", "Milk",
"Hana", "Max", "Bella", "Charlie", "Lucy", "Cooper", "Daisy", "Milo", "Lily", "Rocky",
"Bear", "Molly", "Duke", "Sadie", "Tucker", "Maggie", "Oliver", "Sophie", "Jack", "Chloe",
"Toby", "Bailey", "Buster", "Lola", "Jake", "Zoe", "Cody", "Abby", "Shadow", "Ginger",
"Maple", "Autumn", "Willow", "Violet", "Clover", "Sunny", "Cosmos", "Hazel", "Fern", "Moss",
"Star", "Moon", "Sol", "Cloud", "Breeze", "Rain", "Snow", "Rainbow", "Zephyr", "Echo",
"Belle", "Ruby", "Sapphire", "Emerald", "Pearl", "Amber", "Jade", "Coral", "Opal", "Azure",
"Biscuit", "Cookie", "Muffin", "Waffle", "Pudding", "Tart", "Candy", "Caramel", "Mocha", "Latte",
"Chai", "Cocoa", "Vanilla", "Cinnamon", "Mint", "Basil", "Sage", "Thyme", "Rose", "Jasmine",
"Pino", "Noah", "Kai", "Louie", "Jasper", "Alice", "Finn", "Oscar", "Sammy", "Rosie"
];

// Including empty string first ensures 100 x 40 = 4,000 completely unique combinations
const suffixes = [
"", "kins", "bean", "pup", "paw", "tail", "whisker", "fluff", "puff", "dash",
"snug", "hopper", "bouncer", "pip", "squeak", "purr", "bark", "zoom", "spark", "glow",
"heart", "song", "joy", "charm", "spirit", "dream", "wish", "bloom", "leaf", "mist",
"frost", "breeze", "brook", "vale", "ridge", "crest", "gleam", "shimmer", "twinkle", "drift"
];

const animalTypes = ["Cat", "Dog", "Rabbit"];
const countPerAnimal = 1000;
const itemsPerPage = 48;

const seenNames = new Set();
const petDatabase = [];

// Safely encode UTF-8 string to Base64
function encodeString(rawString) {
const bytes = new TextEncoder().encode(rawString);
let binaryString = "";
for (let i = 0; i < bytes.length; i++) {
binaryString += String.fromCharCode(bytes[i]);
}
return btoa(binaryString);
}

// Generate 1,000 unique names for each animal type (Cat, Dog, Rabbit)
let globalIndex = 0;
for (let typeIdx = 0; typeIdx < animalTypes.length; typeIdx++) {
const currentType = animalTypes[typeIdx];
let generatedCount = 0;

while (generatedCount < countPerAnimal) {
const prefixIdx = globalIndex % prefixes.length;
const suffixIdx = Math.floor(globalIndex / prefixes.length) % suffixes.length;
const candidateName = prefixes[prefixIdx] + suffixes[suffixIdx];
globalIndex++;

// Strictly verify no numbers and no duplicate names
if (!/[0-9]/.test(candidateName) && !seenNames.has(candidateName)) {
  seenNames.add(candidateName);
  const rawPayload = `${currentType}:${candidateName}`;
  const encodedPayload = encodeString(rawPayload);

  petDatabase.push({
    type: currentType,
    name: candidateName,
    cipher: encodedPayload,
    searchIndex: `${candidateName.toLowerCase()} ${encodedPayload.toLowerCase()}`
  });

  generatedCount++;
}

}
}

// Download 3,000 lines of Base64 encoded names as a "petnames" file (no extension)
document.getElementById("save-btn").addEventListener("click", () => {
const fileContent = petDatabase.map(item => item.cipher).join("\n");
const blob = new Blob([fileContent], { type: "text/plain;charset=utf-8" });
const tempUrl = URL.createObjectURL(blob);
const link = document.createElement("a");
link.href = tempUrl;
link.download = "petnames";
document.body.appendChild(link);
link.click();
document.body.removeChild(link);
URL.revokeObjectURL(tempUrl);
});

// UI state management
let currentPage = 1;
let hideNamesMode = false;
let filteredData = petDatabase;

const searchInput = document.getElementById("search-input");
const typeSelect = document.getElementById("type-select");
const toggleViewBtn = document.getElementById("toggle-view-btn");
const listGrid = document.getElementById("list-grid");
const countDisplay = document.getElementById("count-display");
const searchTimeDisplay = document.getElementById("search-time-display");
const pageDisplay = document.getElementById("page-display");
const prevPageBtn = document.getElementById("prev-page-btn");
const nextPageBtn = document.getElementById("next-page-btn");

// Fast search and filter (completes in ~1-3 ms, well under 500 ms)
function runSearchAndFilter() {
const startTime = performance.now();
const query = searchInput.value.trim().toLowerCase();
const selectedType = typeSelect.value;

const results = [];
for (let i = 0; i < petDatabase.length; i++) {
const item = petDatabase[i];
if (selectedType !== "all" && item.type !== selectedType) continue;
if (query !== "" && !item.searchIndex.includes(query)) continue;
results.push(item);
}

filteredData = results;
currentPage = 1;
renderGrid();

const endTime = performance.now();
const elapsedMs = (endTime - startTime).toFixed(2);
searchTimeDisplay.textContent = Search speed: ${elapsedMs} ms (limit < 500 ms);
}

function renderGrid() {
const totalPages = Math.max(1, Math.ceil(filteredData.length / itemsPerPage));
if (currentPage > totalPages) currentPage = totalPages;

const startIdx = (currentPage - 1) * itemsPerPage;
const pageItems = filteredData.slice(startIdx, startIdx + itemsPerPage);

countDisplay.textContent = Showing ${pageItems.length} of ${filteredData.length.toLocaleString()} entries;
pageDisplay.textContent = Page ${currentPage} of ${totalPages};

prevPageBtn.disabled = currentPage === 1;
nextPageBtn.disabled = currentPage === totalPages;

listGrid.innerHTML = pageItems
.map(
item => `


${item.type}

${hideNamesMode ? "●●●●●●" : item.name}

${item.cipher}
Copy


`
)
.join("");
}

window.copyCipher = function (text, buttonElement) {
navigator.clipboard.writeText(text);
const originalText = buttonElement.textContent;
buttonElement.textContent = "Copied!";
setTimeout(() => (buttonElement.textContent = originalText), 1200);
};

searchInput.addEventListener("input", runSearchAndFilter);
typeSelect.addEventListener("change", runSearchAndFilter);

toggleViewBtn.addEventListener("click", () => {
hideNamesMode = !hideNamesMode;
toggleViewBtn.textContent = hideNamesMode
? "View: Ciphertext Only"
: "View: Name + Ciphertext";
renderGrid();
});

prevPageBtn.addEventListener("click", () => {
if (currentPage > 1) {
currentPage--;
renderGrid();
}
});

nextPageBtn.addEventListener("click", () => {
const totalPages = Math.ceil(filteredData.length / itemsPerPage);
if (currentPage < totalPages) {
currentPage++;
renderGrid();
}
});

// Initial render
runSearchAndFilter();
// Vocabulary lists to generate 1,000 unique, number-free names per animal (3,000 total)
const prefixes = [
"Mochi", "Luna", "Sky", "Momo", "Coco", "Leo", "Barley", "Chestnut", "Choco", "Milk",
"Hana", "Max", "Bella", "Charlie", "Lucy", "Cooper", "Daisy", "Milo", "Lily", "Rocky",
"Bear", "Molly", "Duke", "Sadie", "Tucker", "Maggie", "Oliver", "Sophie", "Jack", "Chloe",
"Toby", "Bailey", "Buster", "Lola", "Jake", "Zoe", "Cody", "Abby", "Shadow", "Ginger",
"Maple", "Autumn", "Willow", "Violet", "Clover", "Sunny", "Cosmos", "Hazel", "Fern", "Moss",
"Star", "Moon", "Sol", "Cloud", "Breeze", "Rain", "Snow", "Rainbow", "Zephyr", "Echo",
"Belle", "Ruby", "Sapphire", "Emerald", "Pearl", "Amber", "Jade", "Coral", "Opal", "Azure",
"Biscuit", "Cookie", "Muffin", "Waffle", "Pudding", "Tart", "Candy", "Caramel", "Mocha", "Latte",
"Chai", "Cocoa", "Vanilla", "Cinnamon", "Mint", "Basil", "Sage", "Thyme", "Rose", "Jasmine",
"Pino", "Noah", "Kai", "Louie", "Jasper", "Alice", "Finn", "Oscar", "Sammy", "Rosie"
];

// Including empty string first ensures 100 x 40 = 4,000 completely unique combinations
const suffixes = [
"", "kins", "bean", "pup", "paw", "tail", "whisker", "fluff", "puff", "dash",
"snug", "hopper", "bouncer", "pip", "squeak", "purr", "bark", "zoom", "spark", "glow",
"heart", "song", "joy", "charm", "spirit", "dream", "wish", "bloom", "leaf", "mist",
"frost", "breeze", "brook", "vale", "ridge", "crest", "gleam", "shimmer", "twinkle", "drift"
];

const animalTypes = ["Cat", "Dog", "Rabbit"];
const countPerAnimal = 1000;
const itemsPerPage = 48;

const seenNames = new Set();
const petDatabase = [];

// Safely encode UTF-8 string to Base64
function encodeString(rawString) {
const bytes = new TextEncoder().encode(rawString);
let binaryString = "";
for (let i = 0; i < bytes.length; i++) {
binaryString += String.fromCharCode(bytes[i]);
}
return btoa(binaryString);
}

// Generate 1,000 unique names for each animal type (Cat, Dog, Rabbit)
let globalIndex = 0;
for (let typeIdx = 0; typeIdx < animalTypes.length; typeIdx++) {
const currentType = animalTypes[typeIdx];
let generatedCount = 0;

while (generatedCount < countPerAnimal) {
const prefixIdx = globalIndex % prefixes.length;
const suffixIdx = Math.floor(globalIndex / prefixes.length) % suffixes.length;
const candidateName = prefixes[prefixIdx] + suffixes[suffixIdx];
globalIndex++;

// Strictly verify no numbers and no duplicate names
if (!/[0-9]/.test(candidateName) && !seenNames.has(candidateName)) {
  seenNames.add(candidateName);
  const rawPayload = `${currentType}:${candidateName}`;
  const encodedPayload = encodeString(rawPayload);

  petDatabase.push({
    type: currentType,
    name: candidateName,
    cipher: encodedPayload,
    searchIndex: `${candidateName.toLowerCase()} ${encodedPayload.toLowerCase()}`
  });

  generatedCount++;
}

}
}

// Download 3,000 lines of Base64 encoded names as a "petnames" file (no extension)
document.getElementById("save-btn").addEventListener("click", () => {
const fileContent = petDatabase.map(item => item.cipher).join("\n");
const blob = new Blob([fileContent], { type: "text/plain;charset=utf-8" });
const tempUrl = URL.createObjectURL(blob);
const link = document.createElement("a");
link.href = tempUrl;
link.download = "petnames";
document.body.appendChild(link);
link.click();
document.body.removeChild(link);
URL.revokeObjectURL(tempUrl);
});

// UI state management
let currentPage = 1;
let hideNamesMode = false;
let filteredData = petDatabase;

const searchInput = document.getElementById("search-input");
const typeSelect = document.getElementById("type-select");
const toggleViewBtn = document.getElementById("toggle-view-btn");
const listGrid = document.getElementById("list-grid");
const countDisplay = document.getElementById("count-display");
const searchTimeDisplay = document.getElementById("search-time-display");
const pageDisplay = document.getElementById("page-display");
const prevPageBtn = document.getElementById("prev-page-btn");
const nextPageBtn = document.getElementById("next-page-btn");

// Fast search and filter (completes in ~1-3 ms, well under 500 ms)
function runSearchAndFilter() {
const startTime = performance.now();
const query = searchInput.value.trim().toLowerCase();
const selectedType = typeSelect.value;

const results = [];
for (let i = 0; i < petDatabase.length; i++) {
const item = petDatabase[i];
if (selectedType !== "all" && item.type !== selectedType) continue;
if (query !== "" && !item.searchIndex.includes(query)) continue;
results.push(item);
}

filteredData = results;
currentPage = 1;
renderGrid();

const endTime = performance.now();
const elapsedMs = (endTime - startTime).toFixed(2);
searchTimeDisplay.textContent = Search speed: ${elapsedMs} ms (limit < 500 ms);
}

function renderGrid() {
const totalPages = Math.max(1, Math.ceil(filteredData.length / itemsPerPage));
if (currentPage > totalPages) currentPage = totalPages;

const startIdx = (currentPage - 1) * itemsPerPage;
const pageItems = filteredData.slice(startIdx, startIdx + itemsPerPage);

countDisplay.textContent = Showing ${pageItems.length} of ${filteredData.length.toLocaleString()} entries;
pageDisplay.textContent = Page ${currentPage} of ${totalPages};

prevPageBtn.disabled = currentPage === 1;
nextPageBtn.disabled = currentPage === totalPages;

listGrid.innerHTML = pageItems
.map(
item => `


${item.type}

${hideNamesMode ? "●●●●●●" : item.name}

${item.cipher}
Copy


`
)
.join("");
}

window.copyCipher = function (text, buttonElement) {
navigator.clipboard.writeText(text);
const originalText = buttonElement.textContent;
buttonElement.textContent = "Copied!";
setTimeout(() => (buttonElement.textContent = originalText), 1200);
};

searchInput.addEventListener("input", runSearchAndFilter);
typeSelect.addEventListener("change", runSearchAndFilter);

toggleViewBtn.addEventListener("click", () => {
hideNamesMode = !hideNamesMode;
toggleViewBtn.textContent = hideNamesMode
? "View: Ciphertext Only"
: "View: Name + Ciphertext";
renderGrid();
});

prevPageBtn.addEventListener("click", () => {
if (currentPage > 1) {
currentPage--;
renderGrid();
}
});

nextPageBtn.addEventListener("click", () => {
const totalPages = Math.ceil(filteredData.length / itemsPerPage);
if (currentPage < totalPages) {
currentPage++;
renderGrid();
}
});

// Initial render
runSearchAndFilter();
