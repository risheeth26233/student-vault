import { useState } from 'react';
import { Alert, View } from 'react-native';
import * as Clipboard from 'expo-clipboard';
import type { AcademicProfile, AssignmentsListResponse, AttendanceSubjectsListResponse, TimetableEntry, TimetableInput } from '../../shared/api';
import { localWeekday, parseClock, toClock, weekdays } from './academic';
import type { Request } from './api';
import { Action, Busy, Card, Copy, Field, Heading, row } from './ui';
import { useRecord, useWrite } from './useRecord';

export function Feedback({ record }: { record: { loading: boolean; error: string; reload: () => void } }) {
  return <>{record.loading && <Busy />}{record.error && <><Copy error>{record.error}</Copy><Action title="Retry" onPress={record.reload} secondary /></>}</>;
}

export function Planner({ api }: { api: Request }) {
  return <><Heading>Planner</Heading><Timetable api={api} /><Assignments api={api} /><Attendance api={api} /></>;
}

function Timetable({ api }: { api: Request }) {
  const data = useRecord<{ entries: TimetableEntry[] }>(api, '/api/timetable');
  const change = useWrite(data.reload);
  const [day, setDay] = useState(() => localWeekday(new Date()));
  const [edit, setEdit] = useState<TimetableEntry>();
  const [subject, setSubject] = useState('');
  const [place, setPlace] = useState('');
  const [start, setStart] = useState('');
  const [end, setEnd] = useState('');
  const [validation, setValidation] = useState('');
  const entries = data.data?.entries.filter(entry => entry.weekday === day) ?? [];
  const reset = () => { setEdit(undefined); setSubject(''); setPlace(''); setStart(''); setEnd(''); setValidation(''); };
  function save() {
    const startMinute = parseClock(start);
    const endMinute = parseClock(end, true);
    if (!subject.trim() || startMinute === null || endMinute === null || endMinute <= startMinute) {
      setValidation('Enter a subject and an end time later than the start in 24-hour format.');
      return;
    }
    const payload: TimetableInput = { subject: subject.trim(), location: place.trim(), weekday: day, startMinute, endMinute };
    const id = edit?.id;
    const commit = () => { setValidation(''); void change.write(() => api(id ? `/api/timetable/${encodeURIComponent(id)}` : '/api/timetable', id ? 'PUT' : 'POST', payload), reset); };
    if (entries.some(entry => entry.id !== id && startMinute < entry.endMinute && endMinute > entry.startMinute)) {
      Alert.alert('Overlapping class', 'This class overlaps another class on the same day.', [{ text: 'Cancel', style: 'cancel' }, { text: 'Save anyway', onPress: commit }]);
    } else commit();
  }
  return <Card title="Weekly classes">
    <View style={row}>{weekdays.map((label, index) => <Action key={label} title={label.slice(0, 3)} secondary={day !== index + 1} disabled={change.saving} onPress={() => setDay(index + 1)} />)}</View>
    <Feedback record={data} />
    {data.data && !entries.length && <Copy muted>No classes on {weekdays[day - 1]}.</Copy>}
    {entries.map(entry => <View key={entry.id} style={{ gap: 5 }}>
      <Copy>{toClock(entry.startMinute)}–{toClock(entry.endMinute)} · {entry.subject}{entry.location ? ` · ${entry.location}` : ''}</Copy>
      <View style={row}><Action title={`Edit ${entry.subject}`} secondary disabled={change.saving} onPress={() => { setEdit(entry); setSubject(entry.subject); setPlace(entry.location); setStart(toClock(entry.startMinute)); setEnd(toClock(entry.endMinute)); }} />
        <Action title={`Remove ${entry.subject}`} secondary disabled={change.saving} onPress={() => Alert.alert('Remove class?', entry.subject, [{ text: 'Cancel', style: 'cancel' }, { text: 'Remove', style: 'destructive', onPress: () => void change.write(() => api(`/api/timetable/${encodeURIComponent(entry.id)}`, 'DELETE'), edit?.id === entry.id ? reset : undefined) }])} /></View>
    </View>)}
    {validation && <Copy error>{validation}</Copy>}{change.error && <Copy error>{change.error}</Copy>}
    <Field label="Class subject" maxLength={80} value={subject} onChangeText={setSubject} />
    <Field label="Location (optional)" maxLength={120} value={place} onChangeText={setPlace} />
    <Field label="Start (HH:mm)" maxLength={5} value={start} onChangeText={setStart} />
    <Field label="End (HH:mm)" maxLength={5} value={end} onChangeText={setEnd} />
    <Action title={edit ? 'Save class' : `Add ${weekdays[day - 1]} class`} onPress={save} disabled={change.saving} />
    {edit && <Action title="Cancel editing" onPress={reset} secondary />}
  </Card>;
}

function Assignments({ api }: { api: Request }) {
  const data = useRecord<AssignmentsListResponse>(api, '/api/assignments');
  const change = useWrite(data.reload);
  const [title, setTitle] = useState('');
  const [subject, setSubject] = useState('');
  return <Card title="Assignments">
    <Feedback record={data} />{change.error && <Copy error>{change.error}</Copy>}
    {data.data?.assignments.map(a => <View key={a.id} style={{ gap: 5 }}>
      <Copy>{a.title} · {a.subject}</Copy>
      <Copy muted>{a.status.replace('_', ' ')}{a.dueDate ? ` · ${new Date(a.dueDate).toLocaleDateString()}` : ''}</Copy>
      <Action title={a.status === 'completed' ? `Reopen ${a.title}` : `Complete ${a.title}`} secondary disabled={change.saving} onPress={() => void change.write(() => api(`/api/assignments/${encodeURIComponent(a.id)}`, 'PUT', { status: a.status === 'completed' ? 'pending' : 'completed' }))} />
    </View>)}
    {data.data && data.data.total > data.data.assignments.length && <Copy muted>Showing the first {data.data.assignments.length} assignments.</Copy>}
    <Field label="Assignment title" value={title} onChangeText={setTitle} maxLength={120} />
    <Field label="Assignment subject" value={subject} onChangeText={setSubject} maxLength={40} />
    <Action title="Add assignment" disabled={!title.trim() || !subject.trim() || change.saving} onPress={() => void change.write(() => api('/api/assignments', 'POST', { title: title.trim(), subject: subject.trim() }), () => { setTitle(''); setSubject(''); })} />
  </Card>;
}

function Attendance({ api }: { api: Request }) {
  const data = useRecord<AttendanceSubjectsListResponse>(api, '/api/attendance');
  const change = useWrite(data.reload);
  const [name, setName] = useState('');
  return <Card title="Attendance">
    <Feedback record={data} />{change.error && <Copy error>{change.error}</Copy>}
    {data.data?.subjects.map(subject => {
      const present = subject.records.filter(r => r.record === 'present').length;
      return <View key={subject.id} style={{ gap: 6 }}><Copy>{subject.name} · {present}/{subject.records.length} present · {subject.target}% target</Copy>
        <View style={row}>{(['present', 'absent'] as const).map(record => <Action key={record} title={`Mark ${record}`} secondary={record === 'absent'} disabled={change.saving} onPress={() => void change.write(() => api(`/api/attendance/${encodeURIComponent(subject.id)}/records`, 'POST', { record }))} />)}</View>
      </View>;
    })}
    <Field label="Attendance subject" value={name} onChangeText={setName} maxLength={40} />
    <Action title="Track subject" disabled={!name.trim() || change.saving} onPress={() => void change.write(() => api('/api/attendance', 'POST', { name: name.trim() }), () => setName(''))} />
  </Card>;
}

export function Profile({ api, name, signOut }: { api: Request; name?: string | null; signOut: () => Promise<void> }) {
  const identity = useRecord<{ publicId: string }>(api, '/api/profile/public-id');
  const data = useRecord<{ profile: AcademicProfile | null }>(api, '/api/profile/academic');
  const session = useWrite(() => {});
  const [copied, setCopied] = useState(false);
  const [copyError, setCopyError] = useState(false);
  return <><Heading>Profile</Heading>
    <Card title={name || 'Your account'}><Feedback record={identity} />
      {identity.data && <><Copy>{identity.data.publicId}</Copy><Action title={copied ? 'ID copied' : 'Copy Student-Vault ID'} onPress={() => { setCopyError(false); void Clipboard.setStringAsync(identity.data!.publicId).then(setCopied).catch(() => setCopyError(true)); }} /></>}
      {copyError && <Copy error>Could not copy the ID.</Copy>}
    </Card>
    <Card title="Academic setup"><Feedback record={data} />{data.data && <AcademicForm api={api} profile={data.data.profile} reload={data.reload} />}</Card>
    {session.error && <Copy error>{session.error}</Copy>}
    <Action title="Sign out" onPress={() => void session.write(signOut)} disabled={session.saving} secondary />
  </>;
}

function AcademicForm({ api, profile, reload }: { api: Request; profile: AcademicProfile | null; reload: () => void }) {
  const [school, setSchool] = useState(profile?.institution ?? '');
  const [program, setProgram] = useState(profile?.program ?? '');
  const [semester, setSemester] = useState(String(profile?.semester ?? ''));
  const [target, setTarget] = useState(String(profile?.attendanceTarget ?? ''));
  const [saved, setSaved] = useState(false);
  const change = useWrite(reload);
  const valid = (value: string, max: number) => !value || (/^\d+$/.test(value) && Number(value) >= 1 && Number(value) <= max);
  const invalid = !valid(semester, 20) || !valid(target, 100);
  return <>
    <Field label="College or university (optional)" value={school} onChangeText={setSchool} maxLength={120} />
    <Field label="Program (optional)" value={program} onChangeText={setProgram} maxLength={120} />
    <Field label="Semester (1–20, optional)" value={semester} onChangeText={setSemester} keyboardType="number-pad" maxLength={2} />
    <Field label="Attendance target (1–100%, optional)" value={target} onChangeText={setTarget} keyboardType="number-pad" maxLength={3} />
    {invalid && <Copy error>Enter a whole number in the indicated range.</Copy>}{change.error && <Copy error>{change.error}</Copy>}
    {saved && <Copy muted>Academic profile saved.</Copy>}
    <Action title="Save academic profile" disabled={invalid || change.saving} onPress={() => { setSaved(false); void change.write(() => api('/api/profile/academic', 'PUT', { institution: school.trim() || null, program: program.trim() || null, semester: semester ? Number(semester) : null, attendanceTarget: target ? Number(target) : null }), () => setSaved(true)); }} />
  </>;
}
