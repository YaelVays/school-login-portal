import { useState, useEffect, useCallback } from 'react';
import { Layout } from '@/components/Layout';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import {
  CourseDTO, StudentDTO, TeacherDTO,
  CoursePModel, StudentPModel, TeacherPModel,
  GradeLabels, DayLabels, GradeOptions, DayOptions, formatTime,
} from '@/types';
import { studentsApi, teachersApi, coursesApi } from '@/services/api';

const MIN_PASSWORD_LENGTH = 8;
import { Users, GraduationCap, BookOpen, Plus, Pencil, Trash2 } from 'lucide-react';
import { Badge } from '@/components/ui/badge';

// ===== Admin Dashboard =====
const AdminDashboard = () => {
  const { toast } = useToast();
  const [students, setStudents] = useState<StudentDTO[]>([]);
  const [teachers, setTeachers] = useState<TeacherDTO[]>([]);
  const [courses, setCourses] = useState<CourseDTO[]>([]);
  const [loading, setLoading] = useState(true);
  // הלשונית נשמרת כאן, כי בזמן טעינה מחדש הלשוניות מוחלפות בספינר ונבנות מחדש
  const [activeTab, setActiveTab] = useState('students');

  // Dialog states
  const [studentDialog, setStudentDialog] = useState(false);
  const [teacherDialog, setTeacherDialog] = useState(false);
  const [courseDialog, setCourseDialog] = useState(false);
  const [editingStudent, setEditingStudent] = useState<StudentDTO | null>(null);
  const [editingTeacher, setEditingTeacher] = useState<TeacherDTO | null>(null);
  const [editingCourse, setEditingCourse] = useState<CourseDTO | null>(null);

  // Form states
  const [sForm, setSForm] = useState<StudentPModel>({ id: '', name: '', grade: 1, phone: '' });
  const [tForm, setTForm] = useState<TeacherPModel>({ id: '', name: '', phone: '' });
  const [cForm, setCForm] = useState<CoursePModel>({ nameCourse: '', teacherId: '', gradeStart: 1, gradeEnd: 8, days: 1, time: '08:00' });

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [s, t, c] = await Promise.all([
        studentsApi.getAll(),
        teachersApi.getAll(),
        coursesApi.getAll(),
      ]);
      setStudents(s);
      setTeachers(t);
      setCourses(c);
    } catch {
      toast({ title: 'שגיאה', description: 'לא ניתן לטעון נתונים', variant: 'destructive' });
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => { loadData(); }, [loadData]);

  // אותו כלל כמו בשרת: בהוספה חובה, 8 תווים לפחות. בעריכה: ריק = הסיסמה לא משתנה
  const checkPassword = (password: string | undefined, required: boolean): string | null => {
    if (!password) return required ? 'יש להזין סיסמה' : null;
    if (password.length < MIN_PASSWORD_LENGTH) return `הסיסמה צריכה להיות באורך ${MIN_PASSWORD_LENGTH} תווים לפחות`;
    return null;
  };

  // ===== Student CRUD =====
  const openAddStudent = () => {
    setEditingStudent(null);
    setSForm({ id: '', name: '', grade: 1, phone: '' });
    setStudentDialog(true);
  };
  const openEditStudent = (s: StudentDTO) => {
    setEditingStudent(s);
    setSForm({ id: s.id, name: s.name, grade: s.grade, phone: s.phone });
    setStudentDialog(true);
  };
  const saveStudent = async () => {
    if (!sForm.id || !sForm.name) {
      toast({ title: 'שגיאה', description: 'יש למלא ת.ז. ושם', variant: 'destructive' });
      return;
    }
    const passwordError = checkPassword(sForm.password, !editingStudent);
    if (passwordError) {
      toast({ title: 'שגיאה', description: passwordError, variant: 'destructive' });
      return;
    }
    try {
      if (editingStudent) {
        await studentsApi.update(sForm.id, sForm);
      } else {
        await studentsApi.create(sForm);
      }
      setStudentDialog(false);
      await loadData();
      toast({ title: 'נשמר!', description: editingStudent ? 'התלמיד עודכן' : 'התלמיד נוסף' });
    } catch (err: any) {
      toast({ title: 'שגיאה', description: err.message || 'שגיאה בשמירה', variant: 'destructive' });
    }
  };
  const deleteStudent = async (id: string) => {
    try {
      await studentsApi.delete(id);
      await loadData();
      toast({ title: 'נמחק', description: 'התלמיד הוסר מהמערכת' });
    } catch {
      toast({ title: 'שגיאה', description: 'לא ניתן למחוק', variant: 'destructive' });
    }
  };

  // ===== Teacher CRUD =====
  const openAddTeacher = () => {
    setEditingTeacher(null);
    setTForm({ id: '', name: '', phone: '' });
    setTeacherDialog(true);
  };
  const openEditTeacher = (t: TeacherDTO) => {
    setEditingTeacher(t);
    setTForm({ id: t.id, name: t.name, phone: t.phone });
    setTeacherDialog(true);
  };
  const saveTeacher = async () => {
    if (!tForm.id || !tForm.name) {
      toast({ title: 'שגיאה', description: 'יש למלא ת.ז. ושם', variant: 'destructive' });
      return;
    }
    const passwordError = checkPassword(tForm.password, !editingTeacher);
    if (passwordError) {
      toast({ title: 'שגיאה', description: passwordError, variant: 'destructive' });
      return;
    }
    try {
      if (editingTeacher) {
        await teachersApi.update(tForm.id, tForm);
      } else {
        await teachersApi.create(tForm);
      }
      setTeacherDialog(false);
      await loadData();
      toast({ title: 'נשמר!', description: editingTeacher ? 'המורה עודכן' : 'המורה נוסף' });
    } catch (err: any) {
      toast({ title: 'שגיאה', description: err.message || 'שגיאה בשמירה', variant: 'destructive' });
    }
  };
  const deleteTeacher = async (id: string) => {
    try {
      await teachersApi.delete(id);
      await loadData();
      toast({ title: 'נמחק', description: 'המורה הוסר' });
    } catch {
      toast({ title: 'שגיאה', description: 'לא ניתן למחוק', variant: 'destructive' });
    }
  };

  // ===== Course CRUD =====
  const openAddCourse = () => {
    setEditingCourse(null);
    setCForm({ nameCourse: '', teacherId: '', gradeStart: 1, gradeEnd: 8, days: 1, time: '08:00' });
    setCourseDialog(true);
  };
  const openEditCourse = (c: CourseDTO) => {
    setEditingCourse(c);
    setCForm({
      nameCourse: c.nameCourse,
      teacherId: c.teacher?.id || '',
      gradeStart: c.gradeStart,
      gradeEnd: c.gradeEnd,
      days: c.days,
      time: formatTime(c.time),
    });
    setCourseDialog(true);
  };
  const saveCourse = async () => {
    if (!cForm.nameCourse) {
      toast({ title: 'שגיאה', description: 'יש למלא שם קורס', variant: 'destructive' });
      return;
    }
    try {
      if (editingCourse) {
        await coursesApi.update(editingCourse.id, cForm);
      } else {
        await coursesApi.create(cForm);
      }
      setCourseDialog(false);
      await loadData();
      toast({ title: 'נשמר!', description: editingCourse ? 'הקורס עודכן' : 'הקורס נוסף' });
    } catch (err: any) {
      toast({ title: 'שגיאה', description: err.message || 'שגיאה בשמירה', variant: 'destructive' });
    }
  };
  const deleteCourse = async (id: number) => {
    try {
      await coursesApi.delete(id);
      await loadData();
      toast({ title: 'נמחק', description: 'הקורס הוסר' });
    } catch {
      toast({ title: 'שגיאה', description: 'לא ניתן למחוק', variant: 'destructive' });
    }
  };

  if (loading) {
    return (
      <Layout>
        <div className="flex items-center justify-center h-64">
          <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin" />
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-foreground">לוח ניהול</h1>
        <div className="flex gap-4 mt-2">
          <Badge variant="outline" className="gap-1"><Users className="w-3 h-3" /> {students.length} תלמידים</Badge>
          <Badge variant="outline" className="gap-1"><GraduationCap className="w-3 h-3" /> {teachers.length} מורים</Badge>
          <Badge variant="outline" className="gap-1"><BookOpen className="w-3 h-3" /> {courses.length} קורסים</Badge>
        </div>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} dir="rtl">
        <TabsList className="mb-6">
          <TabsTrigger value="students" className="gap-1.5"><Users className="w-4 h-4" />תלמידים</TabsTrigger>
          <TabsTrigger value="teachers" className="gap-1.5"><GraduationCap className="w-4 h-4" />מורים</TabsTrigger>
          <TabsTrigger value="courses" className="gap-1.5"><BookOpen className="w-4 h-4" />קורסים</TabsTrigger>
        </TabsList>

        {/* ===== Students Tab ===== */}
        <TabsContent value="students">
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-lg font-semibold">ניהול תלמידים</h2>
            <Button onClick={openAddStudent} className="gap-1.5"><Plus className="w-4 h-4" /> הוסף תלמיד</Button>
          </div>
          <Card>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="text-right">ת.ז.</TableHead>
                  <TableHead className="text-right">שם</TableHead>
                  <TableHead className="text-right">כיתה</TableHead>
                  <TableHead className="text-right">טלפון</TableHead>
                  <TableHead className="text-right">קורסים</TableHead>
                  <TableHead className="text-right">פעולות</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {students.map(s => (
                  <TableRow key={s.id}>
                    <TableCell className="font-mono">{s.id}</TableCell>
                    <TableCell className="font-medium">{s.name}</TableCell>
                    <TableCell>{GradeLabels[s.grade]}</TableCell>
                    <TableCell dir="ltr" className="text-right">{s.phone}</TableCell>
                    <TableCell>{s.courses?.length || 0}</TableCell>
                    <TableCell>
                      <div className="flex gap-1">
                        <Button variant="ghost" size="icon" onClick={() => openEditStudent(s)}>
                          <Pencil className="w-4 h-4" />
                        </Button>
                        <Button variant="ghost" size="icon" onClick={() => deleteStudent(s.id)} className="text-destructive hover:text-destructive">
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Card>
        </TabsContent>

        {/* ===== Teachers Tab ===== */}
        <TabsContent value="teachers">
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-lg font-semibold">ניהול מורים</h2>
            <Button onClick={openAddTeacher} className="gap-1.5"><Plus className="w-4 h-4" /> הוסף מורה</Button>
          </div>
          <Card>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="text-right">ת.ז.</TableHead>
                  <TableHead className="text-right">שם</TableHead>
                  <TableHead className="text-right">טלפון</TableHead>
                  <TableHead className="text-right">קורסים</TableHead>
                  <TableHead className="text-right">פעולות</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {teachers.map(t => (
                  <TableRow key={t.id}>
                    <TableCell className="font-mono">{t.id}</TableCell>
                    <TableCell className="font-medium">{t.name}</TableCell>
                    <TableCell dir="ltr" className="text-right">{t.phone}</TableCell>
                    <TableCell>{t.courses?.length || 0}</TableCell>
                    <TableCell>
                      <div className="flex gap-1">
                        <Button variant="ghost" size="icon" onClick={() => openEditTeacher(t)}>
                          <Pencil className="w-4 h-4" />
                        </Button>
                        <Button variant="ghost" size="icon" onClick={() => deleteTeacher(t.id)} className="text-destructive hover:text-destructive">
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Card>
        </TabsContent>

        {/* ===== Courses Tab ===== */}
        <TabsContent value="courses">
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-lg font-semibold">ניהול קורסים</h2>
            <Button onClick={openAddCourse} className="gap-1.5"><Plus className="w-4 h-4" /> הוסף קורס</Button>
          </div>
          <Card>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="text-right">קוד</TableHead>
                  <TableHead className="text-right">שם</TableHead>
                  <TableHead className="text-right">מורה</TableHead>
                  <TableHead className="text-right">כיתות</TableHead>
                  <TableHead className="text-right">יום</TableHead>
                  <TableHead className="text-right">שעה</TableHead>
                  <TableHead className="text-right">פעולות</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {courses.map(c => (
                  <TableRow key={c.id}>
                    <TableCell className="font-mono">{c.id}</TableCell>
                    <TableCell className="font-medium">{c.nameCourse}</TableCell>
                    <TableCell>{c.teacher?.name || '—'}</TableCell>
                    <TableCell>{GradeLabels[c.gradeStart]}-{GradeLabels[c.gradeEnd]}</TableCell>
                    <TableCell>{DayLabels[c.days]}</TableCell>
                    <TableCell>{formatTime(c.time)}</TableCell>
                    <TableCell>
                      <div className="flex gap-1">
                        <Button variant="ghost" size="icon" onClick={() => openEditCourse(c)}>
                          <Pencil className="w-4 h-4" />
                        </Button>
                        <Button variant="ghost" size="icon" onClick={() => deleteCourse(c.id)} className="text-destructive hover:text-destructive">
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Card>
        </TabsContent>
      </Tabs>

      {/* ===== Student Dialog ===== */}
      <Dialog open={studentDialog} onOpenChange={setStudentDialog}>
        <DialogContent dir="rtl">
          <DialogHeader>
            <DialogTitle>{editingStudent ? 'עריכת תלמיד' : 'הוספת תלמיד'}</DialogTitle>
            <DialogDescription>מלא את פרטי התלמיד</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 mt-2">
            <div className="space-y-2">
              <label className="text-sm font-medium">ת.ז.</label>
              <Input value={sForm.id} onChange={e => setSForm({ ...sForm, id: e.target.value })} disabled={!!editingStudent} />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">שם מלא</label>
              <Input value={sForm.name} onChange={e => setSForm({ ...sForm, name: e.target.value })} />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">כיתה</label>
              <Select value={String(sForm.grade)} onValueChange={v => setSForm({ ...sForm, grade: Number(v) })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {GradeOptions.map(g => (
                    <SelectItem key={g.value} value={String(g.value)}>{g.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">טלפון</label>
              <Input value={sForm.phone} onChange={e => setSForm({ ...sForm, phone: e.target.value })} />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">סיסמה</label>
              <Input
                type="password"
                autoComplete="new-password"
                placeholder={editingStudent ? 'השאר ריק כדי לא לשנות' : `${MIN_PASSWORD_LENGTH} תווים לפחות`}
                value={sForm.password ?? ''}
                onChange={e => setSForm({ ...sForm, password: e.target.value })}
              />
            </div>
            <Button className="w-full" onClick={saveStudent}>שמור</Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* ===== Teacher Dialog ===== */}
      <Dialog open={teacherDialog} onOpenChange={setTeacherDialog}>
        <DialogContent dir="rtl">
          <DialogHeader>
            <DialogTitle>{editingTeacher ? 'עריכת מורה' : 'הוספת מורה'}</DialogTitle>
            <DialogDescription>מלא את פרטי המורה</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 mt-2">
            <div className="space-y-2">
              <label className="text-sm font-medium">ת.ז.</label>
              <Input value={tForm.id} onChange={e => setTForm({ ...tForm, id: e.target.value })} disabled={!!editingTeacher} />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">שם</label>
              <Input value={tForm.name} onChange={e => setTForm({ ...tForm, name: e.target.value })} />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">טלפון</label>
              <Input value={tForm.phone} onChange={e => setTForm({ ...tForm, phone: e.target.value })} />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">סיסמה</label>
              <Input
                type="password"
                autoComplete="new-password"
                placeholder={editingTeacher ? 'השאר ריק כדי לא לשנות' : `${MIN_PASSWORD_LENGTH} תווים לפחות`}
                value={tForm.password ?? ''}
                onChange={e => setTForm({ ...tForm, password: e.target.value })}
              />
            </div>
            <Button className="w-full" onClick={saveTeacher}>שמור</Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* ===== Course Dialog ===== */}
      <Dialog open={courseDialog} onOpenChange={setCourseDialog}>
        <DialogContent dir="rtl">
          <DialogHeader>
            <DialogTitle>{editingCourse ? 'עריכת קורס' : 'הוספת קורס'}</DialogTitle>
            <DialogDescription>מלא את פרטי הקורס</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 mt-2">
            <div className="space-y-2">
              <label className="text-sm font-medium">שם הקורס</label>
              <Input value={cForm.nameCourse} onChange={e => setCForm({ ...cForm, nameCourse: e.target.value })} />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">מורה</label>
              <Select value={cForm.teacherId} onValueChange={v => setCForm({ ...cForm, teacherId: v })}>
                <SelectTrigger><SelectValue placeholder="בחר מורה" /></SelectTrigger>
                <SelectContent>
                  {teachers.map(t => (
                    <SelectItem key={t.id} value={t.id}>{t.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <label className="text-sm font-medium">מכיתה</label>
                <Select value={String(cForm.gradeStart)} onValueChange={v => setCForm({ ...cForm, gradeStart: Number(v) })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {GradeOptions.map(g => (
                      <SelectItem key={g.value} value={String(g.value)}>{g.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">עד כיתה</label>
                <Select value={String(cForm.gradeEnd)} onValueChange={v => setCForm({ ...cForm, gradeEnd: Number(v) })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {GradeOptions.map(g => (
                      <SelectItem key={g.value} value={String(g.value)}>{g.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <label className="text-sm font-medium">יום</label>
                <Select value={String(cForm.days)} onValueChange={v => setCForm({ ...cForm, days: Number(v) })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {DayOptions.map(d => (
                      <SelectItem key={d.value} value={String(d.value)}>{d.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">שעה</label>
                <Input type="time" value={cForm.time} onChange={e => setCForm({ ...cForm, time: e.target.value })} />
              </div>
            </div>
            <Button className="w-full" onClick={saveCourse}>שמור</Button>
          </div>
        </DialogContent>
      </Dialog>
    </Layout>
  );
};

export default AdminDashboard;
