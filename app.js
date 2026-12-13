const form = document.querySelector("#grade-form");
const subjectsList = document.querySelector("#subjects-list");
const subjectCount = document.querySelector("#subject-count");
const result = document.querySelector("#result");
const storageStatus = document.querySelector("#storage-status");
const recordsContainer = document.querySelector("#student-records");
const addSubjectButton = document.querySelector("#add-subject");
const minimumSubjects = 9;
const storageKey = "student-gradebook-records";
let subjectRowNumber = 0;
let records = [];
let storageAvailable = true;

function getGrade(score) {
  if (score >= 90) return "A";
  if (score >= 80) return "B";
  if (score >= 70) return "C";
  if (score >= 60) return "D";
  return "F";
}

function formatScore(score) {
  return new Intl.NumberFormat(undefined, { maximumFractionDigits: 2 }).format(score);
}

function showResult(message, isError) {
  result.textContent = message;
  result.classList.toggle("is-error", isError);
  result.hidden = false;
}

function showStorageStatus(message, isError) {
  storageStatus.textContent = message;
  storageStatus.classList.toggle("is-error", isError);
}

function addSubjectRow(subject = {}) {
  subjectRowNumber += 1;
  const row = document.createElement("div");
  row.className = "subject-row";

  const subjectField = document.createElement("div");
  subjectField.className = "field subject-name-field";
  const subjectLabel = document.createElement("label");
  subjectLabel.htmlFor = `subject-name-${subjectRowNumber}`;
  subjectLabel.textContent = "Subject";
  const subjectInput = document.createElement("input");
  subjectInput.id = subjectLabel.htmlFor;
  subjectInput.className = "subject-name";
  subjectInput.type = "text";
  subjectInput.placeholder = "e.g. Mathematics";
  subjectInput.value = subject.name || "";
  subjectInput.required = true;
  subjectField.append(subjectLabel, subjectInput);

  const scoreField = document.createElement("div");
  scoreField.className = "field subject-score-field";
  const scoreLabel = document.createElement("label");
  scoreLabel.htmlFor = `subject-score-${subjectRowNumber}`;
  scoreLabel.textContent = "Score";
  const scoreInput = document.createElement("input");
  scoreInput.id = scoreLabel.htmlFor;
  scoreInput.className = "subject-score";
  scoreInput.type = "number";
  scoreInput.min = "0";
  scoreInput.max = "100";
  scoreInput.step = "any";
  scoreInput.inputMode = "decimal";
  scoreInput.placeholder = "0–100";
  scoreInput.value = subject.score === undefined ? "" : subject.score;
  scoreInput.required = true;
  scoreField.append(scoreLabel, scoreInput);

  const removeButton = document.createElement("button");
  removeButton.className = "remove-subject";
  removeButton.type = "button";
  removeButton.textContent = "Remove";
  removeButton.setAttribute("aria-label", `Remove subject ${subjectRowNumber}`);
  removeButton.addEventListener("click", () => {
    if (subjectsList.children.length <= minimumSubjects) {
      showResult("At least 9 subjects are required.", true);
      return;
    }
    row.remove();
    updateSubjectCount();
  });

  row.append(subjectField, scoreField, removeButton);
  subjectsList.append(row);
  updateSubjectCount();
}

function updateSubjectCount() {
  const count = subjectsList.children.length;
  subjectCount.textContent = `${count} subject${count === 1 ? "" : "s"}${count < minimumSubjects ? ` · ${minimumSubjects - count} more required` : ""}`;
}

function appendTextElement(parent, tagName, className, text) {
  const element = document.createElement(tagName);
  if (className) element.className = className;
  element.textContent = text;
  parent.append(element);
  return element;
}

function renderRecords() {
  recordsContainer.replaceChildren();

  if (records.length === 0) {
    appendTextElement(recordsContainer, "p", "empty-state", "No students saved yet. Add a student's details and scores above.");
    return;
  }

  records.forEach((record) => {
    const article = document.createElement("article");
    article.className = "student-record";

    const details = document.createElement("details");
    const summary = document.createElement("summary");
    const summaryMain = document.createElement("span");
    summaryMain.className = "record-summary-main";
    appendTextElement(summaryMain, "strong", "record-name", record.name);
    appendTextElement(summaryMain, "span", "record-subtitle", `${record.studentClass} · ${record.matricNumber}`);
    summary.append(summaryMain);

    const summaryGrade = document.createElement("span");
    summaryGrade.className = `grade grade-${record.overallGrade.toLowerCase()}`;
    summaryGrade.textContent = record.overallGrade;
    summary.append(summaryGrade);
    details.append(summary);

    const recordBody = document.createElement("div");
    recordBody.className = "record-body";
    appendTextElement(
      recordBody,
      "p",
      "record-overview",
      `Age ${record.age} · Average ${formatScore(record.average)}% · Overall grade ${record.overallGrade}`,
    );

    const subjectTable = document.createElement("table");
    subjectTable.className = "record-subjects";
    const caption = document.createElement("caption");
    caption.className = "visually-hidden";
    caption.textContent = `Subject scores for ${record.name}`;
    subjectTable.append(caption);
    const tableHead = document.createElement("thead");
    const headerRow = document.createElement("tr");
    ["Subject", "Score", "Grade"].forEach((heading) => appendTextElement(headerRow, "th", "", heading));
    tableHead.append(headerRow);
    subjectTable.append(tableHead);
    const tableBody = document.createElement("tbody");

    record.subjects.forEach((subject) => {
      const row = document.createElement("tr");
      appendTextElement(row, "td", "", subject.name);
      appendTextElement(row, "td", "", `${formatScore(subject.score)}%`);
      appendTextElement(row, "td", "", subject.grade);
      tableBody.append(row);
    });

    subjectTable.append(tableBody);
    recordBody.append(subjectTable);
    details.append(recordBody);
    article.append(details);

    const deleteButton = document.createElement("button");
    deleteButton.className = "delete-record";
    deleteButton.type = "button";
    deleteButton.textContent = "Delete record";
    deleteButton.addEventListener("click", () => deleteRecord(record.id, record.name));
    article.append(deleteButton);
    recordsContainer.append(article);
  });
}

function loadRecords() {
  const savedRecords = window.localStorage.getItem(storageKey);
  if (savedRecords === null) return [];

  const parsedRecords = JSON.parse(savedRecords);
  if (!Array.isArray(parsedRecords)) {
    throw new Error("Saved student data has an unexpected format.");
  }
  return parsedRecords;
}

function persistRecords(nextRecords) {
  window.localStorage.setItem(storageKey, JSON.stringify(nextRecords));
}

function deleteRecord(recordId, studentName) {
  if (!window.confirm(`Delete the saved record for ${studentName}?`)) return;

  const nextRecords = records.filter((record) => record.id !== recordId);
  try {
    persistRecords(nextRecords);
  } catch {
    showStorageStatus("Could not delete the record. Browser storage may be unavailable or full.", true);
    return;
  }

  records = nextRecords;
  renderRecords();
  showStorageStatus("Student record deleted.", false);
}

function clearForm() {
  form.querySelectorAll("input").forEach((input) => {
    input.value = "";
    input.removeAttribute("aria-invalid");
  });
  subjectsList.replaceChildren();
  subjectRowNumber = 0;
  for (let index = 0; index < minimumSubjects; index += 1) {
    addSubjectRow();
  }
  result.hidden = true;
  result.textContent = "";
  result.classList.remove("is-error");
  storageStatus.textContent = "";
  storageStatus.classList.remove("is-error");
}

function collectStudent() {
  const nameInput = document.querySelector("#student-name");
  const ageInput = document.querySelector("#student-age");
  const classInput = document.querySelector("#student-class");
  const matricInput = document.querySelector("#matric-number");
  const student = {
    name: nameInput.value.trim(),
    age: Number(ageInput.value),
    studentClass: classInput.value.trim(),
    matricNumber: matricInput.value.trim(),
  };

  const requiredTextFields = [nameInput, classInput, matricInput];
  const missingTextField = requiredTextFields.find((input) => !input.value.trim());
  if (missingTextField) {
    showResult("Please enter the student's name, class, and matric number.", true);
    missingTextField.focus();
    return null;
  }

  if (ageInput.value.trim() === "" || !Number.isInteger(student.age) || student.age < 1 || student.age > 120) {
    showResult("Enter a valid age as a whole number from 1 to 120.", true);
    ageInput.focus();
    return null;
  }

  const rows = [...subjectsList.querySelectorAll(".subject-row")];
  if (rows.length < minimumSubjects) {
    showResult("Add at least 9 subjects before saving this student.", true);
    addSubjectButton.focus();
    return null;
  }

  const subjects = [];
  for (const [index, row] of rows.entries()) {
    const subjectName = row.querySelector(".subject-name");
    const subjectScore = row.querySelector(".subject-score");
    const name = subjectName.value.trim();
    const rawScore = subjectScore.value.trim();
    const score = Number(rawScore);

    if (!name) {
      showResult(`Enter a name for subject ${index + 1}.`, true);
      subjectName.focus();
      return null;
    }

    if (rawScore === "" || !Number.isFinite(score) || score < 0 || score > 100) {
      showResult(`Enter a valid score from 0 to 100 for ${name}.`, true);
      subjectScore.focus();
      return null;
    }

    subjects.push({ name, score, grade: getGrade(score) });
  }

  const average = subjects.reduce((total, subject) => total + subject.score, 0) / subjects.length;
  return {
    id: `${Date.now()}-${Math.random().toString(36).slice(2)}`,
    ...student,
    subjects,
    average,
    overallGrade: getGrade(average),
    savedAt: new Date().toISOString(),
  };
}

addSubjectButton.addEventListener("click", () => addSubjectRow());

form.addEventListener("submit", (event) => {
  event.preventDefault();
  const student = collectStudent();
  if (!student) return;

  if (!storageAvailable) {
    showResult("Student details and scores are valid, but saved records could not be loaded. Nothing was overwritten.", true);
    return;
  }

  const nextRecords = [student, ...records];
  try {
    persistRecords(nextRecords);
  } catch {
    showResult("The grade was calculated, but the record could not be saved. Browser storage may be unavailable or full.", true);
    return;
  }

  records = nextRecords;
  renderRecords();
  showResult(
    `${student.name}: average ${formatScore(student.average)}% — overall grade ${student.overallGrade}. Student record saved.`,
    false,
  );
  showStorageStatus("Saved on this device in this browser.", false);
});

form.addEventListener("reset", (event) => {
  event.preventDefault();
  clearForm();
});

try {
  records = loadRecords();
  renderRecords();
} catch {
  storageAvailable = false;
  showStorageStatus("Could not read saved student records. Existing browser data was left untouched.", true);
  appendTextElement(recordsContainer, "p", "empty-state", "Saved records are unavailable.");
}

for (let index = 0; index < minimumSubjects; index += 1) {
  addSubjectRow();
}
