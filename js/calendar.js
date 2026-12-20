
// ======================================
// BLEU4 2027 - CALENDRIER
// Une couleur différente par mission
// Dates Firebase : AAAA-MM-JJ
// ======================================

import { isoToFr, getTodayIso } from "./dateUtils.js";

const MONTHS = [
    "Janvier", "Février", "Mars", "Avril",
    "Mai", "Juin", "Juillet", "Août",
    "Septembre", "Octobre", "Novembre", "Décembre"
];

// Palette de couleurs contrastées
const COLORS = [
    "#FF3B30", // Rouge
    "#00B8D9", // Cyan
    "#A855F7", // Violet
    "#35C759", // Vert
    "#FF8C00", // Orange
    "#FF4FA3", // Rose
    "#FFFFFF", // Blanc
    "#8B5CF6", // Violet clair
    "#00A6A6", // Turquoise
    "#E6D600", // Jaune
    "#64748B", // Gris bleu
    "#D946EF"  // Magenta
];

let currentDate = new Date();
let currentMonth = currentDate.getMonth();
let currentYear = currentDate.getFullYear();

let missions = [];
let selectedDate = getTodayIso();


// ======================================
// INITIALISATION
// ======================================

export function initCalendar(callback) {

    const previous = document.getElementById("prevMonth");
    const next = document.getElementById("nextMonth");

    previous?.addEventListener("click", () => {

        currentMonth--;

        if (currentMonth < 0) {
            currentMonth = 11;
            currentYear--;
        }

        renderCalendar();
    });

    next?.addEventListener("click", () => {

        currentMonth++;

        if (currentMonth > 11) {
            currentMonth = 0;
            currentYear++;
        }

        renderCalendar();
    });

    renderCalendar();

    if (callback) {
        callback(selectedDate);
    }
}


// ======================================
// DONNEES
// ======================================

export function setCalendarMissions(newMissions) {

    missions = Array.isArray(newMissions)
        ? newMissions
        : [];

    renderCalendar();
}

export function getSelectedDate() {
    return selectedDate;
}


// ======================================
// OUTILS
// ======================================

function getDaysInMonth(year, month) {
    return new Date(year, month + 1, 0).getDate();
}

function getFirstDayOfMonth(year, month) {

    // Lundi = 0, dimanche = 6
    return (new Date(year, month, 1).getDay() + 6) % 7;
}

function isMissionOnDate(mission, dateIso) {

    if (!mission.start) return false;

    const start = mission.start;
    const end = mission.end || mission.start;

    return dateIso >= start && dateIso <= end;
}


// ======================================
// IDENTIFICATION DES MISSIONS
// ======================================

function getMissionKey(mission) {

    // Identifiant Firebase prioritaire
    if (mission.id) {
        return String(mission.id);
    }

    // Solution de secours si aucun ID
    return [
        mission.title || "",
        mission.start || "",
        mission.end || "",
        mission.location || ""
    ].join("|");
}


// ======================================
// ATTRIBUTION DES COULEURS
// ======================================

function getMissionColors() {

    const uniqueKeys = [
        ...new Set(missions.map(getMissionKey))
    ].sort();

    const colorMap = new Map();
    const usedColors = new Set();

    uniqueKeys.forEach(key => {

        // Calcul d'une position de départ
        let hash = 0;

        for (let i = 0; i < key.length; i++) {
            hash = (
                hash * 31 + key.charCodeAt(i)
            ) >>> 0;
        }

        let index = hash % COLORS.length;

        // Évite autant que possible deux missions
        // différentes avec la même couleur.
        let attempts = 0;

        while (
            usedColors.has(index) &&
            attempts < COLORS.length
        ) {
            index = (index + 1) % COLORS.length;
            attempts++;
        }

        colorMap.set(key, COLORS[index]);

        usedColors.add(index);
    });

    return colorMap;
}


// ======================================
// MISSIONS D'UNE DATE
// ======================================

function getMissionsOnDate(dateIso) {

    return missions.filter(mission =>
        isMissionOnDate(mission, dateIso)
    );
}


// ======================================
// AFFICHAGE
// ======================================

export function renderCalendar() {

    const calendar = document.getElementById("calendar");
    const monthTitle = document.getElementById("monthTitle");

    if (!calendar || !monthTitle) return;

    monthTitle.textContent =
        `${MONTHS[currentMonth]} ${currentYear}`;

    calendar.innerHTML = "";

    const firstDay = getFirstDayOfMonth(
        currentYear,
        currentMonth
    );

    const daysInMonth = getDaysInMonth(
        currentYear,
        currentMonth
    );

    const today = getTodayIso();

    // Attribution des couleurs
    const missionColors = getMissionColors();


    // Cases vides avant le premier jour
    for (let i = 0; i < firstDay; i++) {

        const empty = document.createElement("div");

        empty.className = "calendar-day empty";

        calendar.appendChild(empty);
    }


    // Jours du mois
    for (let day = 1; day <= daysInMonth; day++) {

        const dateIso = [
            currentYear,
            String(currentMonth + 1).padStart(2, "0"),
            String(day).padStart(2, "0")
        ].join("-");

        const cell = document.createElement("div");

        cell.className = "calendar-day";

        if (dateIso === today) {
            cell.classList.add("today");
        }

        if (dateIso === selectedDate) {
            cell.classList.add("selected");
        }


        // Numéro du jour
        const dayNumber = document.createElement("span");

        dayNumber.className = "calendar-day-number";
        dayNumber.textContent = day;

        cell.appendChild(dayNumber);


        // Missions prévues ce jour
        const dayMissions = getMissionsOnDate(dateIso);

        if (dayMissions.length > 0) {

            cell.classList.add("has-mission");

            // Conteneur des pastilles
            const dotsContainer = document.createElement("div");

            dotsContainer.className = "mission-dots";

            dayMissions.forEach(mission => {

                const dot = document.createElement("span");

                dot.className = "mission-dot";

                const color = missionColors.get(
                    getMissionKey(mission)
                );

                // Couleur propre à cette mission
                dot.style.backgroundColor = color;

                // Pastille sans chiffre
                dot.textContent = "";

                dot.title = mission.title || "Mission";

                dot.setAttribute(
                    "aria-label",
                    mission.title || "Mission"
                );

                dotsContainer.appendChild(dot);
            });

            cell.appendChild(dotsContainer);
        }


        // Sélection du jour
        cell.addEventListener("click", () => {

            selectedDate = dateIso;

            renderCalendar();

            const title = document.getElementById(
                "selectedDateTitle"
            );

            if (title) {
                title.textContent =
                    `Missions du ${isoToFr(dateIso)}`;
            }

            document.dispatchEvent(
                new CustomEvent("bleu4-date-selected", {
                    detail: { date: dateIso }
                })
            );
        });

        calendar.appendChild(cell);
    }


    // Mise à jour du titre
    const title = document.getElementById("selectedDateTitle");

    if (title && selectedDate) {
        title.textContent =
            `Missions du ${isoToFr(selectedDate)}`;
    }
}


// ======================================
// SELECTION EXTERNE
// ======================================

export function selectCalendarDate(dateIso) {

    if (
        !dateIso ||
        !/^\d{4}-\d{2}-\d{2}$/.test(dateIso)
    ) {
        return;
    }

    selectedDate = dateIso;

    const [year, month] = dateIso.split("-").map(Number);

    currentYear = year;
    currentMonth = month - 1;

    renderCalendar();
}
