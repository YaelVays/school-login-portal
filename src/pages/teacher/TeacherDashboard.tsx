import { useState, useEffect } from 'react';
import { useAuth } from '@/context/AuthContext';
import { Layout } from '@/components/Layout';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useToast } from '@/hooks/use-toast';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { TeacherDTO, CourseDTO, StudentDTO, GradeLabels, DayLabels, formatTime } from '@/types';
import { teachersApi, studentsApi } from '@/services/api';
import { BookOpen, UserCircle, Eye, Users, Calendar, Clock, ArrowRight } from 'lucide-react';
import { Badge } from '@/components/ui/badge';

const TeacherDashboard = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [teacher, setTeacher] = useState<TeacherDTO | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedCourse, setSelectedCourse] = useState<CourseDTO | null>(null);
  const [courseStudents, setCourseStudents] = useState<StudentDTO[]>([]);
  const [loadingStudents, setLoadingStudents] = useState(false);

  // Profile form
  const [editName, setEditName] = useState('');
  const [editPhone, setEditPhone] = useState('');

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    try {
      const teachers = await teachersApi.getAll();
      const currentTeacher = teachers.find(t => t.name === user?.name) || teachers[0];
      if (currentTeacher) {
        setTeacher(currentTeacher);
        setEditName(currentTeacher.name);
        setEditPhone(currentTeacher.phone);
      }
    } catch {
      toast({ title: 'שגיאה', description: 'לא ניתן לטעון נתונים', variant: 'destructive' });
    } finally {
      setLoading(false);
    }
  };

  const handleViewCourse = async (course: CourseDTO) => {
    setSelectedCourse(course);
    setLoadingStudents(true);
    try {
      // Get all students and filter those enrolled in this course
      const allStudents = await studentsApi.getAll();
      const enrolled = allStudents.filter(s =>
        s.courses?.some(c => c.id === course.id)
      );
      setCourseStudents(enrolled);
    } catch {
      setCourseStudents([]);
    } finally {
      setLoadingStudents(false);
    }
  };

  const handleSaveProfile = async () => {
    if (!teacher) return;
    try {
      await teachersApi.update(teacher.id, {
        id: teacher.id,
        name: editName,
        phone: editPhone,
      });
      setTeacher({ ...teacher, name: editName, phone: editPhone });
      toast({ title: 'נשמר!', description: 'הפרטים עודכנו בהצלחה' });
    } catch {
      toast({ title: 'שגיאה', description: 'לא ניתן לשמור', variant: 'destructive' });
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

  const myCourses = teacher?.courses || [];

  return (
    <Layout>
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-foreground">שלום, {teacher?.name || user?.name}</h1>
        <p className="text-muted-foreground">{myCourses.length} קורסים</p>
      </div>

      <Tabs defaultValue="courses" dir="rtl">
        <TabsList className="mb-6">
          <TabsTrigger value="courses" className="gap-1.5">
            <BookOpen className="w-4 h-4" />
            הקורסים שלי
          </TabsTrigger>
          <TabsTrigger value="profile" className="gap-1.5">
            <UserCircle className="w-4 h-4" />
            פרטים אישיים
          </TabsTrigger>
        </TabsList>

        {/* ===== My Courses ===== */}
        <TabsContent value="courses">
          {myCourses.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground">
              <BookOpen className="w-12 h-12 mx-auto mb-3 opacity-50" />
              <p>אין קורסים משויכים</p>
            </div>
          ) : (
            <div className="space-y-3">
              {myCourses.map(course => (
                <Card key={course.id} className="hover:shadow-md transition-shadow">
                  <CardContent className="flex items-center justify-between p-4">
                    <div className="space-y-1">
                      <h3 className="font-semibold text-lg">{course.nameCourse}</h3>
                      <div className="flex flex-wrap gap-2 text-sm text-muted-foreground">
                        <span className="flex items-center gap-1">
                          <Calendar className="w-3.5 h-3.5" />
                          יום {DayLabels[course.days]}
                        </span>
                        <span className="flex items-center gap-1">
                          <Clock className="w-3.5 h-3.5" />
                          {formatTime(course.time)}
                        </span>
                        <Badge variant="secondary">
                          כיתות {GradeLabels[course.gradeStart]}-{GradeLabels[course.gradeEnd]}
                        </Badge>
                      </div>
                    </div>
                    <Button variant="outline" size="sm" onClick={() => handleViewCourse(course)} className="gap-1.5">
                      <Eye className="w-4 h-4" />
                      פרטים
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
                <label className="text-sm font-medium">שם</label>
                <Input value={editName} onChange={e => setEditName(e.target.value)} />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">טלפון</label>
                <Input value={editPhone} onChange={e => setEditPhone(e.target.value)} />
              </div>
              <Button onClick={handleSaveProfile} className="w-full">שמור שינויים</Button>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* ===== Course Details Dialog ===== */}
      <Dialog open={!!selectedCourse} onOpenChange={(open) => !open && setSelectedCourse(null)}>
        <DialogContent dir="rtl" className="max-w-2xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <ArrowRight className="w-5 h-5" />
              {selectedCourse?.nameCourse}
            </DialogTitle>
            <DialogDescription>פרטי הקורס והתלמידים הרשומים</DialogDescription>
          </DialogHeader>

          {selectedCourse && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div className="bg-muted rounded-lg p-3">
                  <span className="text-muted-foreground">יום:</span>{' '}
                  <span className="font-medium">יום {DayLabels[selectedCourse.days]}</span>
                </div>
                <div className="bg-muted rounded-lg p-3">
                  <span className="text-muted-foreground">שעה:</span>{' '}
                  <span className="font-medium">{formatTime(selectedCourse.time)}</span>
                </div>
                <div className="bg-muted rounded-lg p-3">
                  <span className="text-muted-foreground">כיתות:</span>{' '}
                  <span className="font-medium">{GradeLabels[selectedCourse.gradeStart]} - {GradeLabels[selectedCourse.gradeEnd]}</span>
                </div>
                <div className="bg-muted rounded-lg p-3">
                  <span className="text-muted-foreground">מספר תלמידים:</span>{' '}
                  <span className="font-medium">{courseStudents.length}</span>
                </div>
              </div>

              <div>
                <h4 className="font-semibold mb-2 flex items-center gap-2">
                  <Users className="w-4 h-4" /> תלמידים רשומים
                </h4>
                {loadingStudents ? (
                  <div className="flex justify-center py-4">
                    <div className="w-6 h-6 border-2 border-primary border-t-transparent rounded-full animate-spin" />
                  </div>
                ) : courseStudents.length === 0 ? (
                  <p className="text-sm text-muted-foreground text-center py-4">אין תלמידים רשומים</p>
                ) : (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead className="text-right">שם</TableHead>
                        <TableHead className="text-right">כיתה</TableHead>
                        <TableHead className="text-right">טלפון</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {courseStudents.map(s => (
                        <TableRow key={s.id}>
                          <TableCell>{s.name}</TableCell>
                          <TableCell>{GradeLabels[s.grade]}</TableCell>
                          <TableCell dir="ltr" className="text-right">{s.phone}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                )}
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </Layout>
  );
};

export default TeacherDashboard;
