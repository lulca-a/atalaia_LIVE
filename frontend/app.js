const monthNames = [
  "Janeiro",
  "Fevereiro",
  "Março",
  "Abril",
  "Maio",
  "Junho",
  "Julho",
  "Agosto",
  "Setembro",
  "Outubro",
  "Novembro",
  "Dezembro",
];
const weekdays = ["dom", "seg", "ter", "qua", "qui", "sex", "sáb"];
const yearSelect = document.querySelector("#year-select");
const monthSelect = document.querySelector("#month-select");
const radarSearch = document.querySelector("#radar-search");
const radarOptions = document.querySelector("#radar-options");
const slide = document.querySelector("#slide");
const statusMessage = document.querySelector("#status");
const radarName = document.querySelector("#radar-name");
const monthLabel = document.querySelector("#month-label");
const daysList = document.querySelector("#days");
const slideCount = document.querySelector("#slide-count");
const previousButton = document.querySelector("#previous");
const nextButton = document.querySelector("#next");
const downloadReportButton = document.querySelector("#download-report");
const LONG_GAP_MINUTES = 60;

let availableMonths = [];
let radars = [];
let activeRadar = 0;

function monthLabelFor(month) {
  const [year, monthNumber] = month.split("-").map(Number);
  return `${monthNames[monthNumber - 1]} ${year}`;
}

function setStatus(message, isError = false) {
  statusMessage.textContent = message;
  statusMessage.classList.toggle("error", isError);
  statusMessage.hidden = false;
  slide.hidden = true;
}

async function getJson(url) {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Falha ao carregar os dados (${response.status}).`);
  }
  return response.json();
}

function updateMonthOptions(selectedMonth) {
  monthSelect.replaceChildren(
    ...monthNames.map((name, index) => {
      const month = `${yearSelect.value}-${String(index + 1).padStart(2, "0")}`;
      const option = document.createElement("option");
      option.value = month;
      option.textContent = name;
      return option;
    }),
  );
  const mostRecentAvailableMonth = availableMonths
    .filter((month) => month.slice(0, 4) === yearSelect.value)
    .at(-1);
  monthSelect.value =
    selectedMonth ?? mostRecentAvailableMonth ?? `${yearSelect.value}-01`;
}

function timeOfDayMinutes(timestamp) {
  const [hours, minutes, seconds] = timestamp.slice(11).split(":").map(Number);
  return hours * 60 + minutes + seconds / 60;
}

function appendSegment(track, className, start, end, title, minimumWidth = 0.2) {
  const segment = document.createElement("span");
  segment.className = className;
  segment.style.left = `${(start / 1440) * 100}%`;
  segment.style.width = `${Math.max(((end - start) / 1440) * 100, minimumWidth)}%`;
  segment.title = title;
  segment.setAttribute("aria-label", title);
  track.append(segment);
}

function appendGap(track, day, start, end) {
  const duration = end - start;
  if (duration <= 0) return;

  const longGap = duration > LONG_GAP_MINUTES;
  const hours = Math.floor(duration / 60);
  const minutes = Math.round(duration % 60);
  const length = hours ? `${hours}h${minutes ? ` ${minutes}min` : ""}` : `${minutes}min`;
  appendSegment(
    track,
    `gap-segment ${longGap ? "long-gap" : "short-gap"}`,
    start,
    end,
    `Dia ${day}: sem registro por ${length}`,
  );
}

function dailySegments(intervals) {
  let cursor = 0;
  const segments = [];
  const sortedIntervals = [...(intervals ?? [])].sort((first, second) =>
    first.inicio.localeCompare(second.inicio),
  );

  for (const interval of sortedIntervals) {
    const start = Math.max(0, Math.min(1440, timeOfDayMinutes(interval.inicio)));
    const end = Math.max(start, Math.min(1440, timeOfDayMinutes(interval.fim)));
    if (start > cursor) segments.push({ type: "gap", start: cursor, end: start });
    const availableStart = Math.max(start, cursor);
    segments.push({
      type: "available",
      start: availableStart,
      end,
      interval,
    });
    cursor = Math.max(cursor, end);
  }

  if (cursor < 1440) segments.push({ type: "gap", start: cursor, end: 1440 });
  return segments;
}

function setTrackSegments(track, intervals, day) {
  for (const segment of dailySegments(intervals)) {
    if (segment.type === "gap") {
      appendGap(track, day, segment.start, segment.end);
      continue;
    }

    appendSegment(
      track,
      "availability-segment",
      segment.start,
      segment.end,
      `Dia ${day}: disponível das ${segment.interval.inicio.slice(11)} às ${segment.interval.fim.slice(11)}`,
    );
  }
}

function renderDays(month, data) {
  const [year, monthNumber] = month.split("-").map(Number);
  const numberOfDays = new Date(year, monthNumber, 0).getDate();
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const fragment = document.createDocumentFragment();

  for (let day = 1; day <= numberOfDays; day += 1) {
    const date = new Date(year, monthNumber - 1, day);
    const isFuture = date > today;
    const dayNumber = String(day).padStart(2, "0");
    const item = document.createElement("li");
    item.className = "day-row";
    item.setAttribute("aria-label", `${dayNumber} de ${monthNames[monthNumber - 1]}`);

    const label = document.createElement("span");
    label.className = "day-label";
    label.innerHTML = `<span>${dayNumber}</span><span class="day-weekday">${weekdays[date.getDay()]}</span>`;

    const track = document.createElement("div");
    track.className = `timeline-track${isFuture ? " future" : ""}`;
    track.setAttribute("role", "img");
    track.setAttribute(
      "aria-label",
      isFuture
        ? `${dayNumber}: dia futuro, sem dados de disponibilidade`
        : `${dayNumber}: disponibilidade ao longo do dia`,
    );
    if (!isFuture) setTrackSegments(track, data[dayNumber], dayNumber);
    item.append(label, track);
    fragment.append(item);
  }

  daysList.replaceChildren(fragment);
}

function formatTime(minutes) {
  const roundedMinutes = Math.round(minutes);
  const hours = Math.floor(roundedMinutes / 60);
  const remainingMinutes = roundedMinutes % 60;
  return `${String(hours).padStart(2, "0")}:${String(remainingMinutes).padStart(2, "0")}`;
}

function createTextReport() {
  const month = monthSelect.value;
  const [year, monthNumber] = month.split("-").map(Number);
  const numberOfDays = new Date(year, monthNumber, 0).getDate();
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const lines = [
    `Relatório de indisponibilidades — ${monthLabelFor(month)}`,
    `Regra: pausas acima de ${LONG_GAP_MINUTES} minutos`,
    "",
  ];

  for (const [name, data] of radars) {
    lines.push(`Radar - ${name}`, "Indisponível:");
    let hasUnavailablePeriod = false;

    for (let day = 1; day <= numberOfDays; day += 1) {
      const date = new Date(year, monthNumber - 1, day);
      if (date > today) continue;

      const dayNumber = String(day).padStart(2, "0");
      for (const segment of dailySegments(data[dayNumber])) {
        if (
          segment.type !== "gap" ||
          segment.end - segment.start <= LONG_GAP_MINUTES
        ) {
          continue;
        }

        lines.push(
          `Dia ${dayNumber} das ${formatTime(segment.start)} às ${formatTime(segment.end)}`,
        );
        hasUnavailablePeriod = true;
      }
    }

    if (!hasUnavailablePeriod) {
      lines.push("Nenhum período indisponível acima de 1 hora.");
    }
    lines.push("");
  }

  return lines.join("\n");
}

function downloadTextReport() {
  const report = createTextReport();
  const blob = new Blob([`\uFEFF${report}`], { type: "text/plain;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `relatorio-indisponibilidades-${monthSelect.value}.txt`;
  document.body.append(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function renderSlide() {
  const [name, data] = radars[activeRadar];
  radarName.textContent = name;
  radarSearch.value = name;
  monthLabel.textContent = monthLabelFor(monthSelect.value);
  slideCount.textContent = `${String(activeRadar + 1).padStart(2, "0")} / ${String(radars.length).padStart(2, "0")}`;
  previousButton.disabled = activeRadar === 0;
  nextButton.disabled = activeRadar === radars.length - 1;
  renderDays(monthSelect.value, data);
  statusMessage.hidden = true;
  slide.hidden = false;
  slide.classList.remove("slide");
  void slide.offsetWidth;
  slide.classList.add("slide");
}

async function loadSelectedMonth() {
  const month = monthSelect.value;
  if (!availableMonths.includes(month)) {
    radars = [];
    activeRadar = 0;
    radarSearch.value = "";
    radarOptions.replaceChildren();
    setStatus(`Nenhum dado disponível para ${monthLabelFor(month)}.`);
    return;
  }

  setStatus("Carregando disponibilidades...");
  try {
    const monthlyFile = await getJson(`./banco/${encodeURIComponent(month)}.json`);
    const data = monthlyFile[month];
    radars = Object.entries(data).sort(([first], [second]) =>
      first.localeCompare(second, "pt-BR"),
    );
    if (radars.length === 0) {
      setStatus("Nenhum radar encontrado para este mês.");
      return;
    }
    activeRadar = 0;
    radarOptions.replaceChildren(
      ...radars.map(([name]) => {
        const option = document.createElement("option");
        option.value = name;
        return option;
      }),
    );
    renderSlide();
  } catch (error) {
    console.error(error);
    setStatus("Não foi possível carregar as disponibilidades. Tente novamente.", true);
  }
}

function moveSlide(direction) {
  activeRadar = Math.max(0, Math.min(radars.length - 1, activeRadar + direction));
  renderSlide();
}

async function initialize() {
  try {
    const data = await getJson("./banco/index.json");
    availableMonths = data.months;
    if (availableMonths.length === 0) {
      setStatus("Nenhum arquivo mensal foi encontrado.");
      return;
    }

    const firstYear = Number(availableMonths[0].slice(0, 4));
    const lastAvailableYear = Number(
      availableMonths[availableMonths.length - 1].slice(0, 4),
    );
    const lastYear = Math.max(2030, lastAvailableYear);
    const years = Array.from(
      { length: lastYear - firstYear + 1 },
      (_, index) => String(firstYear + index),
    );
    yearSelect.replaceChildren(
      ...years.map((year) => {
        const option = document.createElement("option");
        option.value = year;
        option.textContent = year;
        return option;
      }),
    );
    const mostRecentMonth = availableMonths[availableMonths.length - 1];
    yearSelect.value = mostRecentMonth.slice(0, 4);
    updateMonthOptions(mostRecentMonth);
    yearSelect.disabled = false;
    monthSelect.disabled = false;
    await loadSelectedMonth();
  } catch (error) {
    console.error(error);
    setStatus("Não foi possível carregar os meses disponíveis.", true);
  }
}

yearSelect.addEventListener("change", () => {
  updateMonthOptions();
  loadSelectedMonth();
});
monthSelect.addEventListener("change", loadSelectedMonth);
previousButton.addEventListener("click", () => moveSlide(-1));
nextButton.addEventListener("click", () => moveSlide(1));
downloadReportButton.addEventListener("click", downloadTextReport);
radarSearch.addEventListener("input", () => {
  const search = radarSearch.value.trim().toLocaleLowerCase("pt-BR");
  const match = radars.findIndex(
    ([name]) => name.toLocaleLowerCase("pt-BR") === search,
  );
  if (match !== -1) {
    activeRadar = match;
    renderSlide();
  }
});
radarSearch.addEventListener("change", () => {
  if (!radars.some(([name]) => name === radarSearch.value)) {
    radarSearch.value = radars[activeRadar]?.[0] ?? "";
  }
});

document.addEventListener("keydown", (event) => {
  if (event.target instanceof HTMLSelectElement || event.target === radarSearch) return;
  if (event.key === "ArrowLeft") moveSlide(-1);
  if (event.key === "ArrowRight") moveSlide(1);
});

initialize();
