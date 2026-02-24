import { useState, useEffect } from 'react';
import { useAuth } from '@/context/AuthContext';
import { Layout } from '@/components/Layout';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import { CourseDTO, StudentDTO, GradeLabels, DayLabels, GradeOptions, formatTime, getHourFromTime } from '@/types';
import { studentsApi, coursesApi } from '@/services/api';
import { BookOpen, Calendar, PlusCircle, UserCircle, Clock, Users } from 'lucide-react';

const COURSE_COLORS = [
  'bg-blue-100 dark:bg-blue-900/30 border-blue-300 dark:border-blue-700 text-blue-800 dark:text-blue-200',
  'bg-teal-100 dark:bg-teal-900/30 border-teal-300 dark:border-teal-700 text-teal-800 dark:text-teal-200',
  'bg-purple-100 dark:bg-purple-900/30 border-purple-300 dark:border-purple-700 text-purple-800 dark:text-purple-200',
  'bg-orange-100 dark:bg-orange-900/30 border-orange-300 dark:border-orange-700 text-orange-800 dark:text-orange-200',
  'bg-pink-100 dark:bg-pink-900/30 border-pink-300 dark:border-pink-700 text-pink-800 dark:text-pink-200',
  'bg-emerald-100 dark:bg-emerald-900/30 border-emerald-300 dark:border-emerald-700 text-emerald-800 dark:text-emerald-200',
  'bg-amber-100 dark:bg-amber-900/30 border-amber-300 dark:border-amber-700 text-amber-800 dark:text-amber-200',
  'bg-rose-100 dark:bg-rose-900/30 border-rose-300 dark:border-rose-700 text-rose-800 dark:text-rose-200',
];

const HOURS = Array.from({ length: 10 }, (_, i) => 8 + i); // 8-17
const DAYS = [1, 2, 3, 4, 5];

const StudentDashboard = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [student, setStudent] = useState<StudentDTO | null>(null);
  const [allCourses, setAllCourses] = useState<CourseDTO[]>([]);
  const [loading, setLoading] = useState(true);

  // Profile form
  const [editName, setEditName] = useState('');
  const [editPhone, setEditPhone] = useState('');
  const [editGrade, setEditGrade] = useState('');

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    try {
      const [students, courses] = await Promise.all([
        studentsApi.getAll(),
        coursesApi.getAll(),
      ]);
      // Find current student by name
      const currentStudent = students.find(s => s.name === user?.name) || students[0];
      if (currentStudent) {
        setStudent(currentStudent);
        setEditName(currentStudent.name);
        setEditPhone(currentStudent.phone);
        setEditGrade(String(currentStudent.grade));
      }
      setAllCourses(courses);
    } catch (err) {
      toast({ title: 'שגיאה', description: 'לא ניתן לטעון נתונים מהשרת', variant: 'destructive' });
    } finally {
      setLoading(false);
    }
  };

  const myCourses = student?.courses || [];

  const availableCourses = allCourses.filter(course => {
    if (!student) return false;
    const isEnrolled = myCourses.some(mc => mc.id === course.id);
    const gradeInRange = student.grade >= course.gradeStart && student.grade <= course.gradeEnd;
    return !isEnrolled && gradeInRange;
  });

  const handleRegister = async (course: CourseDTO) => {
    // Client-side enrollment - adds to local state
    // In production, this should call an enrollment endpoint
    if (student) {
      const updated = { ...student, courses: [...myCourses, course] };
      setStudent(updated);
      toast({ title: 'נרשמת בהצלחה!', description: `נרשמת לקורס ${course.nameCourse}` });
    }
  };

  const handleSaveProfile = async () => {
    if (!student) return;
    try {
      await studentsApi.update(student.id, {
        id: student.id,
        name: editName,
        phone: editPhone,
        grade: Number(editGrade),
      });
      setStudent({ ...student, name: editName, phone: editPhone, grade: Number(editGrade) });
      toast({ title: 'נשמר!', description: 'הפרטים עודכנו בהצלחה' });
    } catch {
      toast({ title: 'שגיאה', description: 'לא ניתן לשמור את הפרטים', variant: 'destructive' });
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
        <h1 className="text-2xl font-bold text-foreground">שלום, {student?.name || user?.name}</h1>
        <p className="text-muted-foreground">כיתה {GradeLabels[student?.grade || 1]}</p>
      </div>

      <Tabs defaultValue="courses" dir="rtl">
        <TabsList className="grid w-full grid-cols-4 mb-6">
          <TabsTrigger value="courses" className="gap-1.5">
            <BookOpen className="w-4 h-4" />
            <span className="hidden sm:inline">הקורסים שלי</span>
          </TabsTrigger>
          <TabsTrigger value="schedule" className="gap-1.5">
            <Calendar className="w-4 h-4" />
            <span className="hidden sm:inline">מערכת שעות</span>
          </TabsTrigger>
          <TabsTrigger value="available" className="gap-1.5">
            <PlusCircle className="w-4 h-4" />
            <span className="hidden sm:inline">הרשמה</span>
          </TabsTrigger>
          <TabsTrigger value="profile" className="gap-1.5">
            <UserCircle className="w-4 h-4" />
            <span className="hidden sm:inline">פרטים אישיים</span>
          </TabsTrigger>
        </TabsList>

        {/* ===== My Courses ===== */}
        <TabsContent value="courses">
          {myCourses.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground">
              <BookOpen className="w-12 h-12 mx-auto mb-3 opacity-50" />
              <p>לא נרשמת לקורסים עדיין</p>
            </div>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {myCourses.map((course, idx) => (
                <Card key={course.id} className={`border-2 ${COURSE_COLORS[idx % COURSE_COLORS.length]}`}>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-lg">{course.nameCourse}</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-1.5 text-sm">
                    <div className="flex items-center gap-2">
                      <Users className="w-4 h-4 opacity-60" />
                      <span>מורה: {course.teacher?.name || 'לא צוין'}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Calendar className="w-4 h-4 opacity-60" />
                      <span>יום {DayLabels[course.days]}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Clock className="w-4 h-4 opacity-60" />
                      <span>שעה {formatTime(course.time)}</span>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>

        {/* ===== Schedule ===== */}
        <TabsContent value="schedule">
          <div className="overflow-x-auto">
            <div className="min-w-[600px]">
              {/* Header */}
              <div className="grid grid-cols-6 gap-px bg-border rounded-t-lg overflow-hidden">
                <div className="bg-muted p-3 text-center text-sm font-semibold">שעה</div>
                {DAYS.map(day => (
                  <div key={day} className="bg-muted p-3 text-center text-sm font-semibold">
                    יום {DayLabels[day]}
                  </div>
                ))}
              </div>
              {/* Rows */}
              {HOURS.map(hour => (
                <div key={hour} className="grid grid-cols-6 gap-px bg-border">
                  <div className="bg-card p-3 text-center text-sm text-muted-foreground font-mono">
                    {String(hour).padStart(2, '0')}:00
                  </div>
                  {DAYS.map(day => {
                    const course = myCourses.find(
                      c => c.days === day && getHourFromTime(c.time) === hour
                    );
                    const colorIdx = course ? myCourses.indexOf(course) % COURSE_COLORS.length : 0;
                    return (
                      <div key={day} className={`bg-card p-2 min-h-[56px] ${course ? COURSE_COLORS[colorIdx] : ''}`}>
                        {course && (
                          <div className="text-xs font-medium">
                            <div className="font-semibold">{course.nameCourse}</div>
                            <div className="opacity-70">{course.teacher?.name}</div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              ))}
            </div>
          </div>
        </TabsContent>

        {/* ===== Available Courses ===== */}
        <TabsContent value="available">
          <p className="text-sm text-muted-foreground mb-4">
            קורסים זמינים עבור כיתה {GradeLabels[student?.grade || 1]}
          </p>
          {availableCourses.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground">
              <PlusCircle className="w-12 h-12 mx-auto mb-3 opacity-50" />
              <p>אין קורסים זמינים כרגע</p>
            </div>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {availableCourses.map(course => (
                <Card key={course.id}>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-lg">{course.nameCourse}</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-2">
                    <p className="text-sm text-muted-foreground">
                      מורה: {course.teacher?.name || 'לא צוין'}
                    </p>
                    <p className="text-sm text-muted-foreground">
                      יום {DayLabels[course.days]} | שעה {formatTime(course.time)}
                    </p>
                    <p className="text-sm text-muted-foreground">
                      כיתות {GradeLabels[course.gradeStart]} - {GradeLabels[course.gradeEnd]}
                    </p>
                    <Button className="w-full mt-2" onClick={() => handleRegister(course)}>
                      <PlusCircle className="w-4 h-4 ml-2" />
                      הירשם
                    </Button>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>

        {/* ===== Profile ===== */}
        <TabsContent value="profile">
          <Card className="max-w-lg">
            <CardHeader>
              <CardTitle>עריכת פרטים אישיים</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <label className="text-sm font-medium">שם מלא</label>
                <Input value={editName} onChange={e => setEditName(e.target.value)} />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">טלפון</label>
                <Input value={editPhone} onChange={e => setEditPhone(e.target.value)} />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">כיתה</label>
                <Select value={editGrade} onValueChange={setEditGrade}>
                  <SelectTrigger>
                    <SelectValue placeholder="בחר כיתה" />
                  </SelectTrigger>
                  <SelectContent>
                    {GradeOptions.map(g => (
                      <SelectItem key={g.value} value={String(g.value)}>
                        {g.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <Button onClick={handleSaveProfile} className="w-full">
                שמור שינויים
              </Button>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </Layout>
  );
};

export default StudentDashboard;
