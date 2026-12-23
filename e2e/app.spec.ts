import { test, expect, type Page, type APIRequestContext } from "@playwright/test";
import { execFileSync } from "node:child_process";

// פרטי המנהל והמסד מגיעים ממשתני סביבה שה-workflow מגדיר (ערכים אקראיים לכל הרצה)
const ADMIN_USER = process.env.E2E_ADMIN_USER ?? "";
const ADMIN_PASS = process.env.E2E_ADMIN_PASS ?? "";

const TEACHER = { id: "900000001", name: "מורה בדיקה", phone: "000-0000001", password: "Teacher-Pass-1" };
const OTHER_TEACHER = { id: "900000002", name: "מורה אחרת", phone: "000-0000002", password: "Teacher-Pass-2" };
const STUDENT = { id: "800000001", name: "תלמידה בדיקה", phone: "000-0000011", password: "Student-Pass-1" };
const OTHER_STUDENT = { id: "800000002", name: "תלמיד אחר", phone: "000-0000012", password: "Student-Pass-2" };
const COURSE_NAME = "קורס בדיקה";

let courseId = 0;
let otherCourseId = 0;

// הרישום לקורס נעשה ישירות במסד, כי לשרת אין עדיין פעולת רישום
function sql(query: string) {
  const container = process.env.MSSQL_CONTAINER;
  const password = process.env.MSSQL_SA_PASSWORD;
  if (!container || !password) throw new Error("MSSQL_CONTAINER / MSSQL_SA_PASSWORD are not set");
  execFileSync("docker", [
    "exec", container, "/opt/mssql-tools18/bin/sqlcmd", "-C", "-b",
    "-S", "localhost", "-U", "sa", "-P", password, "-d", "MegmmentClassesDB", "-Q", query,
  ], { stdio: "inherit" });
}

async function apiToken(request: APIRequestContext, userName: string, password: string) {
  const res = await request.post("/api/Auth/login", { data: { userName, password } });
  expect(res.status(), `login ${userName}`).toBe(200);
  return (await res.json()).token as string;
}

async function loginUi(page: Page, userName: string, password: string) {
  await page.goto("/login");
  await page.getByPlaceholder("הכנס שם משתמש").fill(userName);
  await page.getByPlaceholder("הכנס סיסמא").fill(password);
  await page.getByRole("button", { name: "התחבר" }).click();
}

async function adminLoginUi(page: Page, userName: string, password: string) {
  await page.goto("/login");
  await page.getByRole("button", { name: "כניסת מנהל" }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByPlaceholder("שם משתמש", { exact: true }).fill(userName);
  await dialog.getByPlaceholder("סיסמא", { exact: true }).fill(password);
  await dialog.getByRole("button", { name: "כניסה כמנהל" }).click();
}

// ממלא טופס תלמיד/מורה בחלון של המנהל. סדר השדות: ת.ז., שם, טלפון, סיסמה
async function fillPersonDialog(page: Page, p: { id: string; name: string; phone: string }, password: string) {
  const inputs = page.getByRole("dialog").locator("input");
  await inputs.nth(0).fill(p.id);
  await inputs.nth(1).fill(p.name);
  await inputs.nth(2).fill(p.phone);
  await inputs.nth(3).fill(password);
}

test.describe.configure({ mode: "serial" });

test.beforeAll(() => {
  expect(ADMIN_USER, "E2E_ADMIN_USER").not.toBe("");
  expect(ADMIN_PASS, "E2E_ADMIN_PASS").not.toBe("");
});

test("old hard-coded ADMIN/admin is rejected", async ({ page }) => {
  await adminLoginUi(page, "ADMIN", "admin");
  await expect(page.getByText("פרטי מנהל שגויים").first()).toBeVisible();
  await expect(page).toHaveURL(/\/login$/);
});

test("admin logs in through the server and sees the Hebrew name from the token", async ({ page }) => {
  await adminLoginUi(page, ADMIN_USER, ADMIN_PASS);
  await expect(page).toHaveURL(/\/admin$/);
  await expect(page.getByRole("heading", { name: "לוח ניהול" })).toBeVisible();
  await expect(page.getByText("שלום, מנהל מערכת")).toBeVisible();
});

test("admin adds a teacher in the UI (password required)", async ({ page }) => {
  await adminLoginUi(page, ADMIN_USER, ADMIN_PASS);
  await expect(page).toHaveURL(/\/admin$/);
  await page.getByRole("tab", { name: "מורים" }).click();
  await page.getByRole("button", { name: "הוסף מורה" }).click();

  await fillPersonDialog(page, TEACHER, "");
  await page.getByRole("dialog").getByRole("button", { name: "שמור" }).click();
  await expect(page.getByText("יש להזין סיסמה").first()).toBeVisible();

  await fillPersonDialog(page, TEACHER, TEACHER.password);
  await page.getByRole("dialog").getByRole("button", { name: "שמור" }).click();
  await expect(page.getByRole("cell", { name: TEACHER.name })).toBeVisible();
});

test("admin adds a student in the UI", async ({ page }) => {
  await adminLoginUi(page, ADMIN_USER, ADMIN_PASS);
  await expect(page).toHaveURL(/\/admin$/);
  await page.getByRole("tab", { name: "תלמידים" }).click();
  await page.getByRole("button", { name: "הוסף תלמיד" }).click();
  await fillPersonDialog(page, STUDENT, STUDENT.password);
  await page.getByRole("dialog").getByRole("button", { name: "שמור" }).click();
  await expect(page.getByRole("cell", { name: STUDENT.name })).toBeVisible();
});

test("course created by admin shows its teacher; enrollment is stored", async ({ page, request }) => {
  const admin = await apiToken(request, ADMIN_USER, ADMIN_PASS);
  const headers = { Authorization: `Bearer ${admin}` };

  // מורה, תלמיד וקורס נוספים, לבדיקת הרשאות בהמשך
  for (const [path, body] of [
    ["/api/Teachers", OTHER_TEACHER],
    ["/api/Students", { ...OTHER_STUDENT, grade: 2 }],
  ] as const) {
    const r = await request.post(path, { headers, data: body });
    expect(r.status(), path).toBe(200);
  }

  const course = { id: 0, nameCourse: COURSE_NAME, teacherId: TEACHER.id, gradeStart: 1, gradeEnd: 8, days: 2, time: "10:30:00" };
  const created = await request.post("/api/Course", { headers, data: course });
  expect(created.status()).toBe(200);
  courseId = (await created.json()).id;
  expect(courseId).toBeGreaterThan(0);

  const other = await request.post("/api/Course", { headers, data: { ...course, nameCourse: "קורס אחר", teacherId: OTHER_TEACHER.id } });
  expect(other.status()).toBe(200);
  otherCourseId = (await other.json()).id;

  sql(`INSERT INTO CourseStudent (CoursesId, StudentsId) VALUES (${courseId}, N'${STUDENT.id}')`);

  // ברשימת הקורסים של המנהל מופיע שם המורה (קודם הופיע "—")
  await adminLoginUi(page, ADMIN_USER, ADMIN_PASS);
  await expect(page).toHaveURL(/\/admin$/);
  await page.getByRole("tab", { name: "קורסים" }).click();
  const row = page.getByRole("row").filter({ hasText: COURSE_NAME });
  await expect(row).toContainText(TEACHER.name);
});

test("teacher logs in, sees own course and its students", async ({ page }) => {
  await loginUi(page, TEACHER.id, TEACHER.password);
  await expect(page).toHaveURL(/\/teacher$/);
  await expect(page.getByRole("heading", { name: `שלום, ${TEACHER.name}` })).toBeVisible();
  await expect(page.getByText(COURSE_NAME, { exact: true })).toBeVisible();
  await expect(page.getByText("קורס אחר", { exact: true })).toHaveCount(0);

  await page.getByRole("button", { name: "פרטים" }).click();
  await expect(page.getByRole("dialog").getByText(STUDENT.name)).toBeVisible();
});

test("student logs in, sees own course with the teacher name", async ({ page }) => {
  await loginUi(page, STUDENT.id, STUDENT.password);
  await expect(page).toHaveURL(/\/student$/);
  await expect(page.getByRole("heading", { name: `שלום, ${STUDENT.name}` })).toBeVisible();
  await expect(page.getByText(COURSE_NAME).first()).toBeVisible();
  await expect(page.getByText(`מורה: ${TEACHER.name}`).first()).toBeVisible();
});

test("wrong password is rejected", async ({ page, request }) => {
  const res = await request.post("/api/Auth/login", { data: { userName: STUDENT.id, password: "wrong-password" } });
  expect(res.status()).toBe(401);

  await loginUi(page, STUDENT.id, "wrong-password");
  await expect(page.getByText("שם משתמש או סיסמא שגויים").first()).toBeVisible();
  await expect(page).toHaveURL(/\/login$/);
});

test("server enforces permissions", async ({ request }) => {
  const student = await apiToken(request, STUDENT.id, STUDENT.password);
  const teacher = await apiToken(request, TEACHER.id, TEACHER.password);
  const asStudent = { Authorization: `Bearer ${student}` };
  const asTeacher = { Authorization: `Bearer ${teacher}` };

  expect((await request.get("/api/Students")).status(), "no token").toBe(401);
  expect((await request.get("/api/Students", { headers: asStudent })).status(), "student lists all").toBe(403);
  expect((await request.get(`/api/Students/${OTHER_STUDENT.id}`, { headers: asStudent })).status(), "student reads other").toBe(403);
  expect((await request.get(`/api/Students/${STUDENT.id}`, { headers: asStudent })).status(), "student reads self").toBe(200);
  expect((await request.get(`/api/Course/${otherCourseId}/students`, { headers: asTeacher })).status(), "teacher, other course").toBe(403);
  expect((await request.get(`/api/Course/${courseId}/students`, { headers: asTeacher })).status(), "teacher, own course").toBe(200);
  expect((await request.post("/api/Students", { headers: asTeacher, data: { ...OTHER_STUDENT, id: "1", grade: 1 } })).status(), "teacher adds").toBe(403);

  // הפרצה שנסגרה: תלמיד לא יכול לשנות סיסמה של מורה, ומורה לא יכול לשנות סיסמה של תלמיד
  const hijack = "Hijacked-Pass-1";
  expect((await request.put(`/api/Teachers/${TEACHER.id}`, { headers: asStudent, data: { ...TEACHER, password: hijack } })).status(), "student edits teacher").toBe(403);
  expect((await request.put(`/api/Students/${OTHER_STUDENT.id}`, { headers: asTeacher, data: { ...OTHER_STUDENT, grade: 2, password: hijack } })).status(), "teacher edits student").toBe(403);
  expect((await request.put(`/api/Teachers/${OTHER_TEACHER.id}`, { headers: asTeacher, data: { ...OTHER_TEACHER, password: hijack } })).status(), "teacher edits other teacher").toBe(403);
  expect((await request.put(`/api/Students/${OTHER_STUDENT.id}`, { headers: asStudent, data: { ...OTHER_STUDENT, grade: 2, password: hijack } })).status(), "student edits other student").toBe(403);
  expect((await request.get(`/api/Students/${STUDENT.id}`, { headers: asTeacher })).status(), "teacher reads student").toBe(403);
  expect((await request.get(`/api/Teachers/${TEACHER.id}`, { headers: asStudent })).status(), "student reads teacher").toBe(403);
  for (const [user, pass] of [[TEACHER.id, hijack], [OTHER_TEACHER.id, hijack], [OTHER_STUDENT.id, hijack]]) {
    expect((await request.post("/api/Auth/login", { data: { userName: user, password: pass } })).status(), `hijacked login ${user}`).toBe(401);
  }

  // מה שכן מותר: מורה עורך את עצמו
  expect((await request.get(`/api/Teachers/${TEACHER.id}`, { headers: asTeacher })).status(), "teacher reads self").toBe(200);
  expect((await request.put(`/api/Teachers/${TEACHER.id}`, { headers: asTeacher, data: { id: TEACHER.id, name: TEACHER.name, phone: "000-0000099" } })).status(), "teacher edits self").toBe(200);
});

test("editing a student without a password keeps the password and the enrollment", async ({ request }) => {
  const admin = await apiToken(request, ADMIN_USER, ADMIN_PASS);
  const put = await request.put(`/api/Students/${STUDENT.id}`, {
    headers: { Authorization: `Bearer ${admin}` },
    data: { id: STUDENT.id, name: `${STUDENT.name} (עודכן)`, grade: 3, phone: STUDENT.phone },
  });
  expect(put.status()).toBe(200);

  const student = await apiToken(request, STUDENT.id, STUDENT.password);
  const me = await request.get(`/api/Students/${STUDENT.id}`, { headers: { Authorization: `Bearer ${student}` } });
  const body = await me.json();
  expect(body.name).toBe(`${STUDENT.name} (עודכן)`);
  expect(body.courses.map((c: { id: number }) => c.id)).toEqual([courseId]);
});

test("an invalid stored token sends the user back to login", async ({ page }) => {
  await page.goto("/login");
  await page.evaluate(() => localStorage.setItem("token", "not.a.token"));
  await page.goto("/student");
  await expect(page).toHaveURL(/\/login$/);
});
