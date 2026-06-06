// ─────────────────────────────────────────────────────────
//  EduTrack — Student Record Management System (CRUD App)
//  All data stored in localStorage — no backend needed
// ─────────────────────────────────────────────────────────

// ── State ─────────────────────────────────────────────────
let students   = JSON.parse(localStorage.getItem("edutrack_students") || "[]");
let editingId  = null;
let deleteId   = null;
let searchTerm = "";
let filterCourse = "";
let filterGrade  = "";
let sortBy       = "newest";

// ── Avatar colors ─────────────────────────────────────────
const COLORS = ["#6366f1","#8b5cf6","#ec4899","#f59e0b","#10b981","#3b82f6","#ef4444","#14b8a6"];
function getColor(name) { return COLORS[name.charCodeAt(0) % COLORS.length]; }
function getInitials(name) {
  return name.split(" ").slice(0,2).map(w => w[0]).join("").toUpperCase();
}

// ── Save ──────────────────────────────────────────────────
function save() { localStorage.setItem("edutrack_students", JSON.stringify(students)); }

// ── Toast ─────────────────────────────────────────────────
let toastTimer;
function showToast(msg) {
  const t = document.getElementById("toast");
  t.textContent = msg;
  t.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove("show"), 2600);
}

// ── Stats ─────────────────────────────────────────────────
function updateStats() {
  const total    = students.length;
  const passing  = students.filter(s => ["A","B","C"].includes(s.grade)).length;
  const courses  = [...new Set(students.map(s => s.course))].length;

  // Most common grade
  const gradeCounts = {};
  students.forEach(s => { gradeCounts[s.grade] = (gradeCounts[s.grade]||0)+1; });
  const topGrade = Object.entries(gradeCounts).sort((a,b)=>b[1]-a[1])[0]?.[0] || "—";

  document.getElementById("statTotal").textContent   = total;
  document.getElementById("statPassing").textContent = passing;
  document.getElementById("statAvgGrade").textContent= topGrade;
  document.getElementById("statCourses").textContent = courses;

  // Update course filter options
  const cf = document.getElementById("filterCourse");
  const currentVal = cf.value;
  cf.innerHTML = `<option value="">All Courses</option>` +
    [...new Set(students.map(s => s.course))].sort()
      .map(c => `<option value="${c}" ${c===currentVal?"selected":""}>${c}</option>`).join("");
}

// ── Render Table ──────────────────────────────────────────
function renderTable() {
  let list = [...students];

  // Filter
  if (searchTerm) {
    const q = searchTerm.toLowerCase();
    list = list.filter(s =>
      s.name.toLowerCase().includes(q) ||
      s.email?.toLowerCase().includes(q) ||
      s.course.toLowerCase().includes(q)
    );
  }
  if (filterCourse) list = list.filter(s => s.course === filterCourse);
  if (filterGrade)  list = list.filter(s => s.grade === filterGrade);

  // Sort
  if (sortBy === "newest")  list.sort((a,b) => b.id - a.id);
  if (sortBy === "oldest")  list.sort((a,b) => a.id - b.id);
  if (sortBy === "name")    list.sort((a,b) => a.name.localeCompare(b.name));
  if (sortBy === "grade")   list.sort((a,b) => a.grade.localeCompare(b.grade));

  const tbody = document.getElementById("tableBody");
  const empty = document.getElementById("emptyState");
  const table = document.getElementById("studentTable");

  if (!list.length) {
    tbody.innerHTML = "";
    table.style.display = "none";
    empty.style.display = "block";
    document.getElementById("resultsInfo").textContent = students.length
      ? `No results for current filters`
      : "No students yet — add one!";
    return;
  }

  table.style.display = "";
  empty.style.display = "none";
  document.getElementById("resultsInfo").textContent =
    `Showing ${list.length} of ${students.length} student${students.length!==1?"s":""}`;

  tbody.innerHTML = list.map((s, i) => `
    <tr style="animation-delay:${i*0.03}s">
      <td class="td-num">${i+1}</td>
      <td>
        <div class="student-name-cell">
          <div class="avatar" style="background:${getColor(s.name)}">${getInitials(s.name)}</div>
          <div>
            <div class="student-name">${s.name}</div>
            ${s.phone ? `<div class="student-phone">${s.phone}</div>` : ""}
          </div>
        </div>
      </td>
      <td>${s.age}</td>
      <td>${s.course}</td>
      <td><span class="grade-badge grade-${s.grade}">${s.grade}</span></td>
      <td>${s.email ? `<a href="mailto:${s.email}" class="email-link">${s.email}</a>` : "—"}</td>
      <td class="td-date">${s.date}</td>
      <td>
        <div class="action-btns">
          <button class="btn-edit-row" onclick="openEdit('${s.id}')">✏ Edit</button>
          <button class="btn-del-row"  onclick="openDelete('${s.id}')">🗑 Delete</button>
        </div>
      </td>
    </tr>
  `).join("");
}

// ── Refresh ───────────────────────────────────────────────
function refresh() { updateStats(); renderTable(); }

// ── Modal helpers ─────────────────────────────────────────
function openModal(title = "Add New Student") {
  document.getElementById("modalTitle").textContent = title;
  document.getElementById("overlay").classList.add("open");
  document.body.style.overflow = "hidden";
  document.getElementById("fName").focus();
}

function closeModal() {
  document.getElementById("overlay").classList.remove("open");
  document.body.style.overflow = "";
  resetForm();
  editingId = null;
}

function resetForm() {
  ["fName","fAge","fCourse","fEmail","fPhone","fNotes"].forEach(id => {
    document.getElementById(id).value = "";
  });
  document.getElementById("fGrade").value = "";
  ["errName","errAge","errCourse","errGrade","errEmail"].forEach(id => {
    document.getElementById(id).textContent = "";
  });
}

// ── Validate ──────────────────────────────────────────────
function validate() {
  let ok = true;
  const name   = document.getElementById("fName").value.trim();
  const age    = document.getElementById("fAge").value;
  const course = document.getElementById("fCourse").value.trim();
  const grade  = document.getElementById("fGrade").value;
  const email  = document.getElementById("fEmail").value.trim();

  document.getElementById("errName").textContent  = !name ? "Name is required." : "";
  document.getElementById("errAge").textContent   = !age || age<5||age>100 ? "Enter valid age (5–100)." : "";
  document.getElementById("errCourse").textContent= !course ? "Course is required." : "";
  document.getElementById("errGrade").textContent = !grade ? "Select a grade." : "";
  document.getElementById("errEmail").textContent = email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ? "Invalid email." : "";

  if (!name || !age || age<5 || age>100 || !course || !grade) ok = false;
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) ok = false;
  return ok;
}

// ── Add / Edit student ────────────────────────────────────
document.getElementById("saveBtn").addEventListener("click", () => {
  if (!validate()) return;

  const student = {
    id:     editingId || Date.now().toString(),
    name:   document.getElementById("fName").value.trim(),
    age:    parseInt(document.getElementById("fAge").value),
    course: document.getElementById("fCourse").value.trim(),
    grade:  document.getElementById("fGrade").value,
    email:  document.getElementById("fEmail").value.trim(),
    phone:  document.getElementById("fPhone").value.trim(),
    notes:  document.getElementById("fNotes").value.trim(),
    date:   new Date().toLocaleDateString("en-US",{year:"numeric",month:"short",day:"numeric"}),
  };

  if (editingId) {
    const idx = students.findIndex(s => s.id === editingId);
    if (idx > -1) { students[idx] = { ...students[idx], ...student }; }
    showToast("✅ Student updated!");
  } else {
    students.unshift(student);
    showToast("✅ Student added!");
  }

  save(); refresh(); closeModal();
});

// ── Open edit ─────────────────────────────────────────────
function openEdit(id) {
  const s = students.find(s => s.id === id);
  if (!s) return;
  editingId = id;
  document.getElementById("fName").value   = s.name;
  document.getElementById("fAge").value    = s.age;
  document.getElementById("fCourse").value = s.course;
  document.getElementById("fGrade").value  = s.grade;
  document.getElementById("fEmail").value  = s.email || "";
  document.getElementById("fPhone").value  = s.phone || "";
  document.getElementById("fNotes").value  = s.notes || "";
  openModal("Edit Student");
}

// ── Delete confirm ────────────────────────────────────────
function openDelete(id) {
  const s = students.find(s => s.id === id);
  if (!s) return;
  deleteId = id;
  document.getElementById("deleteStudentName").textContent = s.name;
  document.getElementById("deleteOverlay").classList.add("open");
  document.body.style.overflow = "hidden";
}

document.getElementById("confirmDelete").addEventListener("click", () => {
  students = students.filter(s => s.id !== deleteId);
  save(); refresh();
  document.getElementById("deleteOverlay").classList.remove("open");
  document.body.style.overflow = "";
  showToast("🗑 Student deleted.");
  deleteId = null;
});

// ── Clear all ─────────────────────────────────────────────
document.getElementById("clearAllBtn").addEventListener("click", () => {
  if (!students.length) return;
  if (confirm(`Delete ALL ${students.length} students? This cannot be undone.`)) {
    students = []; save(); refresh();
    showToast("🗑 All records cleared.");
  }
});

// ── Export CSV ────────────────────────────────────────────
document.getElementById("exportBtn").addEventListener("click", () => {
  if (!students.length) { showToast("No students to export."); return; }
  const headers = ["Name","Age","Course","Grade","Email","Phone","Date Enrolled","Notes"];
  const rows    = students.map(s => [
    s.name, s.age, s.course, s.grade,
    s.email||"", s.phone||"", s.date, s.notes||""
  ].map(v => `"${v}"`).join(","));
  const csv  = [headers.join(","), ...rows].join("\n");
  const blob = new Blob([csv], { type: "text/csv" });
  const url  = URL.createObjectURL(blob);
  const a    = document.createElement("a");
  a.href = url; a.download = "students.csv"; a.click();
  URL.revokeObjectURL(url);
  showToast("⬇ CSV exported!");
});

// ── Search & Filters ──────────────────────────────────────
document.getElementById("searchInput").addEventListener("input", function() {
  searchTerm = this.value.trim();
  document.getElementById("clearSearch").classList.toggle("visible", !!searchTerm);
  renderTable();
});
document.getElementById("clearSearch").addEventListener("click", () => {
  document.getElementById("searchInput").value = "";
  searchTerm = "";
  document.getElementById("clearSearch").classList.remove("visible");
  renderTable();
});
document.getElementById("filterCourse").addEventListener("change", function() {
  filterCourse = this.value; renderTable();
});
document.getElementById("filterGrade").addEventListener("change", function() {
  filterGrade = this.value; renderTable();
});
document.getElementById("sortBy").addEventListener("change", function() {
  sortBy = this.value; renderTable();
});

// ── Modal close events ────────────────────────────────────
document.getElementById("openAddModal").addEventListener("click", () => {
  editingId = null; resetForm(); openModal("Add New Student");
});
document.getElementById("closeModal").addEventListener("click", closeModal);
document.getElementById("cancelModal").addEventListener("click", closeModal);
document.getElementById("overlay").addEventListener("click", e => {
  if (e.target === document.getElementById("overlay")) closeModal();
});
document.getElementById("closeDeleteModal").addEventListener("click", () => {
  document.getElementById("deleteOverlay").classList.remove("open");
  document.body.style.overflow = "";
});
document.getElementById("cancelDelete").addEventListener("click", () => {
  document.getElementById("deleteOverlay").classList.remove("open");
  document.body.style.overflow = "";
});
document.getElementById("deleteOverlay").addEventListener("click", e => {
  if (e.target === document.getElementById("deleteOverlay")) {
    document.getElementById("deleteOverlay").classList.remove("open");
    document.body.style.overflow = "";
  }
});
document.addEventListener("keydown", e => {
  if (e.key === "Escape") {
    closeModal();
    document.getElementById("deleteOverlay").classList.remove("open");
    document.body.style.overflow = "";
  }
});

// ── Seed sample data if empty ─────────────────────────────
function seedData() {
  if (students.length) return;
  const samples = [
    { name:"Sujal Mandal",   age:20, course:"Information Technology", grade:"A", email:"sujal@email.com",   phone:"+977 9817363902" },
    { name:"Priya Sharma",   age:21, course:"Computer Science",        grade:"B", email:"priya@email.com",   phone:"+977 9800000001" },
    { name:"Rahul Thapa",    age:22, course:"Business Administration",  grade:"C", email:"rahul@email.com",   phone:"+977 9800000002" },
    { name:"Anita Rai",      age:19, course:"Data Science",            grade:"A", email:"anita@email.com",   phone:"+977 9800000003" },
    { name:"Bikash Gurung",  age:23, course:"Web Development",         grade:"B", email:"bikash@email.com",  phone:"+977 9800000004" },
    { name:"Sita Karki",     age:20, course:"Cybersecurity",           grade:"A", email:"sita@email.com",    phone:"+977 9800000005" },
    { name:"Dipesh Lama",    age:24, course:"Information Technology",  grade:"D", email:"dipesh@email.com",  phone:"+977 9800000006" },
    { name:"Manisha Poudel", age:21, course:"Computer Science",        grade:"B", email:"manisha@email.com", phone:"+977 9800000007" },
  ];
  const now = new Date().toLocaleDateString("en-US",{year:"numeric",month:"short",day:"numeric"});
  students = samples.map((s,i) => ({ ...s, id: (Date.now()-i*1000).toString(), date: now, notes:"", phone: s.phone }));
  save();
}

// ── Init ──────────────────────────────────────────────────
seedData();
refresh();
